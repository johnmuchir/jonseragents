import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";

// Layouts
import AppLayout from "@/components/layout/AppLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

import Brochure from "@/pages/Brochure";

// Public Pages & Auth
import Welcome from "@/pages/Welcome";
import Login from "@/pages/Login";
import AcceptInvite from "@/pages/AcceptInvite";
import TenantSignup from "@/pages/TenantSignup";
import ResetPassword from "@/pages/ResetPassword";
import PublicUnit from "@/pages/PublicUnit";
import PageNotFound from "@/lib/PageNotFound";

// Dashboards
import Dashboard from "@/pages/Dashboard";
import LandlordDashboard from "@/pages/LandlordDashboard";
import AgentDashboard from "@/pages/AgentDashboard";
import TenantDashboard from "@/pages/TenantDashboard";
import CaretakerDashboard from "@/pages/CaretakerDashboard";

// Landlord/Agent Pages
import Properties from "@/pages/Properties";
import PropertyDetail from "@/pages/PropertyDetail";
import Units from "@/pages/Units";
import Tenants from "@/pages/Tenants";
import TenantDetail from "@/pages/TenantDetail";
import Payments from "@/pages/Payments";
import AgentMaintenance from "@/pages/AgentMaintenance";
import Notices from "@/pages/Notices";
import Invitations from "@/pages/Invitations";
import Settings from "@/pages/Settings";
import Payouts from "@/pages/Payouts";

// Tenant Pages
import TenantUnit from "@/pages/TenantUnit";
import TenantPayments from "@/pages/TenantPayments";
import TenantMaintenance from "@/pages/TenantMaintenance";

// ---------------------------------------------------------------------------
// Real app: role-based home redirect
// ---------------------------------------------------------------------------
function HomeRedirect() {
  const { profile } = useAuth();
  const role = profile?.role || "tenant";

  if (role === "agent")    return <AgentDashboard />;
  if (role === "landlord") return <Dashboard />;
  if (role === "caretaker") return <CaretakerDashboard />;
  return <TenantDashboard />;
}

export default function App() {
  return (
    <Routes>
      {/* Public / Auth Pages */}
      <Route path="/welcome"         element={<Welcome />} />
      <Route path="/brochure"        element={<Brochure />} />
      <Route path="/login"           element={<Login />} />
      <Route path="/accept-invite"   element={<AcceptInvite />} />
      <Route path="/tenant-signup"   element={<TenantSignup />} />
      <Route path="/reset-password"  element={<ResetPassword />} />
      <Route path="/public/unit/:id" element={<PublicUnit />} />

      {/* Protected Real App Routes */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/welcome" replace />} />}>
        <Route element={<AppLayout />}>
          <Route path="/"                      element={<HomeRedirect />} />
          <Route path="/properties"            element={<Properties />} />
          <Route path="/properties/:id"        element={<PropertyDetail />} />
          <Route path="/units"                 element={<Units />} />
          <Route path="/tenants"               element={<Tenants />} />
          <Route path="/tenants/:id"           element={<TenantDetail />} />
          <Route path="/payments"              element={<Payments />} />
          <Route path="/maintenance"           element={<AgentMaintenance />} />
          <Route path="/notices"               element={<Notices />} />
          <Route path="/invitations"           element={<Invitations />} />
          <Route path="/brochure"              element={<Brochure />} />
          <Route path="/settings"              element={<Settings />} />
          <Route path="/payouts"               element={<Payouts />} />
          <Route path="/tenant/unit"           element={<TenantUnit />} />
          <Route path="/tenant/payments"       element={<TenantPayments />} />
          <Route path="/tenant/maintenance"    element={<TenantMaintenance />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}
