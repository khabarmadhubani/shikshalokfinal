import { useState, useEffect, useRef } from "react";
import { useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, EyeOff, Wallet, Building2, Clock, CheckCircle, XCircle,
  AlertCircle, Send, Upload, FileText, ChevronDown, ArrowLeft, Lock,
} from "lucide-react";

interface WalletSummary {
  educatorName: string;
  walletBalance: number;
  totalPaid: number;
  commissionRate: number;
  lastRequest: { id: string; amount: number; status: string; requestedAt: string } | null;
}

interface PayoutRequest {
  id: string;
  amount: number;
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  panNumber: string;
  mobileNumber: string;
  idType: string;
  idDocumentUrl: string;
  note: string;
  status: string;
  adminNote: string;
  requestedAt: string;
  resolvedAt: string | null;
}

const ID_TYPES = ["Aadhar Card", "PAN Card", "Driving Licence", "Passport"];

function StatusBadge({ status }: { status: string }) {
  if (status === "pending") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-600">
      <Clock className="w-3 h-3" /> Pending
    </span>
  );
  if (status === "approved") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-600">
      <CheckCircle className="w-3 h-3" /> Approved
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-600">
      <XCircle className="w-3 h-3" /> Rejected
    </span>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className="px-3 py-2.5 bg-muted/20 border border-input/50 rounded-lg text-sm text-foreground font-medium select-all">
        {value || "—"}
      </p>
    </div>
  );
}

const emptyForm = {
  accountHolderName: "",
  accountNumber: "",
  confirmAccountNumber: "",
  ifscCode: "",
  panNumber: "",
  mobileNumber: "",
  idType: "",
  note: "",
};

