/**
 * supabase.js
 *
 * Exports the real Supabase client for all authenticated app routes.
 * Demo routes (/demo/*) use mockSupabase from @/lib/mockSupabase instead.
 *
 * The Proxy below transparently switches to the mock client when the current
 * URL is inside /demo/ — this means all existing page-level components work
 * in both contexts without any import changes.
 */

import { createClient } from '@supabase/supabase-js';
import { isDemoMode, mockAuth, mockSupabase } from './mockSupabase';

let realSupabase;
try {
  const isUrlValid = (url) => {
    try {
      const u = new URL(url);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch { return false; }
  };

  const rawUrl = import.meta.env.VITE_SUPABASE_URL;
  const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const supabaseUrl = rawUrl && isUrlValid(rawUrl) ? rawUrl : 'https://placeholder-project.supabase.co';
  const supabaseAnonKey = rawKey || 'placeholder-anon-key';

  realSupabase = createClient(supabaseUrl, supabaseAnonKey);
} catch (err) {
  console.error('Failed to initialize real Supabase client:', err);
  // Minimal fallback so the app doesn't crash on misconfiguration
  realSupabase = {
    auth: {
      async getSession()           { return { data: { session: null }, error: null }; },
      async getUser()              { return { data: { user: null },    error: null }; },
      onAuthStateChange()          { return { data: { subscription: { unsubscribe: () => {} } } }; },
      async signInWithPassword()   { return { data: { user: null }, error: new Error('Supabase client failed to initialize') }; },
      async signUp()               { return { data: { user: null }, error: new Error('Supabase client failed to initialize') }; },
      async signOut()              { return { error: null }; },
      async resetPasswordForEmail(){ return { error: null }; },
      async updateUser()           { return { data: { user: null }, error: null }; },
    },
    from() {
      const stub = {
        select() { return this; }, match() { return this; }, eq() { return this; },
        neq() { return this; },   gt() { return this; },    gte() { return this; },
        lt() { return this; },    lte() { return this; },   in() { return this; },
        or() { return this; },    order() { return this; }, limit() { return this; },
        single() { return this; }, maybeSingle() { return this; }, range() { return this; },
        insert() { return this; }, update() { return this; }, delete() { return this; },
        then(resolve) { resolve({ data: [], error: new Error('Supabase client failed to initialize'), count: 0 }); }
      };
      return stub;
    }
  };
}

// ---------------------------------------------------------------------------
// Transparent Proxy — routes to mockSupabase when inside /demo/* paths,
// otherwise falls through to the real Supabase client.
// ---------------------------------------------------------------------------
export const supabase = new Proxy(realSupabase, {
  get(target, prop) {
    if (isDemoMode()) {
      if (prop === 'from')  return mockSupabase.from.bind(mockSupabase);
      if (prop === 'auth')  return mockAuth;
    }
    const value = target[prop];
    return typeof value === 'function' ? value.bind(target) : value;
  }
});
