/**
 * DemoContext.jsx
 *
 * Standalone context for demo mode. Mounted only under /demo/* routes.
 * Has zero dependency on real auth, Supabase sessions, or localStorage.
 *
 * Provides:
 *   demoRole    — the role string from the URL (e.g. "agent", "tenant")
 *   demoProfile — a mock profile object matching the role
 *   exitDemo()  — clears demo and navigates to /welcome
 */

import React, { createContext, useContext, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mockDb } from '@/lib/mockDb';

const DemoContext = createContext(null);

const VALID_ROLES = ['agent', 'landlord', 'caretaker', 'tenant'];

export function DemoProvider({ children }) {
  const { role } = useParams();
  const navigate = useNavigate();

  const demoRole = VALID_ROLES.includes(role) ? role : 'tenant';

  const demoProfile = useMemo(() => {
    return (
      mockDb.getTable('profiles').find(p => p.role === demoRole) || {
        id: `demo-${demoRole}-id`,
        email: `${demoRole}@apartabase.app`,
        full_name: `Demo ${demoRole.charAt(0).toUpperCase() + demoRole.slice(1)}`,
        role: demoRole,
        phone: '+254 700 000000',
      }
    );
  }, [demoRole]);

  const exitDemo = () => {
    navigate('/welcome', { replace: true });
  };

  return (
    <DemoContext.Provider value={{ demoRole, demoProfile, exitDemo }}>
      {children}
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error('useDemo must be used within DemoProvider (inside a /demo/* route)');
  return ctx;
}
