/**
 * mockSupabase.js
 *
 * Standalone mock Supabase client for demo mode.
 * Used exclusively by the /demo/* route tree — never by real authenticated routes.
 *
 * isDemoMode() is purely URL-path-based: returns true only when the current
 * pathname starts with '/demo/'. No localStorage involved.
 */

import { mockDb } from './mockDb';

// ---------------------------------------------------------------------------
// Path-based demo detection — no localStorage, no side-effects
// ---------------------------------------------------------------------------
export const isDemoMode = () => {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.startsWith('/demo/');
};

// ---------------------------------------------------------------------------
// Fluent Query Builder — mimics Supabase query chains on mockDb
// ---------------------------------------------------------------------------
class DemoQueryBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.filters = [];
    this.orderConfig = null;
    this.limitVal = null;
    this.isSingle = false;
    this.isMaybeSingle = false;
    this.isMutation = false;
    this.resultData = null;
    this.rangeConfig = null;
  }

  select(columns, options) { return this; }

  match(filters) {
    for (const [k, v] of Object.entries(filters)) {
      this.filters.push({ type: 'eq', column: k, value: v });
    }
    return this;
  }

  eq(column, value)   { this.filters.push({ type: 'eq',  column, value });         return this; }
  neq(column, value)  { this.filters.push({ type: 'neq', column, value });         return this; }
  gt(column, value)   { this.filters.push({ type: 'gt',  column, value });         return this; }
  gte(column, value)  { this.filters.push({ type: 'gte', column, value });         return this; }
  lt(column, value)   { this.filters.push({ type: 'lt',  column, value });         return this; }
  lte(column, value)  { this.filters.push({ type: 'lte', column, value });         return this; }
  in(column, values)  { this.filters.push({ type: 'in',  column, values });        return this; }
  or(filterStr)       { this.filters.push({ type: 'or',  raw: filterStr });        return this; }

  range(from, to)                          { this.rangeConfig  = { from, to };             return this; }
  order(column, { ascending = true } = {}) { this.orderConfig  = { column, ascending };    return this; }
  limit(val)                               { this.limitVal     = val;                      return this; }
  single()                                 { this.isSingle     = true;                     return this; }
  maybeSingle()                            { this.isMaybeSingle = true;                    return this; }

  insert(row) {
    const rows = Array.isArray(row) ? row : [row];
    const created = rows.map(r => mockDb.create(this.tableName, r));
    this.resultData = Array.isArray(row) ? created : created[0];
    this.isMutation = true;
    return this;
  }

  update(changes) {
    const matching = this._executeSelect();
    const updated = matching.map(item => mockDb.update(this.tableName, item.id, changes)).filter(Boolean);
    this.resultData = this.isSingle ? (updated[0] ?? null) : updated;
    this.isMutation = true;
    return this;
  }

  delete() {
    const matching = this._executeSelect();
    matching.forEach(item => mockDb.delete(this.tableName, item.id));
    this.resultData = matching;
    this.isMutation = true;
    return this;
  }

  _executeSelect() {
    let data = mockDb.getTable(this.tableName);

    for (const filter of this.filters) {
      if      (filter.type === 'eq')  data = data.filter(i => i[filter.column] === filter.value);
      else if (filter.type === 'neq') data = data.filter(i => i[filter.column] !== filter.value);
      else if (filter.type === 'gt')  data = data.filter(i => i[filter.column]  >  filter.value);
      else if (filter.type === 'gte') data = data.filter(i => i[filter.column]  >= filter.value);
      else if (filter.type === 'lt')  data = data.filter(i => i[filter.column]  <  filter.value);
      else if (filter.type === 'lte') data = data.filter(i => i[filter.column]  <= filter.value);
      else if (filter.type === 'in')  data = data.filter(i => filter.values.includes(i[filter.column]));
      else if (filter.type === 'or') {
        const parts = filter.raw.split(',');
        const match = (parts[0] || '').match(/\.ilike\.(.+)$/);
        if (match?.[1]) {
          const term = match[1].replace(/%/g, '').toLowerCase();
          data = data.filter(item =>
            parts.some(p => String(item[p.split('.')[0]] || '').toLowerCase().includes(term))
          );
        }
      }
    }

    if (this.orderConfig) {
      const { column, ascending } = this.orderConfig;
      data = [...data].sort((a, b) => {
        const valA = a[column], valB = b[column];
        if (valA === valB) return 0;
        if (valA == null) return 1;
        if (valB == null) return -1;
        if (typeof valA === 'string') return ascending ? valA.localeCompare(valB) : valB.localeCompare(valA);
        return ascending ? valA - valB : valB - valA;
      });
    }

    if (this.limitVal) data = data.slice(0, this.limitVal);
    return data;
  }

  then(onfulfilled, onrejected) {
    const run = async () => {
      try {
        if (this.isMutation) {
          let res = this.resultData;
          if (this.isSingle && Array.isArray(res)) res = res[0] ?? null;
          return { data: res, error: null, count: Array.isArray(res) ? res.length : (res ? 1 : 0) };
        }
        const data = this._executeSelect();
        let result = data;
        if (this.rangeConfig) result = result.slice(this.rangeConfig.from, this.rangeConfig.to + 1);
        if (this.isSingle) {
          result = result[0] ?? null;
          if (!result) return { data: null, error: new Error('No records found'), count: 0 };
        } else if (this.isMaybeSingle) {
          result = result[0] ?? null;
        }
        return { data: result, error: null, count: data.length };
      } catch (err) {
        return { data: null, error: err, count: 0 };
      }
    };
    return run().then(onfulfilled, onrejected);
  }
}

