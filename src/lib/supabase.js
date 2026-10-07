import { createClient } from '@supabase/supabase-js';

let client;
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

  client = createClient(supabaseUrl, supabaseAnonKey);
} catch (err) {
  console.error('Failed to initialize real Supabase client:', err);
  // Minimal fallback so the app doesn't crash on misconfiguration
  client = {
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

export const supabase = client;
