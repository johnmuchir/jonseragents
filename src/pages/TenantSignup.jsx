import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { entities } from "@/api/supabaseClient";
import { useAuth } from "@/lib/AuthContext";
import { Building2, Lock, User, Phone, Mail, CheckCircle2, ChevronRight, Home, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import confetti from "canvas-confetti";

export default function TenantSignup() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, isAuthenticated, refetchProfile } = useAuth();
  
  const isDemo = window.location.pathname.startsWith("/demo/");
  
  // Steps: 1 = Signup, 2 = Select Unit, 3 = Success
  const [step, setStep] = useState(1);
  const [isSignIn, setIsSignIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loading, setLoading] = useState(false);

  // Form State - Step 1
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Form State - Step 2
  const [properties, setProperties] = useState([]);
  const [units, setUnits] = useState([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [leaseStart, setLeaseStart] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  // Successful onboarding data to display
  const [onboardedInfo, setOnboardedInfo] = useState(null);
  const [existingOccupancies, setExistingOccupancies] = useState([]);
  const [showMultiPrompt, setShowMultiPrompt] = useState(false);

  // Check user session and whether they are already checked in
  useEffect(() => {
    async function initCheck() {
      if (isAuthenticated && user) {
        setLoading(true);
        try {
          // Check if user has active tenant records
          const { data: activeTenantsList, error } = await supabase
            .from("tenants")
            .select("*")
            .eq("user_id", user.id)
            .eq("status", "Active");

          if (activeTenantsList && activeTenantsList.length > 0) {
            setExistingOccupancies(activeTenantsList);
            setShowMultiPrompt(true);
          } else {
            // Skip account creation, proceed directly to unit selection
            setStep(2);
            loadProperties();
          }
        } catch (e) {
          console.error("Error checking tenant record:", e);
        } finally {
          setLoading(false);
          setCheckingSession(false);
        }
      } else {
        setCheckingSession(false);
      }
    }
    initCheck();
  }, [isAuthenticated, user, navigate, isDemo]);

  // Load properties for Step 2
  const loadProperties = async () => {
    try {
      const data = await entities.Property.list();
      setProperties(data);
    } catch (err) {
      console.error("Failed to load properties:", err);
      toast({ title: "Error loading properties", variant: "destructive" });
    }
  };

  // Load vacant units when property changes
  useEffect(() => {
    if (!selectedPropertyId) {
      setUnits([]);
      return;
    }
    async function loadUnits() {
      try {
        const data = await entities.Unit.filter({
          property_id: selectedPropertyId,
          status: "Vacant",
        });
        setUnits(data);
      } catch (err) {
        console.error("Failed to load vacant units:", err);
        toast({ title: "Error loading units", variant: "destructive" });
      }
    }
    loadUnits();
  }, [selectedPropertyId]);

  // Step 1: Sign up user
  const handleSignUp = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    if (password.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
            role: "tenant",
          },
        },
      });
      if (error) throw error;

      toast({ title: "Account created successfully!" });
      // Once signed up, the trigger creates a profile.
      // If we are auto-logged in, useEffect will handle moving to Step 2.
      // If not auto-logged in, we can proceed to step 2 anyway as the UI transitions,
      // but let's wait a brief moment for the session to activate.
      // In demo mode or auto-login, they are immediately signed in.
      // If they are not signed in, we fall back to manual login page.
      // In our mock/demo or auto-confirm, they are signed in immediately.
      setTimeout(() => {
        setStep(2);
        loadProperties();
      }, 500);
    } catch (err) {
      toast({
        title: "Registration failed",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Sign in user
  const handleSignIn = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });
      if (error) throw error;

      toast({ title: "Signed in successfully!" });
      // Once signed in, useEffect will detect the user and call refetchProfile.
      // We also fetch properties and transition to step 2.
      setTimeout(() => {
        setStep(2);
        loadProperties();
      }, 500);
    } catch (err) {
      toast({
        title: "Sign in failed",
        description: err.message || "Invalid email or password.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Complete Check-in (Property & Unit)
  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (!selectedPropertyId || !selectedUnitId) return;

    setLoading(true);
    try {
      const activeUser = user || (await supabase.auth.getUser()).data.user;
      if (!activeUser) {
        toast({ title: "Session expired", description: "Please sign in and select your unit.", variant: "destructive" });
        navigate("/login");
        return;
      }

      // Fetch metadata of unit and property
      const unit = units.find((u) => u.id === selectedUnitId);
      const property = properties.find((p) => p.id === selectedPropertyId);

      const resolvedName = fullName || activeUser.user_metadata?.full_name || activeUser.email;
      const resolvedPhone = phone || activeUser.user_metadata?.phone || "";

      // 1. Create the tenant profile in public.tenants
      const newTenant = await entities.Tenant.create({
        full_name: resolvedName,
        phone: resolvedPhone,
        email: activeUser.email,
        property_id: selectedPropertyId,
        unit_id: selectedUnitId,
        unit_number: unit?.unit_number || "",
        property_name: property?.name || "",
        monthly_rent: unit?.monthly_rent || 0,
        status: "Active",
        lease_start: leaseStart,
        user_id: activeUser.id,
      });

      // 2. Update public.units to Occupied
      await entities.Unit.update(selectedUnitId, {
        status: "Occupied",
        tenant_name: resolvedName,
        tenant_id: newTenant.id,
      });

      // 3. Create active Lease record
      await entities.Lease.create({
        unit_id: selectedUnitId,
        property_id: selectedPropertyId,
        tenant_id: newTenant.id,
        start_date: leaseStart,
        monthly_rent: unit?.monthly_rent || 0,
        deposit: unit?.monthly_rent || 0, // Default security deposit equal to 1 month rent
        status: "Active",
      });

      // Refresh AuthContext profile so roles propagate immediately
      await refetchProfile();

      setOnboardedInfo({
        propertyName: property?.name,
        unitNumber: unit?.unit_number,
      });

      // Move to Success Step
      setStep(3);

      // Trigger Confetti!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch (err) {
      console.error("Check-in failed:", err);
      toast({
        title: "Check-in failed",
        description: err.message || "An error occurred during unit association.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-slate-100 flex items-center justify-center p-4 font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
      <div className="w-full max-w-md">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Building2 className="w-5.5 h-5.5 text-white" />
            </div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent font-outfit">
              ApartaBase
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Resident Portal Onboarding</h1>
          <p className="text-xs text-slate-400 mt-1">Register and secure your apartment key online</p>
        </div>

        {/* Step Indicator */}
        {step < 3 && !showMultiPrompt && (
          <div className="flex items-center justify-center gap-3 mb-6">
            <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full border transition-all duration-300 ${
              step === 1 
                ? "bg-indigo-500/10 border-indigo-500 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.2)]" 
                : "bg-slate-950/40 border-slate-800 text-slate-500"
            }`}>
              1. SIGN UP
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full border transition-all duration-300 ${
              step === 2 
                ? "bg-indigo-500/10 border-indigo-500 text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.2)]" 
                : "bg-slate-950/40 border-slate-800 text-slate-500"
            }`}>
              2. SELECT UNIT
            </span>
          </div>
        )}

        {/* Form Container */}
        <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
          
          {/* Decorative glowing gradient */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

          {showMultiPrompt ? (
            <div className="space-y-4 relative z-10 text-center py-2">
              <div className="mx-auto w-12 h-12 bg-indigo-500/10 rounded-xl flex items-center justify-center border border-indigo-500/20 text-indigo-400 mb-2">
                <Building2 className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-white">Active Occupancies</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                You are currently checked in to the following units under this account:
              </p>
              
              <div className="space-y-2 max-h-48 overflow-y-auto py-1">
                {existingOccupancies.map((occ) => (
                  <div key={occ.id} className="bg-slate-950/40 border border-slate-800 rounded-xl p-3 text-left flex justify-between items-center">
                    <div>
                      <p className="text-xs font-bold text-slate-200">{occ.property_name}</p>
                      <p className="text-[10px] text-slate-400">Unit {occ.unit_number}</p>
                    </div>
                    <span className="text-[10px] text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full font-semibold">
                      Active
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-3">
                <Button
                  onClick={() => {
                    setShowMultiPrompt(false);
                    setStep(2);
                    loadProperties();
                  }}
                  className="w-full h-11 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl transition-all duration-200"
                >
                  Link Another Unit
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => navigate(isDemo ? "/demo/tenant" : "/", { replace: true })}
                  className="w-full h-11 bg-transparent border-slate-800 hover:bg-slate-900 text-slate-300 hover:text-white font-semibold text-xs tracking-wider uppercase rounded-xl transition-all"
                >
                  Go to Resident Portal
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* STEP 1: Registration or Sign In Form */}
              {step === 1 && (
            <div className="space-y-4 relative z-10">
              {isSignIn ? (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-slate-300 text-xs">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="e.g. john@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pass" className="text-slate-300 text-xs">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="pass"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl transition-all duration-200 mt-2"
                  >
                    {loading ? "Signing In..." : "Sign In & Continue"}
                  </Button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setIsSignIn(false)}
                      className="text-xs text-indigo-400 hover:underline font-semibold"
                    >
                      Need to create an account? Sign up here
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="fullname" className="text-slate-300 text-xs">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="fullname"
                        placeholder="e.g. John Kamau"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-slate-300 text-xs">Phone (M-Pesa)</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="phone"
                        placeholder="e.g. 0712345678"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-slate-300 text-xs">Email Address</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="e.g. john@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pass" className="text-slate-300 text-xs">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="pass"
                        type="password"
                        placeholder="Min. 8 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm" className="text-slate-300 text-xs">Confirm Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <Input
                        id="confirm"
                        type="password"
                        placeholder="Re-enter password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl transition-all duration-200 mt-2"
                  >
                    {loading ? "Creating Account..." : "Create Account & Continue"}
                  </Button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => setIsSignIn(true)}
                      className="text-xs text-indigo-400 hover:underline font-semibold"
                    >
                      Already have an account? Sign in here
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* STEP 2: Property & Unit Selection */}
          {step === 2 && (
            <form onSubmit={handleCheckIn} className="space-y-4 relative z-10">
              <div className="bg-indigo-950/30 border border-indigo-850/40 rounded-xl p-3 text-[11px] text-indigo-300 flex items-start gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <p>Welcome! Account registered. Now select your property and unit to finalize checkout.</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-300 text-xs">Apartment Property</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 z-10" />
                  <Select value={selectedPropertyId} onValueChange={(val) => { setSelectedPropertyId(val); setSelectedUnitId(""); }}>
                    <SelectTrigger className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11">
                      <SelectValue placeholder="Select Property" />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-950 border-slate-800 text-slate-200">
                      {properties.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selectedPropertyId && (
                <div className="space-y-1.5">
                  <Label className="text-slate-300 text-xs">Vacant Unit Number</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 z-10" />
                    <Select value={selectedUnitId} onValueChange={setSelectedUnitId}>
                      <SelectTrigger className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11">
                        <SelectValue placeholder="Select Unit" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-950 border-slate-800 text-slate-200">
                        {units.length === 0 ? (
                          <SelectItem value="none" disabled>No vacant units</SelectItem>
                        ) : (
                          units.map((u) => (
                            <SelectItem key={u.id} value={u.id}>
                              Unit {u.unit_number} — {u.unit_type} (KES {u.monthly_rent?.toLocaleString()}/mo)
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="lease-start" className="text-slate-300 text-xs">Check-in Date / Lease Start</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <Input
                    id="lease-start"
                    type="date"
                    value={leaseStart}
                    onChange={(e) => setLeaseStart(e.target.value)}
                    required
                    className="bg-slate-950/60 border-slate-800 focus:border-indigo-500 pl-9 text-slate-100 text-sm h-11"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading || !selectedPropertyId || !selectedUnitId}
                className="w-full h-11 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl transition-all duration-200 mt-2"
              >
                {loading ? "Checking in..." : "Complete Check-In"}
              </Button>
            </form>
          )}

          {/* STEP 3: SUCCESS */}
          {step === 3 && onboardedInfo && (
            <div className="text-center py-6 space-y-5 relative z-10">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-white">Check-in Completed!</h2>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  Congratulations! You have successfully registered your lease for{" "}
                  <strong className="text-slate-200">Unit {onboardedInfo.unitNumber}</strong> at{" "}
                  <strong className="text-indigo-400">{onboardedInfo.propertyName}</strong>.
                </p>
              </div>

              <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-4 text-left text-xs space-y-2">
                <p className="font-semibold text-slate-300">Your Resident Benefits:</p>
                <ul className="space-y-1 text-slate-400 list-disc pl-4">
                  <li>Review active lease terms and security deposit ledger.</li>
                  <li>Receive automated invoices and pay rent online via M-Pesa.</li>
                  <li>Submit and track maintenance/repair work orders.</li>
                </ul>
              </div>

              <Button
                onClick={() => navigate(isDemo ? "/demo/tenant" : "/tenant/unit", { replace: true })}
                className="w-full h-11 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl transition-all duration-200"
              >
                Enter Resident Portal
              </Button>
            </div>
          )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}
