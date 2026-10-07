import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [activeTenant, setActiveTenantState] = useState(null);
  const [activeTenants, setActiveTenants] = useState([]);

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) return null;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw error;
      return data;
    } catch (err) {
      console.error('Error fetching user profile:', err);
      return null;
    }
  }, []);

  const loadTenantProfiles = useCallback(async (userId, userEmail) => {
    if (!userId) {
      setActiveTenants([]);
      setActiveTenantState(null);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .or(`user_id.eq.${userId},email.eq.${userEmail}`)
        .eq('status', 'Active')
        .order('created_date', { ascending: false });

      if (error) throw error;

      setActiveTenants(data || []);
      if (data && data.length > 0) {
        const savedId = localStorage.getItem('selected_tenant_id');
        const matched = data.find(t => t.id === savedId) || data[0];
        setActiveTenantState(matched);
      } else {
        // Fallback: check if there are inactive tenant records to support move-out view
        const { data: inactiveData } = await supabase
          .from('tenants')
          .select('*')
          .or(`user_id.eq.${userId},email.eq.${userEmail}`)
          .order('created_date', { ascending: false })
          .limit(1);

        if (inactiveData && inactiveData.length > 0) {
          setActiveTenantState(inactiveData[0]);
        } else {
          setActiveTenantState(null);
        }
      }
    } catch (err) {
      console.error('Error loading active tenants:', err);
    }
  }, []);

  const switchTenant = useCallback((tenantId) => {
    const matched = activeTenants.find(t => t.id === tenantId);
    if (matched) {
      localStorage.setItem('selected_tenant_id', tenantId);
      setActiveTenantState(matched);
    }
  }, [activeTenants]);

  const initAuth = useCallback(async () => {
    setIsLoadingAuth(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const p = await fetchProfile(session.user.id);
        setUser(session.user);
        setProfile(p);
        await loadTenantProfiles(session.user.id, session.user.email);
      } else {
        setUser(null);
        setProfile(null);
        setActiveTenants([]);
        setActiveTenantState(null);
      }
    } catch (err) {
      console.error('Error during initAuth:', err);
    } finally {
      setIsLoadingAuth(false);
    }
  }, [fetchProfile, loadTenantProfiles]);

  useEffect(() => {
    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (session?.user) {
          const p = await fetchProfile(session.user.id);
          setUser(session.user);
          setProfile(p);
          await loadTenantProfiles(session.user.id, session.user.email);
        } else {
          setUser(null);
          setProfile(null);
          setActiveTenants([]);
          setActiveTenantState(null);
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setProfile(null);
        setActiveTenants([]);
        setActiveTenantState(null);
        localStorage.removeItem('selected_tenant_id');
      }
      setIsLoadingAuth(false);
    });

    return () => subscription.unsubscribe();
  }, [initAuth, fetchProfile, loadTenantProfiles]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setActiveTenants([]);
    setActiveTenantState(null);
    localStorage.removeItem('selected_tenant_id');
  }, []);

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated,
        isLoadingAuth,
        activeTenant,
        activeTenants,
        switchTenant,
        signOut,
        resetPassword,
        refetchProfile: async () => {
          if (user) {
            const p = await fetchProfile(user.id);
            setProfile(p);
            await loadTenantProfiles(user.id, user.email);
          }
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
