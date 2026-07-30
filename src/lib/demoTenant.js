/**
 * demoTenant.js
 *
 * Utility for loading a tenant record for the authenticated real user.
 * Demo tenant data is served directly by the supabase Proxy (mockDb) when
 * the route is under /demo/* — no localStorage check needed here.
 */

import { supabase } from '@/lib/supabase';

/**
 * Returns { tenant, payments } for the currently authenticated real user.
 * When called from a /demo/* route the supabase Proxy automatically routes
 * queries to mockDb, so no special demo branching is required.
 */
export async function loadDemoTenant() {
  try {
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user) return { tenant: null, payments: [] };

    const { data: tenants } = await supabase
      .from('tenants')
      .select('*')
      .eq('email', user.email)
      .limit(1);

    const tenant = tenants?.[0] ?? null;
    if (!tenant) return { tenant: null, payments: [] };

    const { data: payments } = await supabase
      .from('payments')
      .select('*')
      .eq('tenant_id', tenant.id)
      .order('payment_date', { ascending: false });

    return { tenant, payments: payments ?? [] };
  } catch {
    return { tenant: null, payments: [] };
  }
}
