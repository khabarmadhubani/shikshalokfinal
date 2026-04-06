import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Award, Trash2, Plus, Search, CheckCircle, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Certificate {
  id: string;
  studentId: number;
  studentName: string;
  studentEmail: string;
  courseId: number;
  courseTitle: string;
  issuedBy: string;
  templateStyle: string;
  status: string;
  createdAt: string;
}

interface Enrollment {
  id: number;
  studentName: string;
  studentEmail: string;
  userId: number | null;
  courseId: number;
  courseTitle: string;
  paidAmount: number;
  status: string;
  createdAt: string;
}

interface EducatorEnrollmentsResponse {
  enrollments: Enrollment[];
  total: number;
  totalRevenue: number;
}

const BASE = window.location.origin;

export default function Certificates() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [selectedEnrollment, setSelectedEnrollment] = useState<Enrollment | null>(null);
  const [template, setTemplate] = useState("classic");

  const eduId = user?.educatorId ?? user?.id;

  // Fetch certificates
  const { data: certsData, isLoading } = useQuery({
    queryKey: ["/api/certificates"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/certificates`);
      return res.json() as Promise<{ certificates: Certificate[]; total: number }>;
    },
  });

  // Fetch educator-specific enrollments
  const { data: enrollData } = useQuery({
    queryKey: ["educator-enrollments", eduId],
    queryFn: () =>
      apiFetch<EducatorEnrollmentsResponse>(
        `/api/educator/enrollments?educatorId=${eduId}`
      ),
    enabled: !!eduId,
  });

  const issueMutation = useMutation({
    mutationFn: async (e: Enrollment) => {
      const res = await fetch(`${BASE}/api/certificates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: e.userId ?? e.id,
          studentName: e.studentName,
          studentEmail: e.studentEmail,
          courseId: e.courseId,
          courseTitle: e.courseTitle,
          issuedBy: user?.name || "Educator",
          templateStyle: template,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to issue certificate");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/certificates"] });
      setIssueOpen(false);
      setSelectedEnrollment(null);
      toast({ title: "Certificate issued!" });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`${BASE}/api/certificates/${id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/certificates"] });
      toast({ title: "Certificate revoked." });
    },
  });

  const certificates = certsData?.certificates ?? [];
  const enrollments = enrollData?.enrollments ?? [];

  // Only show enrollments where a certificate hasn't been issued yet
  const issuedSet = new Set(
    certificates.map((c) => `${c.studentId}-${c.courseId}`)
  );
  const eligibleEnrollments = enrollments.filter(
    (e) => !issuedSet.has(`${e.userId ?? e.id}-${e.courseId}`)
  );

  const filtered = certificates.filter(
    (c) =>
      c.studentName.toLowerCase().includes(search.toLowerCase()) ||
      c.courseTitle.toLowerCase().includes(search.toLowerCase()) ||
      c.studentEmail.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">Certificates</h1>
          <p className="text-muted-foreground text-sm">
            Issue completion certificates to your enrolled students
          </p>
        </div>
        <Button onClick={() => setIssueOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Issue Certificate
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Certificates Issued",
            value: certificates.length,
            icon: Award,
            color: "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30",
          },
          {
            label: "Total Enrolled",
            value: enrollments.length,
            icon: BookOpen,
            color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30",
          },
          {
            label: "Awaiting Certificate",
            value: eligibleEnrollments.length,
            icon: CheckCircle,
            color: "text-green-600 bg-green-100 dark:bg-green-900/30",
          },
        ].map((s) => (
          <Card key={s.label} className="p-4 flex items-center gap-4">
            <div
              className={`h-10 w-10 rounded-lg flex items-center justify-center ${s.color}`}
            >
              <s.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search student or course..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Certificate list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center border rounded-xl border-dashed">
          <Award className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
          <p className="font-medium text-muted-foreground">
            No certificates issued yet.
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {enrollments.length === 0
              ? "No enrolled students found for your courses."
              : "Click 'Issue Certificate' to get started."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((cert) => (
            <Card key={cert.id} className="p-4 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                <Award className="h-5 w-5 text-yellow-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{cert.studentName}</p>
                <p className="text-sm text-muted-foreground truncate">
                  {cert.studentEmail}
                </p>
                <p className="text-sm text-muted-foreground">
                  Course:{" "}
                  <span className="font-medium text-foreground">
                    {cert.courseTitle}
                  </span>
                </p>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <Badge
                  variant="secondary"
                  className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                >
                  <CheckCircle className="h-3 w-3 mr-1" /> Issued
                </Badge>
                <p className="text-xs text-muted-foreground">
                  {new Date(cert.createdAt).toLocaleDateString()}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:bg-destructive/10 shrink-0"
                onClick={() => revokeMutation.mutate(cert.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </Card>
          ))}
        </div>
      )}

      {/* Issue Certificate Dialog */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Issue Certificate</DialogTitle>
            <DialogDescription>
              Select an enrolled student to issue a completion certificate.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Select Student &amp; Course
              </label>
              <Select
                value={
                  selectedEnrollment ? String(selectedEnrollment.id) : ""
                }
                onValueChange={(v) =>
                  setSelectedEnrollment(
                    enrollments.find((e) => String(e.id) === v) ?? null
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose enrollment" />
                </SelectTrigger>
                <SelectContent>
                  {eligibleEnrollments.length === 0 ? (
                    <SelectItem value="none" disabled>
                      {enrollments.length === 0
                        ? "No enrolled students for your courses"
                        : "All enrolled students already have certificates"}
                    </SelectItem>
                  ) : (
                    eligibleEnrollments.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>
                        {e.studentName || e.studentEmail} —{" "}
                        {e.courseTitle}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Certificate Template
              </label>
              <Select value={template} onValueChange={setTemplate}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="classic">Classic (Gold border)</SelectItem>
                  <SelectItem value="modern">Modern (Blue gradient)</SelectItem>
                  <SelectItem value="elegant">Elegant (Dark theme)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {selectedEnrollment && (
              <div className="bg-muted/40 rounded-lg p-4 text-sm space-y-1">
                <p>
                  <span className="text-muted-foreground">Student:</span>{" "}
                  <strong>{selectedEnrollment.studentName}</strong>
                </p>
                <p>
                  <span className="text-muted-foreground">Email:</span>{" "}
                  {selectedEnrollment.studentEmail}
                </p>
                <p>
                  <span className="text-muted-foreground">Course:</span>{" "}
                  {selectedEnrollment.courseTitle}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIssueOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() =>
                selectedEnrollment && issueMutation.mutate(selectedEnrollment)
              }
              disabled={!selectedEnrollment || issueMutation.isPending}
            >
              {issueMutation.isPending ? "Issuing..." : "Issue Certificate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
