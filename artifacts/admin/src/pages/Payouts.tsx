import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Wallet, TrendingUp, Users, Percent, Send, CheckCircle,
  Loader2, AlertCircle, ChevronDown, ChevronUp, History, Settings2,
  Clock, XCircle, Building2, CreditCard, Bell,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

interface EducatorEarning {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  subject: string;
  commissionRate: number;
  hasCustomRate: boolean;
  totalRevenue: number;
  platformCut: number;
  educatorShare: number;
  totalPaid: number;
  outstanding: number;
  totalEnrollments: number;
  courseCount: number;
}

interface EarningsResponse {
  educators: EducatorEarning[];
  globalCommissionRate: number;
}

interface Payout {
  id: string;
  educatorId: number;
  educatorName: string;
  amount: number;
  note: string;
  status: string;
  createdAt: string;
}

interface PayoutHistoryResponse {
  payouts: Payout[];
}

interface PayoutRequest {
  id: string;
  educatorId: number;
  educatorName: string;
  amount: number;
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  preferredMethod: string;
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

interface PayoutRequestsResponse {
  requests: PayoutRequest[];
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-muted-foreground text-sm">{label}</span>
        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}

function SendPaymentModal({
  educator,
  onClose,
  onSuccess,
}: {
  educator: EducatorEarning;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [amount, setAmount] = useState(educator.outstanding > 0 ? String(educator.outstanding) : "");
  const [note, setNote] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch("/api/payouts/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ educatorId: Number(educator.id), amount: Number(amount), note }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payout-earnings"] });
      qc.invalidateQueries({ queryKey: ["payout-history"] });
      toast({ title: "Payment sent", description: `₹${Number(amount).toLocaleString()} sent to ${educator.name}` });
      onSuccess();
    },
    onError: () => toast({ title: "Error", description: "Failed to record payment", variant: "destructive" }),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-foreground mb-1">Send Payment</h2>
        <p className="text-sm text-muted-foreground mb-5">Record a payment to <span className="font-semibold text-foreground">{educator.name}</span></p>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="bg-muted/20 rounded-lg p-3">
              <p className="text-muted-foreground text-xs mb-1">Educator Share</p>
              <p className="font-bold text-foreground">₹{educator.educatorShare.toLocaleString()}</p>
            </div>
            <div className="bg-muted/20 rounded-lg p-3">
              <p className="text-muted-foreground text-xs mb-1">Already Paid</p>
              <p className="font-bold text-green-400">₹{educator.totalPaid.toLocaleString()}</p>
            </div>
            <div className="bg-orange-500/10 rounded-lg p-3">
              <p className="text-muted-foreground text-xs mb-1">Outstanding</p>
              <p className="font-bold text-orange-400">₹{educator.outstanding.toLocaleString()}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Amount (₹)</label>
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="Enter amount"
              min={1}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {educator.outstanding > 0 && (
              <button
                onClick={() => setAmount(String(educator.outstanding))}
                className="text-xs text-primary mt-1.5 hover:underline"
              >
                Fill full outstanding (₹{educator.outstanding.toLocaleString()})
              </button>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="e.g. April payout, Bank transfer"
              className="w-full px-3 py-2.5 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors">
            Cancel
          </button>
          <button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !amount || Number(amount) <= 0}
            className="flex-1 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send Payment
          </button>
        </div>
      </div>
    </div>
  );
}

