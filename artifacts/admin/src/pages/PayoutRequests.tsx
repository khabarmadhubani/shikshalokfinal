import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell, Loader2, CheckCircle, XCircle, Clock,
  Building2, CreditCard, User, Phone, FileText,
  Search, Filter, RefreshCw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

async function apiFetch<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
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

const STATUS_CONFIG = {
  pending: { label: "Pending", icon: Clock, cls: "bg-yellow-500/10 text-yellow-600 border-yellow-200" },
  approved: { label: "Approved", icon: CheckCircle, cls: "bg-emerald-500/10 text-emerald-600 border-emerald-200" },
  rejected: { label: "Rejected", icon: XCircle, cls: "bg-red-500/10 text-red-600 border-red-200" },
} as const;

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.cls}`}>
      <cfg.icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function KYCRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className="text-muted-foreground w-24 flex-shrink-0">{label}</span>
      <span className={`text-foreground font-medium ${mono ? "font-mono" : ""}`}>{value}</span>
    </div>
  );
}

export default function PayoutRequests() {
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading, refetch, isFetching } = useQuery<PayoutRequestsResponse>({
    queryKey: ["admin-payout-requests"],
    queryFn: () => apiFetch<PayoutRequestsResponse>("/api/admin/payout-requests"),
    refetchInterval: 20000,
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, status, adminNote }: { id: string; status: "approved" | "rejected"; adminNote: string }) =>
      apiFetch(`/api/admin/payout-requests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote }),
      }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["admin-payout-requests"] });
      qc.invalidateQueries({ queryKey: ["payout-earnings"] });
      qc.invalidateQueries({ queryKey: ["payout-history"] });
      toast({
        title: vars.status === "approved" ? "Request approved" : "Request rejected",
        description: `Payout request #${vars.id} has been ${vars.status}.`,
      });
      setRejectingId(null);
      setRejectNote("");
    },
    onError: () => toast({ title: "Error", description: "Failed to update request", variant: "destructive" }),
  });

  const all = data?.requests ?? [];

  const filtered = all.filter(r => {
    const matchesFilter = filter === "all" || r.status === filter;
    const matchesSearch = !search || r.educatorName.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const pendingCount = all.filter(r => r.status === "pending").length;
  const approvedCount = all.filter(r => r.status === "approved").length;
  const rejectedCount = all.filter(r => r.status === "rejected").length;

  const fmt = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Educator Payout Requests</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Review and approve withdrawal requests submitted by educators
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-3 py-2 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary chips */}
      <div className="flex flex-wrap gap-3">
        {([
          { key: "all", label: "All", count: all.length, cls: "bg-muted/30 text-foreground border-card-border" },
          { key: "pending", label: "Pending", count: pendingCount, cls: "bg-yellow-500/10 text-yellow-700 border-yellow-200" },
          { key: "approved", label: "Approved", count: approvedCount, cls: "bg-emerald-500/10 text-emerald-700 border-emerald-200" },
          { key: "rejected", label: "Rejected", count: rejectedCount, cls: "bg-red-500/10 text-red-700 border-red-200" },
        ] as const).map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all ${filter === f.key ? `${f.cls} ring-2 ring-offset-1 ring-primary/30` : "bg-card border-card-border text-muted-foreground hover:text-foreground"}`}
          >
            {f.label}
            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${filter === f.key ? f.cls : "bg-muted/20 text-muted-foreground"}`}>
              {f.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by educator name..."
          className="w-full pl-9 pr-4 py-2.5 bg-background border border-input rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-muted/20 flex items-center justify-center mx-auto">
            <Bell className="w-7 h-7 text-muted-foreground/40" />
          </div>
          <p className="text-muted-foreground font-medium">
            {all.length === 0 ? "No payout requests yet" : "No requests match your filter"}
          </p>
          <p className="text-sm text-muted-foreground">
            {all.length === 0 ? "Educator withdrawal requests will appear here once submitted." : "Try changing the filter or search term."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(r => {
            const isExpanded = expandedId === r.id;
            const isRejecting = rejectingId === r.id;

            return (
              <div key={r.id} className={`bg-card border rounded-xl overflow-hidden transition-all ${r.status === "pending" ? "border-yellow-300/40" : "border-card-border"}`}>
                {/* Main row */}
                <div
                  className="p-4 cursor-pointer hover:bg-muted/5 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : r.id)}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">

                    {/* Educator info */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-primary font-bold text-sm">{r.educatorName.charAt(0).toUpperCase()}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-foreground">{r.educatorName}</span>
                          <StatusBadge status={r.status} />
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Submitted {fmtDate(r.requestedAt)}
                          {r.note && <span className="ml-1">· "{r.note}"</span>}
                        </p>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-foreground">{fmt(r.amount)}</p>
                        <p className="text-xs text-muted-foreground capitalize">{r.preferredMethod || "Bank transfer"}</p>
                      </div>
                      {r.status === "pending" && (
                        <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => resolveMutation.mutate({ id: r.id, status: "approved", adminNote: "" })}
                            disabled={resolveMutation.isPending}
                            className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center gap-1.5"
                          >
                            {resolveMutation.isPending && resolveMutation.variables?.id === r.id && resolveMutation.variables.status === "approved"
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                            Approve
                          </button>
                          <button
                            onClick={() => { setRejectingId(isRejecting ? null : r.id); setRejectNote(""); setExpandedId(r.id); }}
                            className="px-3 py-2 border border-red-300 text-red-500 rounded-lg text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors flex items-center gap-1.5"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      )}
                      {r.status === "approved" && r.resolvedAt && (
                        <p className="text-xs text-emerald-600 text-right">Approved<br />{fmtDate(r.resolvedAt)}</p>
                      )}
                      {r.status === "rejected" && r.resolvedAt && (
                        <p className="text-xs text-red-500 text-right">Rejected<br />{fmtDate(r.resolvedAt)}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded KYC details */}
                {isExpanded && (
                  <div className="border-t border-card-border bg-muted/5 p-5 space-y-4">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">KYC & Bank Details</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-2">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-3">
                          <User className="w-3.5 h-3.5 text-primary" />
                          <span className="text-xs font-semibold text-foreground uppercase tracking-wide">Personal</span>
                        </div>
                        <KYCRow label="Full Name" value={r.accountHolderName} />
                        <KYCRow label="Mobile" value={r.mobileNumber} />
                        <KYCRow label="PAN" value={r.panNumber} mono />
                        {r.idType && (
                          <div className="flex items-start gap-2 text-sm">
                            <span className="text-muted-foreground w-24 flex-shrink-0">ID Type</span>
                            <div className="flex items-center gap-2">
                              <span className="text-foreground font-medium">{r.idType}</span>
                              {r.idDocumentUrl && (
                                <a
                                  href={`/api/storage${r.idDocumentUrl}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary underline hover:text-primary/80"
                                >
                                  View Document
                                </a>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-3">
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                          <span className="text-xs font-semibold text-foreground uppercase tracking-wide">Bank</span>
                        </div>
                        <KYCRow label="Bank" value={r.bankName} />
                        <KYCRow label="Account" value={r.accountNumber} mono />
                        <KYCRow label="IFSC" value={r.ifscCode} mono />
                        {r.upiId && <KYCRow label="UPI" value={r.upiId} />}
                        <KYCRow label="Method" value={r.preferredMethod} />
                      </div>
                    </div>

                    {r.adminNote && (
                      <div className="bg-muted/10 border border-card-border rounded-lg p-3 text-sm">
                        <span className="font-medium text-foreground">Admin note: </span>
                        <span className="text-muted-foreground">{r.adminNote}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Reject panel */}
                {isRejecting && r.status === "pending" && (
                  <div className="border-t border-card-border bg-red-50/50 dark:bg-red-950/10 p-4 flex gap-3">
                    <input
                      type="text"
                      value={rejectNote}
                      onChange={e => setRejectNote(e.target.value)}
                      placeholder="Reason for rejection (optional, shown to educator)"
                      className="flex-1 px-3 py-2 bg-background border border-input rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-red-400"
                    />
                    <button
                      onClick={() => resolveMutation.mutate({ id: r.id, status: "rejected", adminNote: rejectNote })}
                      disabled={resolveMutation.isPending}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                    >
                      {resolveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                      Confirm Reject
                    </button>
                    <button
                      onClick={() => { setRejectingId(null); setRejectNote(""); }}
                      className="px-3 py-2 border border-card-border rounded-lg text-sm text-muted-foreground hover:text-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Auto-refresh note */}
      <p className="text-center text-xs text-muted-foreground pb-2">
        Data refreshes automatically every 20 seconds · {all.length} total request{all.length !== 1 ? "s" : ""}
      </p>
    </div>
  );
}
