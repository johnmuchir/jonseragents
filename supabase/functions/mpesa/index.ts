import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const path = url.pathname;

  // Initialize Supabase Admin Client using environment variables
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // -------------------------------------------------------------------------
    // ENDPOINT 1: POST /stk (Initiates M-Pesa STK Push)
    // -------------------------------------------------------------------------
    if (req.method === "POST" && (path.endsWith("/stk") || path.endsWith("/mpesa"))) {
      const { amount, phone, shortcode, accountReference, tenantId, invoiceId, mpesaType } = await req.json();

      if (!amount || !phone || !shortcode) {
        return new Response(JSON.stringify({ error: "Missing required parameters: amount, phone, shortcode" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (mpesaType === "pochi") {
        return new Response(JSON.stringify({ error: "STK Push is not supported for Pochi La Biashara. Please pay manually." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // 1. Get Safaricom Credentials from Env
      const consumerKey = Deno.env.get("MPESA_CONSUMER_KEY") ?? "";
      const consumerSecret = Deno.env.get("MPESA_CONSUMER_SECRET") ?? "";
      const passkey = Deno.env.get("MPESA_PASSKEY") ?? "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919"; // Default sandbox passkey
      const callbackUrl = Deno.env.get("MPESA_CALLBACK_URL") ?? `${supabaseUrl}/functions/v1/mpesa/callback`;
      const isProduction = Deno.env.get("MPESA_ENVIRONMENT") === "production";

      const mpesaBaseUrl = isProduction 
        ? "https://api.safaricom.co.ke" 
        : "https://sandbox.safaricom.co.ke";

      // 2. Fetch Safaricom Access Token
      const keys = btoa(`${consumerKey}:${consumerSecret}`);
      const tokenResponse = await fetch(`${mpesaBaseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        method: "GET",
        headers: {
          Authorization: `Basic ${keys}`,
        },
      });

      if (!tokenResponse.ok) {
        const errText = await tokenResponse.text();
        throw new Error(`Safaricom OAuth failed: ${errText}`);
      }

      const tokenData = await tokenResponse.json();
      const accessToken = tokenData.access_token;

      // 3. Prepare STK Push Parameters
      const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14); // YYYYMMDDHHMMSS
      const password = btoa(`${shortcode}${passkey}${timestamp}`);
      
      // Normalize Phone: ensure it starts with 254... (e.g. 254712345678)
      let formattedPhone = phone.replace(/\D/g, "");
      if (formattedPhone.startsWith("0")) {
        formattedPhone = "254" + formattedPhone.slice(1);
      } else if (formattedPhone.startsWith("7") || formattedPhone.startsWith("1")) {
        formattedPhone = "254" + formattedPhone;
      }

      // Determine Transaction Type (Till Buy Goods vs Paybill)
      const transactionType = mpesaType === "till" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline";

      const stkPayload = {
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: transactionType,
        Amount: amount,
        PartyA: formattedPhone,
        PartyB: shortcode,
        PhoneNumber: formattedPhone,
        CallBackURL: callbackUrl,
        AccountReference: accountReference || "RentPayment",
        TransactionDesc: `Rent Payment for Unit ${accountReference || "Tenant"}`,
      };

      // 4. Send STK Push Request
      const stkResponse = await fetch(`${mpesaBaseUrl}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(stkPayload),
      });

      if (!stkResponse.ok) {
        const errText = await stkResponse.text();
        throw new Error(`Safaricom STK Push initiation failed: ${errText}`);
      }

      const stkData = await stkResponse.json();

      // 5. Create a payment record in 'Pending' status inside Supabase, mapping the MerchantRequestID
      if (stkData.ResponseCode === "0") {
        await supabaseAdmin.from("payments").insert({
          tenant_id: tenantId,
          unit_id: invoiceId ? null : tenantId, // placeholder or dynamic
          property_id: tenantId ? null : tenantId, // placeholder
          amount: amount,
          payment_date: new Date().toISOString().split("T")[0],
          payment_method: "M-Pesa Express",
          month_for: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
          reference: stkData.MerchantRequestID, // store merchant request ID as reference until callback updates it
          status: "Pending",
          notes: `STK Push requested via phone ${formattedPhone}. RequestID: ${stkData.CheckoutRequestID}`,
        });
      }

      return new Response(JSON.stringify(stkData), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ENDPOINT 2: POST /callback (Safaricom Webhook Callback)
    // -------------------------------------------------------------------------
    if (req.method === "POST" && path.endsWith("/callback")) {
      const callbackBody = await req.json();
      console.log("Received M-Pesa Callback payload:", JSON.stringify(callbackBody));

      const { Body: { stkCallback } } = callbackBody;

      if (!stkCallback) {
        return new Response(JSON.stringify({ error: "Invalid callback payload structure" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      const { MerchantID, CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;

      // ResultCode === 0 means success
      if (ResultCode === 0 && CallbackMetadata && CallbackMetadata.Item) {
        const items = CallbackMetadata.Item;
        
        const amountItem = items.find((i: any) => i.Name === "Amount");
        const receiptItem = items.find((i: any) => i.Name === "MpesaReceiptNumber");
        const phoneItem = items.find((i: any) => i.Name === "PhoneNumber");
        
        const amount = amountItem ? amountItem.Value : 0;
        const mpesaCode = receiptItem ? receiptItem.Value : "";
        const mpesaPhone = phoneItem ? phoneItem.Value.toString() : "";

        // 1. Find the pending payment matching the request
        const { data: pendingPayments } = await supabaseAdmin
          .from("payments")
          .select("*")
          .eq("status", "Pending")
          .like("notes", `%${CheckoutRequestID}%`)
          .limit(1);

        const payment = pendingPayments?.[0];

        if (payment) {
          // 2. Update payment status to 'Verified' and save M-Pesa Receipt Code
          await supabaseAdmin
            .from("payments")
            .update({
              status: "Verified",
              reference: mpesaCode,
              notes: `M-Pesa Express Payment verified successfully from phone ${mpesaPhone}. Callback Code: ${CheckoutRequestID}`,
            })
            .eq("id", payment.id);

          // 3. Trigger invoice settlement update using app parameters
          // We look for invoice associated with this payment's month_for or unit
          const { data: invoices } = await supabaseAdmin
            .from("invoices")
            .select("id")
            .eq("unit_id", payment.unit_id)
            .eq("month_for", payment.month_for)
            .limit(1);

          const invoice = invoices?.[0];
          if (invoice) {
            // Recalculate settlement via Supabase query updates
            // (Sum payments for this invoice and update invoice total amount_paid)
            const { data: verifiedPays } = await supabaseAdmin
              .from("payments")
              .select("amount")
              .eq("unit_id", payment.unit_id)
              .eq("month_for", payment.month_for)
              .eq("status", "Verified");

            const totalPaid = (verifiedPays || []).reduce((sum, p) => sum + (p.amount || 0), 0);
            
            await supabaseAdmin
              .from("invoices")
              .update({
                amount_paid: totalPaid,
                status: "Paid", // For simplicity, mark as Paid or calculate dynamically
              })
              .eq("id", invoice.id);
          }
        }
      } else {
        // Log transaction cancellation or failure
        console.warn(`M-Pesa STK Push transaction failed or cancelled. Code: ${ResultCode}, Description: ${ResultDesc}`);
        
        // Update pending payment to 'Failed'
        await supabaseAdmin
          .from("payments")
          .update({
            status: "Failed",
            notes: `Cancelled or Failed: ${ResultDesc}. Callback Code: ${CheckoutRequestID}`,
          })
          .like("notes", `%${CheckoutRequestID}%`);
      }

      return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Success" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Default Fallback
    return new Response(JSON.stringify({ error: "Not Found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (err) {
    console.error("M-Pesa Edge Function error:", err);
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
