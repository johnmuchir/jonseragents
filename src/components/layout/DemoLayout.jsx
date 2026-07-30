import React from "react";
import { Outlet, useParams, Link, useLocation } from "react-router-dom";
import { DemoProvider, useDemo } from "@/lib/DemoContext";
import {
  LogOut, LayoutDashboard, Building2, Users, CreditCard,
  DoorOpen, Wrench, Wallet, Bell, Settings, MoreHorizontal
} from "lucide-react";
import { useState } from "react";

// ---------------------------------------------------------------------------
// Demo-aware navigation — all links prefixed with /demo/:role/
// ---------------------------------------------------------------------------
const agentNav = [
  { label: "Home",       icon: LayoutDashboard, path: "" },
  { label: "Properties", icon: Building2,       path: "properties" },
  { label: "Tenants",    icon: Users,            path: "tenants" },
  { label: "Payments",   icon: CreditCard,       path: "payments" },
  { label: "More",       icon: MoreHorizontal,   isMore: true },
];

const tenantNav = [
  { label: "Home",     icon: LayoutDashboard, path: "" },
  { label: "My Unit",  icon: DoorOpen,        path: "tenant/unit" },
  { label: "Payments", icon: CreditCard,      path: "tenant/payments" },
  { label: "Repairs",  icon: Wrench,          path: "tenant/maintenance" },
];

const moreItems = [
  { label: "Payouts",  icon: Wallet,    path: "payouts",     iconBg: "bg-indigo-50 text-indigo-600" },
  { label: "Repairs",  icon: Wrench,    path: "maintenance", iconBg: "bg-orange-50 text-orange-600" },
  { label: "Notices",  icon: Bell,      path: "notices",     iconBg: "bg-red-50 text-red-600" },
  { label: "Settings", icon: Settings,  path: "settings",    iconBg: "bg-blue-50 text-blue-600" },
];

function DemoMobileNav() {
  const { demoRole, exitDemo } = useDemo();
  const { role } = useParams();
  const location = useLocation();
  const [showMore, setShowMore] = useState(false);

  const base = `/demo/${role}`;
  const isTenant = demoRole === "tenant";
  const navItems = isTenant ? tenantNav : agentNav;

  const isMoreActive = moreItems.some(m =>
    location.pathname === `${base}/${m.path}` || location.pathname.startsWith(`${base}/${m.path}/`)
  );

  const isActive = (path) => {
    const full = path === "" ? base : `${base}/${path}`;
    return path === ""
      ? location.pathname === full
      : location.pathname === full || location.pathname.startsWith(full + "/");
  };

  return (
    <>
      {showMore && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
          onClick={() => setShowMore(false)}
        />
      )}

      {/* More sheet */}
      <div className={`fixed bottom-16 left-0 right-0 z-50 bg-white border-t border-border rounded-t-2xl shadow-xl p-4 max-w-lg mx-auto transition-all duration-300 ease-out transform ${showMore ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none"}`}>
        <div className="flex justify-between items-center pb-3 border-b border-border/60 mb-4">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">More Menu</span>
          <button onClick={() => setShowMore(false)} className="text-[11px] text-muted-foreground font-semibold px-2 py-1 rounded bg-muted hover:bg-muted/80">Close</button>
        </div>
        <div className="grid grid-cols-4 gap-4 py-2">
          {moreItems.map(item => (
            <Link
              key={item.path}
              to={`${base}/${item.path}`}
              onClick={() => setShowMore(false)}
              className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-muted/40 transition-colors"
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${item.iconBg}`}>
                <item.icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-medium text-foreground">{item.label}</span>
            </Link>
          ))}
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-border safe-area-bottom">
        <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-1">
          {navItems.map((item) => {
            if (item.isMore) {
              return (
                <button
                  key="more"
                  onClick={() => setShowMore(!showMore)}
                  className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 rounded-lg transition-colors ${isMoreActive ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <MoreHorizontal className={`w-5 h-5 ${isMoreActive ? "stroke-[2.5]" : ""}`} />
                  <span className={`text-[10px] leading-tight ${isMoreActive ? "font-semibold" : "font-medium"}`}>More</span>
                </button>
              );
            }
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path === "" ? base : `${base}/${item.path}`}
                className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-1.5 rounded-lg transition-colors ${active ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
              >
                <item.icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className={`text-[10px] leading-tight ${active ? "font-semibold" : "font-medium"}`}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

// ---------------------------------------------------------------------------
// DemoLayoutInner — uses DemoContext (mounted by DemoProvider in App.jsx)
// ---------------------------------------------------------------------------
function DemoLayoutInner() {
  const { demoRole, exitDemo } = useDemo();

  return (
    <div className="min-h-screen bg-background pb-20 flex flex-col">
      {/* Demo sandbox banner */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 text-white shadow-md text-xs font-semibold px-4 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Interactive Demo Sandbox ({demoRole.toUpperCase()})</span>
        </div>
        <button
          onClick={exitDemo}
          className="flex items-center gap-1 text-white bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all duration-200"
        >
          <LogOut className="w-3 h-3 text-red-300" /> Exit Demo
        </button>
      </div>

      <div className="flex-1 w-full">
        <Outlet />
      </div>

      <DemoMobileNav />
    </div>
  );
}

// ---------------------------------------------------------------------------
// DemoLayout — wraps the route tree in DemoProvider then renders the layout
// ---------------------------------------------------------------------------
export default function DemoLayout() {
  return (
    <DemoProvider>
      <DemoLayoutInner />
    </DemoProvider>
  );
}
