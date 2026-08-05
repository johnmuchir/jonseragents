import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { 
  Building2, ShieldCheck, Users,
  CheckCircle, Mail, Info, Wallet,
  TrendingUp, FileSpreadsheet, Key, Wrench, MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";

const rolesConfig = {
  agent: {
    title: "Property Agent / Admin",
    icon: ShieldCheck,
    color: "from-indigo-500 to-purple-600",
    features: [
      "Add and manage properties & units",
      "Manage tenant details & check-ins",
      "Create leases and set deposit ledgers",
      "Record payments & review automated invoices",
      "Disburse landlord payouts & manage caretakers",
    ],
  },
  landlord: {
    title: "Property Owner / Landlord",
    icon: Wallet,
    color: "from-emerald-500 to-teal-600",
    features: [
      "High-level financial & occupancy analytics",
      "View rent collection rates & payout history",
      "Inspect owned property assets & units",
      "Request disbursements/payouts from agents",
    ],
  },
  caretaker: {
    title: "On-Site Caretaker",
    icon: Users,
    color: "from-amber-500 to-orange-600",
    features: [
      "Oversee physical property operations",
      "View occupant lists per unit",
      "Manage maintenance work orders",
      "Coordinate repair contractors",
    ],
  },
  tenant: {
    title: "Resident / Tenant",
    icon: Building2,
    color: "from-sky-500 to-blue-600",
    features: [
      "Access private tenant portal",
      "View active lease details & deposit status",
      "Review and pay monthly invoices online",
      "Submit & track maintenance repair requests",
    ],
  },
};

export default function Welcome() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState("agent");

  // If already authenticated with a real session, go straight to the app
  useEffect(() => {
    if (isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Launch demo — just navigate to /demo/:role. No signOut, no localStorage.
  const handleLaunchDemo = (role) => {
    navigate(`/demo/${role}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-900">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent font-outfit">
              ApartaBase
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12 space-y-16">
        {/* Hero */}
        <section className="text-center space-y-6 max-w-2xl mx-auto py-4">
          <h1 className="text-4xl md:text-5xl font-extrabold font-outfit tracking-tight leading-[1.15] bg-gradient-to-br from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            ApartaBase Property Management Platform
          </h1>
          <p className="text-base text-slate-400 leading-relaxed">
            Apartabase is a modern property administration system with dedicated portals
            for agents, landlords, caretakers, and tenants. Explore the system live,
            request a signup invite, or try role-based demos.
          </p>
        </section>

        {/* Role Tabs */}
        <section className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold font-outfit">How ApartaBase Works</h2>
            <p className="text-xs text-slate-400">Select a role below to explore features and launch its interactive demo.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {Object.entries(rolesConfig).map(([key, config]) => {
              const Icon = config.icon;
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl border text-xs font-bold transition-all duration-200 ${
                    isActive
                      ? "bg-slate-800/80 border-slate-700/80 text-white shadow-sm"
                      : "bg-slate-950/40 border-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-900/50"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                  <span className="capitalize">{key}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-slate-950/60 border border-slate-900/80 rounded-2xl p-6 grid md:grid-cols-5 gap-6 items-center">
            <div className="md:col-span-3 space-y-4">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-400">Active View</span>
              <h3 className="text-lg font-bold text-white">{rolesConfig[activeTab].title}</h3>
              <ul className="space-y-2.5 text-xs text-slate-300">
                {rolesConfig[activeTab].features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-2 flex flex-col items-center justify-center p-4 border-t md:border-t-0 md:border-l border-slate-900/80 gap-4">
              <p className="text-xs text-center text-slate-400 max-w-[200px]">
                Ready to preview this dashboard with real interactive data?
              </p>
            </div>
          </div>
        </section>

        {/* About Us */}
        <section className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold font-outfit text-white">About Us</h2>
            <p className="text-xs text-slate-400">
              Transforming property operations through unified digital ledgers.
            </p>
          </div>
          <div className="text-xs text-slate-300 leading-relaxed space-y-3">
            <p>
              ApartaBase is a premium, next-generation property management ecosystem built for modern real estate operations. By connecting property agents, landlords, caretakers, and tenants in a single synchronized ledger, we eliminate manual friction, reduce accounting overhead, and build long-term trust between owners and managers.
            </p>
            <p>
              Our mission is to replace legacy spreadsheets with real-time financial transparency, mobile-first maintenance operations, and self-service resident onboarding.
            </p>
          </div>
        </section>

        {/* Our Services & Solutions */}
        <section className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold font-outfit text-white">Core Services & Solutions</h2>
            <p className="text-xs text-slate-400">
              Modern digital services designed to streamline estate management and lease operations.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-950/50 border border-slate-900 rounded-2xl p-5 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 text-indigo-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Automated Rental Reconciliation</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Rent collection is monitored via secure automated callback gateways (e.g. M-Pesa). Payments instantly reconcile against active invoices, completely eliminating manual statement matching and bookkeeping errors.
              </p>
            </div>

            <div className="bg-slate-950/50 border border-slate-900 rounded-2xl p-5 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20 text-emerald-400">
                <Key className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Digital Resident Onboarding</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tenants check in and secure leases online. Scanning a unit QR code signage allows residents to self-signup, select vacant units, sign digital lease agreements, and pay deposits in minutes.
              </p>
            </div>

            <div className="bg-slate-950/50 border border-slate-900 rounded-2xl p-5 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 flex items-center justify-center border border-sky-500/20 text-sky-400">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Owner Transparency Ledger</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Property owners get direct access to performance analytics. Landlords monitor rent collection percentages, download occupancy schedules, and track monthly agent commission payouts transparently.
              </p>
            </div>

            <div className="bg-slate-950/50 border border-slate-900 rounded-2xl p-5 space-y-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-400">
                <Wrench className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-white">Smart Maintenance Operations</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tenants upload repair orders directly. Caretakers inspect tickets and dispatch contractors immediately, resolving physical building issues quickly to maintain and protect property asset values.
              </p>
            </div>
          </div>

          {/* Elevator Pitch Helper Card */}
          <div className="bg-gradient-to-r from-indigo-950/30 to-purple-950/30 border border-indigo-900/30 rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-start">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-indigo-300">Landlord Presentation Script</h4>
              <p className="text-xs text-slate-300 leading-relaxed italic">
                &ldquo;Mr. Landlord, we manage your properties using ApartaBase. Unlike other agents who match rent manually, our system reconciles payments instantly via automated gateways. Tenants onboard themselves digitally in minutes, and we give you an owner portal to monitor occupancy, payments, and payouts live from your phone.&rdquo;
              </p>
            </div>
          </div>
        </section>

        {/* Access Info */}
        <section className="bg-slate-900/30 border border-slate-900/80 rounded-3xl p-6 md:p-8">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shrink-0">
              <Mail className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="flex-1 space-y-1.5">
              <h2 className="text-base font-bold font-outfit">Getting Real Access</h2>
              <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
                ApartaBase is a private property management platform. Access is granted
                by your property agent via a secure email registration link or by scanning
                the tenant self-signup QR code flyer located at the property gate.
              </p>
            </div>
            <div className="flex items-center gap-2 p-3.5 bg-slate-950/80 border border-slate-900 rounded-xl text-xs text-slate-400 shrink-0">
              <Info className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>
                Already invited?{" "}
                <button
                  id="sign-in-link"
                  onClick={() => navigate("/login")}
                  className="text-indigo-400 font-semibold hover:underline underline-offset-2"
                >
                  Sign in here →
                </button>
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-900/60 bg-slate-950/40 py-10 mt-16 text-center text-xs text-slate-600">
        <p>© 2026 ApartaBase. Premium Property Management Suite.</p>
      </footer>
    </div>
  );
}