function EducatorRow({ edu, globalRate, onSend }: { edu: EducatorEarning; globalRate: number; onSend: (e: EducatorEarning) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [localRate, setLocalRate] = useState<string>(
    edu.hasCustomRate ? String(edu.commissionRate) : ""
  );
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const qc = useQueryClient();

  const saveRate = async () => {
    setSaving(true);
    try {
      const rate = localRate === "" ? null : Number(localRate);
      await apiFetch(`/api/payouts/educator-commission/${edu.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commissionRate: rate }),
      });
      qc.invalidateQueries({ queryKey: ["payout-earnings"] });
      toast({ title: "Commission updated", description: `${edu.name}'s rate set to ${rate === null ? `global (${globalRate}%)` : `${rate}%`}` });
    } catch {
      toast({ title: "Error", description: "Failed to update commission", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const fmtMoney = (n: number) => n > 0 ? `₹${n.toLocaleString()}` : "₹0";

  return (
    <div className="border border-card-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-4 p-4 hover:bg-muted/10 transition-colors cursor-pointer" onClick={() => setExpanded(e => !e)}>
        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
          {edu.avatar ? (
            <img src={edu.avatar} alt={edu.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-primary font-bold text-sm">{edu.name.charAt(0).toUpperCase()}</span>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-foreground truncate">{edu.name}</p>
          <p className="text-xs text-muted-foreground">{edu.subject || edu.email}</p>
        </div>

        <div className="hidden lg:flex items-center gap-6 text-sm">
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Revenue</p>
            <p className="font-bold text-foreground">{fmtMoney(edu.totalRevenue)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Commission</p>
            <p className="font-bold text-orange-400">{edu.commissionRate}%</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Edu Share</p>
            <p className="font-bold text-green-400">{fmtMoney(edu.educatorShare)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Paid</p>
            <p className="font-bold text-blue-400">{fmtMoney(edu.totalPaid)}</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className={`font-bold ${edu.outstanding > 0 ? "text-red-400" : "text-muted-foreground"}`}>
              {fmtMoney(edu.outstanding)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={e => { e.stopPropagation(); onSend(edu); }}
            className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors flex items-center gap-1.5"
          >
            <Send className="w-3 h-3" /> Pay
          </button>
          {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-card-border bg-muted/5 p-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Total Revenue", value: fmtMoney(edu.totalRevenue), color: "text-foreground" },
              { label: `Platform (${edu.commissionRate}%)`, value: fmtMoney(edu.platformCut), color: "text-orange-400" },
              { label: "Educator Share", value: fmtMoney(edu.educatorShare), color: "text-green-400" },
              { label: "Already Paid", value: fmtMoney(edu.totalPaid), color: "text-blue-400" },
              { label: "Outstanding", value: fmtMoney(edu.outstanding), color: edu.outstanding > 0 ? "text-red-400" : "text-muted-foreground" },
            ].map(item => (
              <div key={item.label} className="bg-card rounded-lg p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                <p className={`font-bold text-sm ${item.color}`}>{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-foreground mb-1.5">
                Custom Commission Rate {edu.hasCustomRate ? <span className="text-primary">(overrides global)</span> : <span className="text-muted-foreground">(using global: {globalRate}%)</span>}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="number"
                    value={localRate}
                    onChange={e => setLocalRate(e.target.value)}
                    placeholder={`${globalRate} (global)`}
                    min={0}
                    max={100}
                    className="w-full px-3 py-2 bg-background border border-input rounded-lg text-sm text-foreground pr-8 focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <Percent className="absolute right-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
                </div>
                <button
                  onClick={saveRate}
                  disabled={saving}
                  className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                  Save
                </button>
                {edu.hasCustomRate && (
                  <button
                    onClick={() => { setLocalRate(""); saveRate(); }}
                    className="px-3 py-2 border border-card-border rounded-lg text-xs text-muted-foreground hover:text-foreground transition-colors"
                    title="Reset to global rate"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              <p>{edu.courseCount} course{edu.courseCount !== 1 ? "s" : ""}</p>
              <p>{edu.totalEnrollments} enrollment{edu.totalEnrollments !== 1 ? "s" : ""}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Payouts() {
  const [tab, setTab] = useState<"earnings" | "commission" | "history" | "requests">("earnings");
  const [globalRateInput, setGlobalRateInput] = useState<string>("");
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [sendTarget, setSendTarget] = useState<EducatorEarning | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery<EarningsResponse>({
    queryKey: ["payout-earnings"],
    queryFn: () => apiFetch<EarningsResponse>("/api/payouts/educator-earnings"),
  });

  const { data: historyData, isLoading: histLoading } = useQuery<PayoutHistoryResponse>({
    queryKey: ["payout-history"],
    queryFn: () => apiFetch<PayoutHistoryResponse>("/api/payouts/history"),
    enabled: tab === "history",
  });

  const { data: requestsData, isLoading: requestsLoading } = useQuery<PayoutRequestsResponse>({
    queryKey: ["admin-payout-requests"],
    queryFn: () => apiFetch<PayoutRequestsResponse>("/api/admin/payout-requests"),
    refetchInterval: tab === "requests" ? 15000 : false,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, status, adminNote }: { id: string; status: "approved" | "rejected"; adminNote: string }) =>
      apiFetch(`/api/admin/payout-requests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote }),
      }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["admin-payout-requests"] });
      qc.invalidateQueries({ queryKey: ["payout-earnings"] });
      qc.invalidateQueries({ queryKey: ["payout-history"] });
      toast({ title: vars.status === "approved" ? "Payout approved" : "Payout rejected", description: `Request #${vars.id} has been ${vars.status}.` });
      setResolvingId(null);
      setResolveNote("");
    },
    onError: () => toast({ title: "Error", description: "Failed to update request", variant: "destructive" }),
  });

  const pendingCount = (requestsData?.requests ?? []).filter(r => r.status === "pending").length;

  const globalRate = data?.globalCommissionRate ?? 20;

  const totalRevenue = (data?.educators ?? []).reduce((s, e) => s + e.totalRevenue, 0);
  const totalPlatformCut = (data?.educators ?? []).reduce((s, e) => s + e.platformCut, 0);
  const totalOutstanding = (data?.educators ?? []).reduce((s, e) => s + e.outstanding, 0);
  const totalPaid = (data?.educators ?? []).reduce((s, e) => s + e.totalPaid, 0);

  const saveGlobalRate = async () => {
    const rate = Number(globalRateInput);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      toast({ title: "Invalid rate", description: "Commission must be between 0 and 100", variant: "destructive" });
      return;
    }
    setSavingGlobal(true);
    try {
      await apiFetch("/api/payouts/global-commission", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rate }),
      });
      qc.invalidateQueries({ queryKey: ["payout-earnings"] });
      toast({ title: "Global rate saved", description: `Platform commission set to ${rate}%` });
      setGlobalRateInput("");
    } catch {
      toast({ title: "Error", description: "Failed to save global rate", variant: "destructive" });
    } finally {
      setSavingGlobal(false);
    }
  };

  const fmtMoney = (n: number) => {
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
    return `₹${n.toLocaleString()}`;
  };

  return (
    <div className="p-6 space-y-6">
      {sendTarget && (
        <SendPaymentModal
          educator={sendTarget}
          onClose={() => setSendTarget(null)}
          onSuccess={() => setSendTarget(null)}
        />
      )}

      <div>
        <h1 className="text-xl font-bold text-foreground">Educator Payouts</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage commission rates and send payments to educators</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Revenue" value={fmtMoney(totalRevenue)} icon={TrendingUp} color="bg-green-500/10 text-green-400" />
        <StatCard label="Platform Commission" value={fmtMoney(totalPlatformCut)} icon={Percent} color="bg-orange-500/10 text-orange-400" />
        <StatCard label="Total Paid Out" value={fmtMoney(totalPaid)} icon={CheckCircle} color="bg-blue-500/10 text-blue-400" />
        <StatCard label="Outstanding" value={fmtMoney(totalOutstanding)} icon={Wallet} color={totalOutstanding > 0 ? "bg-red-500/10 text-red-400" : "bg-muted/20 text-muted-foreground"} />
      </div>

      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="flex border-b border-card-border">
          {([
            { key: "earnings", label: "Educator Earnings", icon: Users },
            { key: "requests", label: "Payout Requests", icon: Bell, badge: pendingCount },
            { key: "commission", label: "Commission Settings", icon: Settings2 },
            { key: "history", label: "Payment History", icon: History },
          ] as const).map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${tab === t.key ? "text-foreground border-b-2 border-primary -mb-px" : "text-muted-foreground hover:text-foreground"}`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
              {"badge" in t && t.badge > 0 && (
                <span className="ml-0.5 bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full leading-none">{t.badge}</span>
              )}
            </button>
          ))}
        </div>

        {tab === "earnings" && (
          <div className="p-5 space-y-3">
            {isLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (data?.educators ?? []).length === 0 ? (
              <div className="py-16 text-center">
                <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/20" />
                <p className="text-muted-foreground">No educators found</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-muted-foreground pb-1">Click an educator to expand details and manage their commission. Use the <strong className="text-foreground">Pay</strong> button to record a payment.</p>
                {(data?.educators ?? []).map(edu => (
                  <EducatorRow key={edu.id} edu={edu} globalRate={globalRate} onSend={setSendTarget} />
                ))}
              </>
            )}
          </div>
        )}

        {tab === "requests" && (
          <div className="p-5 space-y-4">
            {requestsLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : (requestsData?.requests ?? []).length === 0 ? (
              <div className="py-16 text-center">
                <Bell className="w-12 h-12 mx-auto mb-3 text-muted-foreground/20" />
                <p className="text-muted-foreground">No payout requests yet</p>
                <p className="text-sm text-muted-foreground mt-1">Educator withdrawal requests will appear here.</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">Approve to automatically record the payment and credit the educator's payout history.</p>
                {(requestsData?.requests ?? []).map(r => (
                  <div key={r.id} className="border border-card-border rounded-xl overflow-hidden">
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">{r.educatorName}</span>
                          {r.status === "pending" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-600"><Clock className="w-3 h-3" /> Pending</span>
                          )}
                          {r.status === "approved" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-600"><CheckCircle className="w-3 h-3" /> Approved</span>
                          )}
                          {r.status === "rejected" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-600"><XCircle className="w-3 h-3" /> Rejected</span>
                          )}
                        </div>
                        <p className="text-2xl font-bold text-foreground mt-1">₹{r.amount.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Requested {new Date(r.requestedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                          {r.note && <span> · "{r.note}"</span>}
                        </p>
                      </div>

                      <div className="flex-shrink-0">
                        <div className="bg-muted/10 rounded-lg px-3 py-2 text-xs space-y-1">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                            <p className="font-medium text-foreground">{r.accountHolderName}</p>
                          </div>
                          <p className="text-muted-foreground pl-5">A/C: ••••{r.accountNumber.slice(-4)} &nbsp;·&nbsp; IFSC: {r.ifscCode}</p>
                          {r.panNumber && <p className="text-muted-foreground pl-5">PAN: <span className="font-mono text-foreground">{r.panNumber}</span></p>}
                          {r.mobileNumber && <p className="text-muted-foreground pl-5">Mobile: {r.mobileNumber}</p>}
                          {r.idType && <p className="text-muted-foreground pl-5">ID: <span className="text-foreground">{r.idType}</span>{r.idDocumentUrl && <a href={`/api/storage${r.idDocumentUrl}`} target="_blank" rel="noopener noreferrer" className="ml-2 text-primary underline text-xs">View</a>}</p>}
                        </div>
                      </div>

                      {r.status === "pending" && (
                        <div className="flex gap-2 flex-shrink-0">
                          <button
                            onClick={() => resolveMutation.mutate({ id: r.id, status: "approved", adminNote: resolvingId === r.id ? resolveNote : "" })}
                            disabled={resolveMutation.isPending}
                            className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center gap-1.5"
                          >
                            {resolveMutation.isPending && resolveMutation.variables?.id === r.id && resolveMutation.variables.status === "approved"
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                            Approve
                          </button>
                          <button
                            onClick={() => setResolvingId(resolvingId === r.id ? null : r.id)}
                            className="px-3 py-2 border border-red-300 text-red-500 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors flex items-center gap-1.5"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      )}
                    </div>

                    {resolvingId === r.id && r.status === "pending" && (
                      <div className="border-t border-card-border bg-muted/5 p-4 flex gap-3">
                        <input
                          type="text"
                          value={resolveNote}
                          onChange={e => setResolveNote(e.target.value)}
                          placeholder="Reason for rejection (optional)"
                          className="flex-1 px-3 py-2 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                        <button
                          onClick={() => resolveMutation.mutate({ id: r.id, status: "rejected", adminNote: resolveNote })}
                          disabled={resolveMutation.isPending}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                          {resolveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                          Confirm Reject
                        </button>
                        <button onClick={() => { setResolvingId(null); setResolveNote(""); }} className="px-3 py-2 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground">
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {tab === "commission" && (
          <div className="p-6 space-y-6">
            <div className="bg-muted/10 border border-card-border rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Percent className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Global Commission Rate</h3>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Applied to all educators unless they have a custom override. Currently set to <span className="text-primary font-bold">{globalRate}%</span>.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-40">
                  <input
                    type="number"
                    value={globalRateInput}
                    onChange={e => setGlobalRateInput(e.target.value)}
                    placeholder={String(globalRate)}
                    min={0}
                    max={100}
                    className="w-full px-4 py-3 bg-background border border-input rounded-xl text-lg font-bold text-foreground pr-10 text-center focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <Percent className="absolute right-3 top-3.5 w-4 h-4 text-muted-foreground" />
                </div>
                <div className="flex gap-2">
                  {[0, 10, 15, 20, 25, 30].map(r => (
                    <button
                      key={r}
                      onClick={() => setGlobalRateInput(String(r))}
                      className={`px-3 py-2 rounded-lg text-sm border transition-colors ${globalRateInput === String(r) ? "bg-primary text-white border-primary" : "border-card-border text-muted-foreground hover:text-foreground hover:border-primary/50"}`}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
                <button
                  onClick={saveGlobalRate}
                  disabled={savingGlobal || !globalRateInput}
                  className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2 ml-2"
                >
                  {savingGlobal ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  Save Rate
                </button>
              </div>

              <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/20 rounded-lg p-3">
                <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                <span>Platform keeps this % from every paid enrollment. The remainder goes to the educator. Setting 0% gives educators 100% of revenue. Per-educator overrides take priority over this global rate.</span>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-foreground mb-1">Per-Educator Overrides</h3>
              <p className="text-sm text-muted-foreground mb-4">Expand any educator in the <strong className="text-foreground">Educator Earnings</strong> tab to set a custom commission rate for them.</p>
              {isLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
              ) : (
                <div className="space-y-2">
                  {(data?.educators ?? []).filter(e => e.hasCustomRate).map(edu => (
                    <div key={edu.id} className="flex items-center justify-between px-4 py-3 bg-muted/10 border border-card-border rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xs overflow-hidden">
                          {edu.avatar ? <img src={edu.avatar} alt="" className="w-full h-full object-cover" /> : edu.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{edu.name}</p>
                          <p className="text-xs text-muted-foreground">{edu.email}</p>
                        </div>
                      </div>
                      <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-bold">{edu.commissionRate}%</span>
                    </div>
                  ))}
                  {(data?.educators ?? []).filter(e => e.hasCustomRate).length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-8">No custom rates set yet. All educators use the global rate ({globalRate}%).</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "history" && (
          <div className="p-5">
            {histLoading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (historyData?.payouts ?? []).length === 0 ? (
              <div className="py-16 text-center">
                <History className="w-12 h-12 mx-auto mb-3 text-muted-foreground/20" />
                <p className="text-muted-foreground">No payments sent yet</p>
                <p className="text-xs text-muted-foreground mt-1">Payments will appear here once you send them to educators</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-card-border">
                      {["ID", "Educator", "Amount", "Note", "Status", "Date"].map(h => (
                        <th key={h} className="text-left px-4 py-3 text-muted-foreground font-medium text-xs">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(historyData?.payouts ?? []).map(p => (
                      <tr key={p.id} className="border-b border-card-border/50 hover:bg-muted/10">
                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs">#{p.id}</td>
                        <td className="px-4 py-3 font-medium text-foreground">{p.educatorName}</td>
                        <td className="px-4 py-3 font-bold text-green-400">₹{p.amount.toLocaleString()}</td>
                        <td className="px-4 py-3 text-muted-foreground">{p.note || "—"}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 bg-green-500/10 text-green-400 rounded-full text-xs font-medium capitalize">{p.status}</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