export default function Earnings() {
  const { user } = useAuth();
  const { features } = useFeatures();
  const { toast } = useToast();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const eduId = user?.educatorId ?? user?.id;
  const search = useSearch();
  const showFormParam = new URLSearchParams(search).get("tab") === "request-payout";

  const [view, setView] = useState<"list" | "form" | "pending-view">(showFormParam ? "form" : "list");
  const [form, setForm] = useState({ ...emptyForm });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [idFile, setIdFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (showFormParam) setView("form");
    else setView("list");
  }, [showFormParam]);

  const { data: wallet } = useQuery({
    queryKey: ["wallet-summary", eduId],
    queryFn: () => apiFetch<WalletSummary>(`/api/wallet/summary?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
    refetchInterval: 30000,
  });

  const { data: requestsData, isLoading: requestsLoading } = useQuery({
    queryKey: ["payout-requests", eduId],
    queryFn: () => apiFetch<{ requests: PayoutRequest[] }>(`/api/wallet/payout-requests?educatorId=${eduId}`),
    enabled: !!user && !!eduId,
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (wallet?.educatorName && !form.accountHolderName) {
      setForm(f => ({ ...f, accountHolderName: wallet.educatorName }));
    }
  }, [wallet?.educatorName]);

  const requests = requestsData?.requests ?? [];
  const lastRequest = requests[0] ?? null;
  const hasPending = lastRequest?.status === "pending";
  const hasApproved = lastRequest?.status === "approved";
  const isLocked = hasPending || hasApproved;

  const requestPayoutMutation = useMutation({
    mutationFn: async () => {
      let idDocumentUrl = "";
      if (idFile) {
        setIsUploading(true);
        try {
          const urlRes = await fetch("/api/storage/uploads/request-url", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: idFile.name, size: idFile.size, contentType: idFile.type }),
          });
          if (!urlRes.ok) throw new Error("Failed to get upload URL");
          const { uploadURL, objectPath } = await urlRes.json() as { uploadURL: string; objectPath: string };
          const putRes = await fetch(uploadURL, {
            method: "PUT",
            headers: { "Content-Type": idFile.type },
            body: idFile,
          });
          if (!putRes.ok) throw new Error("Failed to upload document");
          idDocumentUrl = objectPath;
        } finally {
          setIsUploading(false);
        }
      }
      return apiFetch("/api/wallet/request-payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          educatorId: eduId,
          accountHolderName: form.accountHolderName,
          accountNumber: form.accountNumber,
          ifscCode: form.ifscCode,
          panNumber: form.panNumber,
          mobileNumber: form.mobileNumber,
          idType: form.idType,
          idDocumentUrl,
          note: form.note,
        }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["wallet-summary", eduId] });
      qc.invalidateQueries({ queryKey: ["payout-requests", eduId] });
      toast({ title: "Payout requested", description: "Your request has been submitted for review." });
      setForm({ ...emptyForm });
      setTouched({});
      setIdFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setView("list");
    },
    onError: (err: Error) => toast({ title: "Error", description: err.message || "Failed to submit request", variant: "destructive" }),
  });

  const accountNumbersMatch = form.accountNumber === form.confirmAccountNumber;
  const panValid = /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.panNumber.toUpperCase());
  const mobileValid = /^[6-9]\d{9}$/.test(form.mobileNumber);

  const inp = (name: keyof typeof form, transform?: (v: string) => string) => ({
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(f => ({ ...f, [name]: transform ? transform(e.target.value) : e.target.value })),
    onBlur: () => setTouched(t => ({ ...t, [name]: true })),
  });

  if (!features.canViewEarnings) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <EyeOff className="w-7 h-7 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Payouts Disabled</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Access to payout requests has been disabled by the admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-5">

      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {(view === "form" || view === "pending-view") && (
            <button
              onClick={() => setView("list")}
              className="p-1.5 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-bold text-foreground">
              {view === "form" ? "New Payout Request"
                : view === "pending-view" ? "Submitted Request"
                : "Payout Requests"}
            </h1>
            {view === "list" && wallet && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Wallet balance: <span className="font-semibold text-foreground">₹{wallet.walletBalance.toLocaleString()}</span>
              </p>
            )}
          </div>
        </div>
        {view === "list" && (
          isLocked ? (
            <button
              onClick={() => setView("pending-view")}
              className={`px-4 py-2 border text-sm font-semibold rounded-lg flex items-center gap-2 cursor-pointer transition-colors ${
                hasApproved
                  ? "bg-emerald-500/10 border-emerald-300/40 text-emerald-700 hover:bg-emerald-500/20"
                  : "bg-muted border-card-border text-muted-foreground hover:bg-accent/30"
              }`}
              title={hasApproved ? "Request approved — no further requests allowed" : "A request is already under review"}
            >
              <Lock className="w-4 h-4" />
              {hasApproved ? "Request Approved" : "Request Pending"}
            </button>
          ) : (
            <button
              onClick={() => setView("form")}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> New Request
            </button>
          )
        )}
      </div>

      {/* ── Status banner on list ── */}
      {view === "list" && isLocked && (
        hasApproved ? (
          <div className="flex items-start gap-3 p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-xl text-sm">
            <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-foreground">Request approved</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Your payout request has been approved by the admin. You cannot submit another request.
                {" "}<button onClick={() => setView("pending-view")} className="text-primary underline">View details</button>
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-xl text-sm">
            <Clock className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium text-foreground">Request under review</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                You can submit a new request only after the admin reviews your pending one.
                {" "}<button onClick={() => setView("pending-view")} className="text-primary underline">View submitted details</button>
              </p>
            </div>
          </div>
        )
      )}

      {/* ── List View ── */}
      {view === "list" && (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          {requestsLoading ? (
            <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : requests.length === 0 ? (
            <div className="py-16 text-center">
              <Wallet className="w-12 h-12 mx-auto mb-3 text-muted-foreground/20" />
              <p className="font-semibold text-muted-foreground">No payout requests yet</p>
              <p className="text-sm text-muted-foreground mt-1">Click "New Request" above to submit your first withdrawal.</p>
            </div>
          ) : (
            <div className="divide-y divide-card-border">
              {requests.map(r => (
                <div key={r.id} className="flex items-center justify-between px-5 py-4 hover:bg-accent/10 transition-colors gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base font-bold text-foreground">₹{r.amount.toLocaleString()}</span>
                      <StatusBadge status={r.status} />
                      <span className="text-xs text-muted-foreground bg-muted/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Building2 className="w-3 h-3" /> Bank Transfer
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(r.requestedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                      {r.note && <span> · &quot;{r.note}&quot;</span>}
                    </p>
                    {r.adminNote && (
                      <p className="text-xs text-muted-foreground mt-0.5 italic">Admin: &quot;{r.adminNote}&quot;</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Pending Read-Only View ── */}
      {view === "pending-view" && lastRequest && (
        <div className="bg-card border border-card-border rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-card-border">
            <StatusBadge status={lastRequest.status} />
            <span className="text-xs text-muted-foreground">
              Submitted {new Date(lastRequest.requestedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
            </span>
            {lastRequest.adminNote && (
              <span className="text-xs text-muted-foreground italic ml-auto">Admin: &quot;{lastRequest.adminNote}&quot;</span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ReadOnlyField label="Account Holder Name" value={lastRequest.accountHolderName} />
            <ReadOnlyField label="Bank Account Number" value={`••••${lastRequest.accountNumber.slice(-4)}`} />
            <ReadOnlyField label="IFSC Code" value={lastRequest.ifscCode} />
            <ReadOnlyField label="PAN Number" value={lastRequest.panNumber} />
            <ReadOnlyField label="Mobile Number" value={lastRequest.mobileNumber} />
            <ReadOnlyField label="ID Type" value={lastRequest.idType} />
            {lastRequest.note && <ReadOnlyField label="Note" value={lastRequest.note} />}
          </div>
          {lastRequest.idDocumentUrl && (
            <a
              href={`/api/storage${lastRequest.idDocumentUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <FileText className="w-4 h-4" /> View Uploaded ID Document
            </a>
          )}
          <div className="pt-2 border-t border-card-border">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              You cannot submit a new request while this one is pending review.
            </p>
          </div>
        </div>
      )}

      {/* ── Form View ── */}
      {view === "form" && (
        <div className="bg-card border border-card-border rounded-xl p-6 space-y-4">
          <p className="text-sm text-muted-foreground">Fill in your bank and KYC details. All fields are required.</p>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Educator Full Name <span className="text-red-500">*</span></label>
            <input type="text" placeholder="Full name as on bank records" {...inp("accountHolderName")}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Bank Account Number <span className="text-red-500">*</span></label>
            <input type="text" placeholder="Enter account number" {...inp("accountNumber")}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Confirm Bank Account Number <span className="text-red-500">*</span></label>
            <input type="text" placeholder="Re-enter account number" {...inp("confirmAccountNumber")}
              className={`w-full px-3 py-2.5 bg-background border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary ${touched.confirmAccountNumber && form.confirmAccountNumber && !accountNumbersMatch ? "border-red-400 focus:ring-red-400" : "border-input"}`} />
            {touched.confirmAccountNumber && form.confirmAccountNumber && !accountNumbersMatch && (
              <p className="text-xs text-red-500 mt-1">Account numbers do not match</p>
            )}
            {form.confirmAccountNumber && accountNumbersMatch && form.accountNumber && (
              <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Account numbers match</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">IFSC Code <span className="text-red-500">*</span></label>
            <input type="text" placeholder="e.g. SBIN0001234" {...inp("ifscCode", v => v.toUpperCase())}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono" />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">PAN Number <span className="text-red-500">*</span></label>
            <input type="text" placeholder="e.g. ABCDE1234F" maxLength={10} {...inp("panNumber", v => v.toUpperCase())}
              className={`w-full px-3 py-2.5 bg-background border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono ${touched.panNumber && form.panNumber && !panValid ? "border-red-400 focus:ring-red-400" : "border-input"}`} />
            {touched.panNumber && form.panNumber && !panValid && (
              <p className="text-xs text-red-500 mt-1">Invalid PAN format (e.g. ABCDE1234F)</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Mobile Number <span className="text-red-500">*</span></label>
            <input type="tel" placeholder="10-digit mobile number" maxLength={10} {...inp("mobileNumber")}
              className={`w-full px-3 py-2.5 bg-background border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary ${touched.mobileNumber && form.mobileNumber && !mobileValid ? "border-red-400 focus:ring-red-400" : "border-input"}`} />
            {touched.mobileNumber && form.mobileNumber && !mobileValid && (
              <p className="text-xs text-red-500 mt-1">Enter a valid 10-digit Indian mobile number</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">ID Type <span className="text-red-500">*</span></label>
            <div className="relative">
              <select value={form.idType}
                onChange={e => { setForm(f => ({ ...f, idType: e.target.value })); setTouched(t => ({ ...t, idType: true })); }}
                className="w-full appearance-none px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary pr-8">
                <option value="">Select ID type</option>
                {ID_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Upload ID Document <span className="text-red-500">*</span>
              {form.idType && <span className="text-muted-foreground font-normal ml-1">— {form.idType}</span>}
            </label>
            <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden"
              onChange={e => setIdFile(e.target.files?.[0] ?? null)} />
            {idFile ? (
              <div className="flex items-center gap-3 p-3 bg-muted/10 border border-card-border rounded-lg">
                <FileText className="w-5 h-5 text-primary flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{idFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(idFile.size / 1024).toFixed(0)} KB</p>
                </div>
                <button onClick={() => { setIdFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                  className="text-xs text-red-500 hover:text-red-600 flex-shrink-0">Remove</button>
              </div>
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center gap-2 py-6 border-2 border-dashed border-card-border rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-colors group">
                <Upload className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">Click to upload document</span>
                <span className="text-xs text-muted-foreground/70">JPG, PNG or PDF · Max 10MB</span>
              </button>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Note (optional)</label>
            <input type="text" placeholder="e.g. April earnings payout" {...inp("note")}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>

          <div className="bg-muted/20 rounded-lg p-3 text-xs text-muted-foreground flex gap-2">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
            <span>Once submitted, you cannot send another request until this one is reviewed. Payouts are processed within 2–5 business days.</span>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setView("list")}
              className="px-4 py-3 border border-card-border text-sm font-semibold rounded-xl hover:bg-accent/20 transition-colors text-muted-foreground">
              Cancel
            </button>
            <button
              onClick={() => {
                if (!form.accountHolderName.trim()) { toast({ title: "Required", description: "Please enter your full name", variant: "destructive" }); return; }
                if (!form.accountNumber.trim()) { toast({ title: "Required", description: "Please enter your bank account number", variant: "destructive" }); return; }
                if (!accountNumbersMatch) { toast({ title: "Mismatch", description: "Account numbers do not match", variant: "destructive" }); return; }
                if (!form.ifscCode.trim()) { toast({ title: "Required", description: "Please enter the IFSC code", variant: "destructive" }); return; }
                if (!panValid) { toast({ title: "Invalid PAN", description: "Enter a valid PAN (e.g. ABCDE1234F)", variant: "destructive" }); return; }
                if (!mobileValid) { toast({ title: "Invalid Mobile", description: "Enter a valid 10-digit mobile number", variant: "destructive" }); return; }
                if (!form.idType) { toast({ title: "Required", description: "Please select an ID type", variant: "destructive" }); return; }
                if (!idFile) { toast({ title: "Required", description: "Please upload your ID document", variant: "destructive" }); return; }
                requestPayoutMutation.mutate();
              }}
              disabled={requestPayoutMutation.isPending || isUploading}
              className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {(requestPayoutMutation.isPending || isUploading) ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> {isUploading ? "Uploading document…" : "Submitting…"}</>
              ) : (
                <><Send className="w-4 h-4" /> Submit Request</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
