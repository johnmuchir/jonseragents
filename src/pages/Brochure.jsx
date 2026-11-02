import React, { useRef, useState } from "react";
import PageHeader from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Download, Copy, Check, QrCode, Building2, CreditCard, ShieldCheck, Wrench, BarChart3, Users, Sparkles, FileText, ArrowRight, Mail, Phone, Globe } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export default function Brochure() {
  const { toast } = useToast();
  const brochureRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [downloadingImg, setDownloadingImg] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const targetUrl = "https://www.apartabase.com/welcome";
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(targetUrl)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    toast({ title: "Link Copied!", description: targetUrl });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadImage = async () => {
    if (!brochureRef.current) return;
    setDownloadingImg(true);
    try {
      const canvas = await html2canvas(brochureRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#0b0f19",
      });
      const link = document.createElement("a");
      link.download = "Apartabase-Advertising-Brochure.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast({ title: "Brochure Image Downloaded", description: "Saved high-resolution PNG brochure flyer." });
    } catch (err) {
      console.error(err);
      toast({ title: "Download Failed", description: "Could not render brochure image.", variant: "destructive" });
    } finally {
      setDownloadingImg(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!brochureRef.current) return;
    setDownloadingPdf(true);
    try {
      const canvas = await html2canvas(brochureRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#0b0f19",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      
      const scaledWidth = imgWidth * ratio;
      const scaledHeight = imgHeight * ratio;
      const xOffset = (pdfWidth - scaledWidth) / 2;
      const yOffset = (pdfHeight - scaledHeight) / 2;

      pdf.addImage(imgData, "PNG", xOffset, yOffset, scaledWidth, scaledHeight);
      pdf.save("Apartabase-Advertising-Brochure.pdf");

      toast({ title: "Brochure PDF Downloaded", description: "Saved vector PDF document." });
    } catch (err) {
      console.error(err);
      toast({ title: "PDF Generation Failed", description: "Could not build PDF brochure.", variant: "destructive" });
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 hidden lg:block text-slate-100 pb-16">
      {/* Top Header */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-30 px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-md shadow-indigo-500/20">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white font-outfit">JonserAgents Marketing Brochure</h1>
              <p className="text-[11px] text-slate-400">Download printable flyer or vector PDF with QR Code</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyLink}
              className="border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-xs gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy Link"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleDownloadImage}
              disabled={downloadingImg}
              className="bg-slate-800 hover:bg-slate-700 text-white text-xs gap-1.5 border border-slate-700"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              {downloadingImg ? "Generating..." : "Download PNG"}
            </Button>
            <Button
              size="sm"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold gap-1.5 shadow-lg shadow-indigo-600/30"
            >
              <FileText className="w-3.5 h-3.5" />
              {downloadingPdf ? "Building PDF..." : "Download PDF"}
            </Button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-4xl mx-auto px-4 py-2 space-y-8">

        {/* Printable Brochure Card Wrapper */}
        <div className="flex justify-center">
          <div
            ref={brochureRef}
            className="w-full max-w-[680px] bg-[#0b0f19] border border-indigo-500/30 rounded-3xl p-4 shadow-2xl relative overflow-hidden text-slate-100 font-sans"
          >
            {/* Background Decorative Glow Effects */}
            <div className="absolute -top-32 -right-32 w-80 h-80 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

            {/* Header Badge */}
            <div className="flex items-center bg-slate-800 justify-between border-b border-slate-800/80 p-4 mb-4 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center">
                  <img src="/logo.png" alt="icon" className="w-10 h-10 rounded"/>
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-xl font-extrabold text-white tracking-tight font-outfit">JonserAgents</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium">Premium Property Management Suite</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-950/60 border border-indigo-800/50 px-3 py-1 rounded-full">
                  Official Brochure
                </span>
              </div>
            </div>

            {/* Hero Headline */}
            <div className="text-center relative space-y-2 mb-4">
              <div className="absolute top-0 left-0 opacity-15 w-full h-full bg-slate-500 rounded-lg">
                 <img src="/logo.png" alt="logo" className="w-full h-full" />
                </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-outfit leading-tight">
                Streamline Your Properties & Elevate Resident Satisfaction
              </h2>
              <div className="space-y-2">
                <h2 className="text- font-bold text-xl tracking-tight">Who we are</h2>
                <blockquote className="border-l-4 border-[#C9922A] pl-2 text-start">
                  <p className="text-slate-300 text-sm leading-relaxed">
                    We specialize in managing and leasing residential properties, ensuring
                    maximum returns for our clients through efficient operations and strategic marketing.
                    Our proactive approach and deep market knowledge position us as the preferred partner for property owners seeking reliable
                    management solutions.

                    With years of industry experience, we have developed a deep understanding of the local real estate landscape, allowing us to deliver exceptional results for our clients.
                  </p>
                </blockquote>
              </div>
              <div className="mt-4">
                <h1 className="font-bold text-xl tracking-tight">Transparent And Tech-Driven</h1>
                <blockquote className="border-l-4 border-[#C9922A] pl-2 text-start">
                  <p className="text-slate-300 text-sm leading-relaxed">
                    We differentiate ourselves through an unwavering commitment to transparency,
                    reinforced by our innovative use of technology to simplify and elevate the rental experience.
                    By embedding efficiency and clarity into every stage of the process,
                    our technology-driven approach eliminates unnecessary friction, ensures seamless communication,
                    and provides tenants and property owners alike with complete visibility.
                    This integration of transparency and streamlined systems not only builds trust but also guarantees
                    that the rental journey is smooth, reliable, and consistently aligned with modern expectations.
                  </p>
                </blockquote>
              </div>
            </div>

            {/* Core Pillars Grid */}
            <div className="grid grid-cols-1 gap-2 mb-4">
              <div className="space-y-1 text-center">
                <h1 className="font-bold text-xl tracking-tight">Smart App Features</h1>
                <p className="text-xs italic text-slate-400">
                  Built to streamline operations, eliminate guesswork, and maximize property yields.
                </p>
              </div>
              <div className="bg-slate-900/70 border border-slate-800 p-2 rounded-2xl">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-sm font-bold text-white font-outfit">Dedicated Role Portals</h3>
                </div>
                <p className="text-sm text-slate-400 leading-normal">
                  Customized dashboards tailored for Landlords, Property Managers, Caretakers, and Tenants.
                </p>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 p-2 rounded-2xl">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-green-400" />
                  <h3 className="text-sm font-bold text-white font-outfit">Real-Time Financials</h3>
                </div>
                <p className="text-sm text-slate-400 leading-normal">
                  Track occupancy rates, monthly billing, collected funds, and tenant rent payment histories live on mobile or web.
                </p>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 p-2 rounded-2xl">
                <div className="flex items-center gap-2">
                  <Wrench className="text-orange-400" />
                  <h3 className="text-sm font-bold text-white font-outfit">Other Services</h3>
                </div>
                <p className="text-sm text-slate-400 leading-normal">
                  From tenant screening to property maintenance, garbage collection, repainting and filing of KRA returns we handle it all with professionalism and care through consultation from landlord.
                </p>
              </div>
            </div>

            {/* QR Code Call-to-Action Box */}
            <div className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-500/40 rounded-2xl p-2 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left shadow-xl mb-4">
              <div className="space-y-2 flex-1">
                <h3 className="text-lg font-bold text-white font-outfit">Get in Touch With Us</h3>
                <div className="flex flex-col gap-2">
                  <a href="tel:+254700000000" className="flex items-center text-sm gap-1.5 hover:text-indigo-400 transition-colors">
                    <Phone className="text-indigo-400 size-5" />
                    <span>0734 720 875</span>
                  </a>
                  <a href="tel:+254718768435" className="flex items-center text-sm gap-1.5 hover:text-indigo-400 transition-colors">
                    <Phone className="text-indigo-400 size-5" />
                    <span>0718 768 435</span>
                  </a>
                </div>
                <div className="pt-2 border-t border-indigo-900/50 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-300">
                  <a href={targetUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-indigo-400 transition-colors">
                    <Globe className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="font-mono text-[11px]">{targetUrl}</span>
                  </a>
                </div>
              </div>
              <div className="p-2 bg-white rounded-2xl shadow-xl shrink-0 border-4 border-indigo-500/30">
                <h1 className="text-sm font-bold mb-2 text-slate-600 font-outfit">Scan to Explore</h1>
                <img
                  src={qrApiUrl}
                  alt="Apartabase QR Code"
                  className="w-24 h-24 mx-auto block rounded-lg"
                  crossOrigin="anonymous"
                />
              </div>
            </div>

            {/* Footer Notice */}
            <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-800/80 pt-4">
              <span>© 2026 Apartabase. All rights reserved.</span>
              <span className="flex items-center gap-1 text-slate-400 font-medium">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> Jonser Agents - Security & Privacy
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