// ---------------------------------------------------------------------------
// Mock auth — returns demo profile derived from the URL role segment
const getDemoRoleFromPath = () => {
  if (typeof window === 'undefined') return 'tenant';
  const match = window.location.pathname.match(/^\/demo\/([^/]+)/);
  return match?.[1] || 'tenant';
};

let activeDemoUser = null;
const authListeners = [];

const notifyListeners = (event, session) => {
  authListeners.forEach(cb => {
    try {
      cb(event, session);
    } catch (e) {
      console.error("Error in auth listener:", e);
    }
  });
};

export const mockAuth = {
  async getSession() {
    if (!isDemoMode()) return { data: { session: null }, error: null };
    if (activeDemoUser) {
      return {
        data: {
          session: {
            user: activeDemoUser
          }
        },
        error: null
      };
    }
    const role = getDemoRoleFromPath();
    const profile = mockDb.getTable('profiles').find(p => p.role === role) || {
      id: `demo-${role}-id`,
      email: `${role}@apartabase.app`,
      full_name: `Demo ${role.charAt(0).toUpperCase() + role.slice(1)}`,
      role,
    };
    return {
      data: {
        session: {
          user: { id: profile.id, email: profile.email, user_metadata: { full_name: profile.full_name, role: profile.role } }
        }
      },
      error: null
    };
  },

  async getUser() {
    const { data: { session } } = await this.getSession();
    return { data: { user: session?.user ?? null }, error: null };
  },

  async signInWithPassword() { return { data: { user: null }, error: new Error('Use real login at /login') }; },
  
  async signUp({ email, password, options }) {
    const role = options?.data?.role || 'tenant';
    const fullName = options?.data?.full_name || '';
    const phone = options?.data?.phone || '';
    const userId = `demo-user-${Math.random().toString(36).substring(2, 7)}`;
    
    const newProfile = {
      id: userId,
      email,
      full_name: fullName,
      role,
      phone,
    };
    mockDb.create('profiles', newProfile);
    
    const mockUser = {
      id: userId,
      email,
      user_metadata: {
        full_name: fullName,
        role,
        phone,
      }
    };
    
    activeDemoUser = mockUser;
    
    const session = { user: mockUser };
    notifyListeners('SIGNED_IN', session);
    
    return { data: { user: mockUser, session }, error: null };
  },

  async signOut() {
    activeDemoUser = null;
    notifyListeners('SIGNED_OUT', null);
    return { error: null };
  },

  async resetPasswordForEmail() { return { error: null }; },
  async updateUser()         { return { data: { user: {} }, error: null }; },

  onAuthStateChange(callback) {
    authListeners.push(callback);
    // Initial call to let context pick up current session
    this.getSession().then(({ data: { session } }) => {
      if (session) callback('SIGNED_IN', session);
    });
    return {
      data: {
        subscription: {
          unsubscribe: () => {
            const idx = authListeners.indexOf(callback);
            if (idx !== -1) authListeners.splice(idx, 1);
          }
        }
      }
    };
  },
};

// ---------------------------------------------------------------------------
// mockSupabase — the client used by all /demo/* pages
// ---------------------------------------------------------------------------
export const mockSupabase = {
  auth: mockAuth,
  from: (tableName) => new DemoQueryBuilder(tableName),
};
