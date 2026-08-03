import React, { useState, useEffect, useRef } from "react";
import { entities } from "@/api/supabaseClient";
import { Plus, Mail, Copy, Check, Users, RefreshCw, QrCode, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { useToast } from "@/components/ui/use-toast";
import html2canvas from "html2canvas";

const rolesList = ["agent", "landlord", "tenant", "caretaker"];

export default function Invitations() {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [form, setForm] = useState({ email: "", full_name: "", role: "tenant" });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const flyerRef = useRef(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isDemo = window.location.pathname.startsWith("/demo");
  const baseOrigin = "https://jonseragents.vercel.app";
  const signupUrl = isDemo 
    ? `${baseOrigin}/demo/tenant-signup` 
    : `${baseOrigin}/tenant-signup`;
    
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(signupUrl)}&color=ffffff&bgcolor=090d16`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(signupUrl);
    setCopiedLink(true);
    toast({ title: "Tenant signup link copied!" });
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadFlyer = async () => {
    if (!flyerRef.current) return;
    try {
      const canvas = await html2canvas(flyerRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#090d16",
      });
      const link = document.createElement("a");
      link.download = "apartabase-tenant-onboarding.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast({ title: "Flyer downloaded successfully!" });
    } catch (e) {
      console.error(e);
      toast({ title: "Failed to download flyer", variant: "destructive" });
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await entities.Invitation.list("-created_date");
      setInvitations(data);
    } catch (e) {
      console.error("Failed to load invitations:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!form.email || !form.full_name || !form.role) return;
    setSaving(true);
    try {
      const token = crypto.randomUUID();
      await entities.Invitation.create({
        email: form.email.trim().toLowerCase(),
        full_name: form.full_name.trim(),
        role: form.role,
        token: token,
        status: "pending",
      });

      toast({ title: "Invitation generated successfully!" });
      setShowForm(false);
      setForm({ email: "", full_name: "", role: "tenant" });
      setLoading(true);
      loadData();
    } catch (e) {
      toast({
        title: "Error creating invitation",
        description: e.message || "Email might already be invited.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const getInviteLink = (inv) => {
    return `${window.location.origin}/accept-invite?email=${encodeURIComponent(inv.email)}&token=${inv.token}`;
  };

  const handleCopy = (inv) => {
    const link = getInviteLink(inv);
    navigator.clipboard.writeText(link);
    setCopiedId(inv.id);
    toast({ title: "Invite link copied to clipboard!" });
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) return (<><PageHeader title="Invitations" /><LoadingSpinner /></>);

  return (
    <div>
      <PageHeader
        title="Invitations"
        subtitle="Manage and send private registration links"
      />
      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
        <div>
          <div className="flex justify-between">
            <Button size="sm" variant="outline" onClick={() => setShowQrModal(true)} className="h-8 text-xs">
              <QrCode className="w-4 h-4 mr-1" /> Tenant QR Onboarding
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowForm(true)} className="h-8 text-xs">
              <Plus className="w-4 h-4 mr-1" /> Invite User
            </Button>
          </div>
        </div>
        {invitations.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No invitations yet"
            description="Invite agents, landlords, caretakers, or tenants to register on ApartaBase."
            actionLabel="Send Invitation"
            onAction={() => setShowForm(true)}
          />
        ) : (
          <div className="space-y-3">
            {invitations.map((inv) => (
              <div key={inv.id} className="bg-card rounded-xl border border-border p-4 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm truncate">{inv.full_name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{inv.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground capitalize">
                        {inv.role}
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        inv.status === "accepted" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {inv.status}
                      </span>
                    </div>
                  </div>
                  {inv.status === "pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopy(inv)}
                      className="h-8 text-xs shrink-0 flex items-center gap-1.5"
                    >
                      {copiedId === inv.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy Link
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle>Send Invitation</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Full Name *</Label>
              <Input
                placeholder="e.g. Mary Wanjiku"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Email Address *</Label>
              <Input
                type="email"
                placeholder="e.g. mary@gmail.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Role *</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {rolesList.map((r) => (
                    <SelectItem key={r} value={r} className="capitalize">
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleInvite}
              disabled={saving || !form.email || !form.full_name}
              className="w-full h-12"
            >
              {saving ? "Creating Invite..." : "Create Invitation"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Tenant QR Onboarding / Downloadable Signage Flyer */}
      <Dialog open={showQrModal} onOpenChange={setShowQrModal}>
        <DialogContent className="max-w-sm mx-auto max-h-[95vh] overflow-y-auto bg-slate-950 border-slate-900 text-slate-100">
          <DialogHeader>
            <DialogTitle className="text-white">Tenant Onboarding Signage</DialogTitle>
            <DialogDescription className="text-slate-400 text-xs">
              Download this printable flyer or copy the self-signup link. Tenants scan the code, register their profile, and check in.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center justify-center py-4 border-b border-slate-900">
            {/* Printable flyer wrapper */}
            <div
              ref={flyerRef}
              className="w-full max-w-[300px] bg-[#090d16] border border-indigo-500/20 rounded-2xl p-5 text-center text-white flex flex-col items-center relative overflow-hidden shadow-2xl"
            >
              {/* Decorative glows inside flyer */}
              <div className="absolute -top-16 -left-16 w-36 h-36 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute -bottom-16 -right-16 w-36 h-36 bg-purple-500/10 rounded-full blur-2xl pointer-events-none" />

              {/* Logo / Brand Header */}
              <div className="flex items-center gap-1.5 mb-2 mt-2 relative z-10">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shadow-md">
                  <QrCode className="w-4 h-4 text-white" />
                </div>
                <span className="font-extrabold text-xs tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent font-outfit">
                  ApartaBase
                </span>
              </div>

              <h2 className="text-base font-bold text-white tracking-wide uppercase font-outfit relative z-10">Resident Portal</h2>
              <p className="text-[8px] text-indigo-400 font-semibold tracking-widest uppercase mb-3 relative z-10">Scan & Check In</p>

              {/* QR Box */}
              <div className="bg-slate-900/60 border border-slate-800/80 p-3 rounded-2xl mb-3 shadow-inner relative z-10">
                <img
                  src={qrUrl}
                  alt="Onboarding QR Code"
                  className="w-36 h-36 rounded-lg block"
                  crossOrigin="anonymous"
                />
              </div>

              {/* Instructions */}
              <div className="w-full space-y-2 text-left bg-slate-950/80 border border-slate-900 p-3 rounded-xl relative z-10">
                <div className="flex items-start gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-[8px] shrink-0 mt-0.5">1</div>
                  <div className="min-w-0">
                    <h4 className="text-[9px] font-bold text-slate-200">Scan QR Code</h4>
                    <p className="text-[8px] text-slate-400 leading-tight">Open your phone camera to scan the code.</p>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-[8px] shrink-0 mt-0.5">2</div>
                  <div className="min-w-0">
                    <h4 className="text-[9px] font-bold text-slate-200">Create Account</h4>
                    <p className="text-[8px] text-slate-400 leading-tight">Create your profile with name and phone.</p>
                  </div>
                </div>
                <div className="flex items-start gap-1.5">
                  <div className="w-3.5 h-3.5 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center font-bold text-[8px] shrink-0 mt-0.5">3</div>
                  <div className="min-w-0">
                    <h4 className="text-[9px] font-bold text-slate-200">Choose Your Unit</h4>
                    <p className="text-[8px] text-slate-400 leading-tight">Select this property & unit number to check in.</p>
                  </div>
                </div>
              </div>

              <p className="text-[7px] text-slate-500 mt-3 relative z-10 leading-normal max-w-full truncate">
                Onboarding: {signupUrl.replace(/^https?:\/\//, "")}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2 pt-2">
            <Button
              onClick={handleDownloadFlyer}
              className="w-full h-11 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold text-xs gap-1.5 rounded-xl shadow-lg transition-all duration-200"
            >
              <Download className="w-4 h-4" /> Download Onboarding Flyer (PNG)
            </Button>
            
            <Button
              variant="outline"
              onClick={handleCopyLink}
              className="w-full h-11 border-slate-800 text-slate-300 hover:bg-slate-900/60 font-semibold text-xs gap-1.5 rounded-xl"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" /> Copied Link
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" /> Copy Signup Link
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
