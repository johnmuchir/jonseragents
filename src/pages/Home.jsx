import React from "react";
import { useAuth } from "@/lib/AuthContext";
import AgentDashboard from "@/pages/AgentDashboard";
import LandlordDashboard from "@/pages/LandlordDashboard";
import TenantDashboard from "@/pages/TenantDashboard";
import CaretakerDashboard from "@/pages/CaretakerDashboard";

export default function Home() {
  const { profile } = useAuth();
  const role = profile?.role || "landlord";

  if (role === "tenant") return <TenantDashboard />;
  if (role === "agent") return <AgentDashboard />;
  if (role === "caretaker") return <CaretakerDashboard />;
  return <LandlordDashboard />;
}