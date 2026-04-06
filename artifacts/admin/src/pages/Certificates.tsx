import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Award, Trash2, Plus, Search, CheckCircle, BookOpen, Download, Upload, Eye, X, ImageIcon, Sparkles, LayoutTemplate, MoveHorizontal, MoveVertical, Maximize2 } from "lucide-react";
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
  logoUrl?: string;
  status: string;
  createdAt: string;
}

interface Student {
  id: number;
  name: string;
  lastName?: string;
  email: string;
}

interface Course {
  id: number;
  title: string;
}

interface Enrollment {
  id: string;
  studentName: string;
  studentEmail: string;
  userId: number;
  courseId: number;
  courseTitle: string;
  status: string;
}

type Template = "classic" | "modern" | "elegant";

const BASE = window.location.origin;

// ─── Certificate Canvas Renderer ─────────────────────────────────────────────
function drawCertificate(
  canvas: HTMLCanvasElement,
  opts: {
    template: Template;
    studentName: string;
    courseTitle: string;
    issuedBy: string;
    issueDate: string;
    logoImg: HTMLImageElement | null;
    logoX: number;   // 0–100 percent across width
    logoY: number;   // 0–100 percent down height
    logoSize: number; // 50–200 multiplier
    bgImg: HTMLImageElement | null;
    bgOpacity: number; // 10–80 percent
  }
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);

  const { template, studentName, courseTitle, issuedBy, issueDate,
          logoImg, logoX, logoY, logoSize, bgImg, bgOpacity } = opts;

  // ── 1. Template base background ──────────────────────────────────────────
  if (template === "classic") {
    ctx.fillStyle = "#FFFDF4";
    ctx.fillRect(0, 0, W, H);
  } else if (template === "modern") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0F172A");
    bg.addColorStop(1, "#1E293B");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // ── 2. Custom background image (behind decorations) ──────────────────────
  if (bgImg) {
    ctx.save();
    ctx.globalAlpha = bgOpacity / 100;
    // Cover-fill: maintain aspect ratio, cover the canvas
    const scale = Math.max(W / bgImg.width, H / bgImg.height);
    const bw = bgImg.width * scale;
    const bh = bgImg.height * scale;
    const bx = (W - bw) / 2;
    const by = (H - bh) / 2;
    ctx.drawImage(bgImg, bx, by, bw, bh);
    ctx.restore();
  }

  // ── 3. Template decorations (borders, bands, patterns) ───────────────────
  if (template === "classic") {
    // Outer gold border
    ctx.strokeStyle = "#C9A84C";
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    // Inner gold border
    ctx.strokeStyle = "#E8C96E";
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, W - 68, H - 68);
    // Corner ornaments
    const corners = [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]] as [number, number][];
    corners.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "#C9A84C";
      ctx.fill();
    });
    // Subtle watermark pattern
    ctx.save();
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = "#C9A84C";
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 4; j++) {
        ctx.font = "20px serif";
        ctx.fillText("✦", 100 + i * 120, 80 + j * 120);
      }
    }
    ctx.restore();

  } else if (template === "modern") {
    // Top blue band
    const topGrad = ctx.createLinearGradient(0, 0, W, 0);
    topGrad.addColorStop(0, "#1E3A8A");
    topGrad.addColorStop(1, "#3B82F6");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 80);
    // Bottom band
    const botGrad = ctx.createLinearGradient(0, H - 60, W, H);
    botGrad.addColorStop(0, "#1E3A8A");
    botGrad.addColorStop(1, "#3B82F6");
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, H - 60, W, 60);
    // Side accents
    ctx.fillStyle = "#60A5FA";
    ctx.fillRect(0, 80, 6, H - 140);
    ctx.fillRect(W - 6, 80, 6, H - 140);
    // Diagonal decoration in top band
    ctx.save();
    ctx.globalAlpha = 0.15;
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(i * 80 - 20, 0, 30, 80);
    }
    ctx.restore();

  } else {
    // Gold border with glow
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.shadowColor = "#F59E0B";
    ctx.shadowBlur = 15;
    ctx.strokeStyle = "#FBBF24";
    ctx.lineWidth = 1;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.shadowBlur = 0;
    // Diagonal grid
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1;
    for (let i = -H; i < W + H; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ── 4. Logo (user-controlled position + size) ─────────────────────────────
  if (logoImg) {
    const maxLogoW = 120 * (logoSize / 100);
    const maxLogoH = 72 * (logoSize / 100);
    const scale = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height);
    const lw = logoImg.width * scale;
    const lh = logoImg.height * scale;
    // Convert percent → pixel, anchored at image center
    const lx = (logoX / 100) * W - lw / 2;
    const ly = (logoY / 100) * H - lh / 2;
    ctx.drawImage(logoImg, lx, ly, lw, lh);
  }

  // ── 5. Decorative seal / medallion (centered, below logo zone) ────────────
  // Fixed Y position regardless of logo
  const medalY = template === "modern" ? 115 : 85;

  if (template === "classic") {
    ctx.beginPath();
    ctx.arc(W / 2, medalY, 32, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(W / 2, medalY, 5, W / 2, medalY, 32);
    grad.addColorStop(0, "#FFD700");
    grad.addColorStop(1, "#B8860B");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "#8B6914";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#5C3D00";
    ctx.font = "bold 22px serif";
    ctx.textAlign = "center";
    ctx.fillText("★", W / 2, medalY + 8);
  } else if (template === "modern") {
    ctx.beginPath();
    ctx.arc(W / 2, medalY, 28, 0, Math.PI * 2);
    ctx.fillStyle = "#1D4ED8";
    ctx.fill();
    ctx.strokeStyle = "#60A5FA";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("✓", W / 2, medalY + 7);
  } else {
    ctx.beginPath();
    ctx.arc(W / 2, medalY, 28, 0, Math.PI * 2);
    ctx.fillStyle = "#1E293B";
    ctx.fill();
    ctx.shadowColor = "#F59E0B";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#F59E0B";
    ctx.font = "bold 18px serif";
    ctx.textAlign = "center";
    ctx.fillText("★", W / 2, medalY + 7);
  }

  // ── 6. "CERTIFICATE OF COMPLETION" ───────────────────────────────────────
  const headingY = medalY + 55;
  if (template === "classic") {
    ctx.fillStyle = "#8B6914";
    ctx.font = "bold 13px serif";
    ctx.textAlign = "center";
    ctx.fillText("C E R T I F I C A T E  O F  C O M P L E T I O N", W / 2, headingY);
  } else if (template === "modern") {
    ctx.fillStyle = "#1D4ED8";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CERTIFICATE OF COMPLETION", W / 2, headingY);
  } else {
    ctx.fillStyle = "#F59E0B";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("C E R T I F I C A T E  O F  C O M P L E T I O N", W / 2, headingY);
  }

  // Divider
  const dividerY = headingY + 20;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, dividerY);
  ctx.lineTo(W * 0.8, dividerY);
  if (template === "classic") ctx.strokeStyle = "#C9A84C";
  else if (template === "modern") ctx.strokeStyle = "#3B82F6";
  else ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 1;
  ctx.stroke();

  // "This is to certify that"
  const subY = dividerY + 30;
  if (template === "elegant") ctx.fillStyle = "#94A3B8";
  else ctx.fillStyle = "#6B7280";
  ctx.font = "16px serif";
  ctx.textAlign = "center";
  ctx.fillText("This is to certify that", W / 2, subY);

  // Student Name
  const nameY = subY + 52;
  if (template === "classic") {
    ctx.fillStyle = "#1C1C1C";
    ctx.font = "bold 38px 'Georgia', serif";
  } else if (template === "modern") {
    ctx.fillStyle = "#1E3A8A";
    ctx.font = "bold 36px sans-serif";
  } else {
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 36px sans-serif";
  }
  ctx.textAlign = "center";
  ctx.fillText(studentName || "Student Name", W / 2, nameY);

  // Name underline
  const nameWidth = ctx.measureText(studentName || "Student Name").width;
  ctx.beginPath();
  ctx.moveTo(W / 2 - nameWidth / 2, nameY + 6);
  ctx.lineTo(W / 2 + nameWidth / 2, nameY + 6);
  if (template === "classic") ctx.strokeStyle = "#C9A84C";
  else if (template === "modern") ctx.strokeStyle = "#3B82F6";
  else ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // "has successfully completed"
  const complY = nameY + 35;
  if (template === "elegant") ctx.fillStyle = "#94A3B8";
  else ctx.fillStyle = "#6B7280";
  ctx.font = "16px serif";
  ctx.textAlign = "center";
  ctx.fillText("has successfully completed the course", W / 2, complY);

  // Course Title (word-wrapped)
  const courseY = complY + 42;
  if (template === "classic") {
    ctx.fillStyle = "#8B6914";
    ctx.font = "bold 22px serif";
  } else if (template === "modern") {
    ctx.fillStyle = "#1D4ED8";
    ctx.font = "bold 20px sans-serif";
  } else {
    ctx.fillStyle = "#F59E0B";
    ctx.font = "bold 20px sans-serif";
  }
  ctx.textAlign = "center";
  const words = (courseTitle || "Course Title").split(" ");
  let line = "", lines: string[] = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > W * 0.7) {
      if (line) lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, idx) => ctx.fillText(l, W / 2, courseY + idx * 30));

  const afterCourse = courseY + lines.length * 30 + 20;

  // Issue date
  const sigY = H - (template === "modern" ? 95 : 75);
  if (template === "elegant") ctx.fillStyle = "#64748B";
  else ctx.fillStyle = "#9CA3AF";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  const displayDate = issueDate
    ? new Date(issueDate).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" })
    : new Date().toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });
  ctx.fillText(`Issued on: ${displayDate}`, W / 2, afterCourse + 10);

  // Signature line
  ctx.beginPath();
  ctx.moveTo(W / 2 - 90, sigY);
  ctx.lineTo(W / 2 + 90, sigY);
  if (template === "elegant") ctx.strokeStyle = "#475569";
  else ctx.strokeStyle = "#9CA3AF";
  ctx.lineWidth = 1;
  ctx.stroke();

  if (template === "elegant") ctx.fillStyle = "#CBD5E1";
  else ctx.fillStyle = "#374151";
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(issuedBy || "Issued By", W / 2, sigY + 20);

  if (template === "elegant") ctx.fillStyle = "#64748B";
  else ctx.fillStyle = "#6B7280";
  ctx.font = "11px sans-serif";
  ctx.fillText("Authorized Signatory", W / 2, sigY + 36);

  // Certificate ID
  const certId = `CERT-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  if (template === "elegant") ctx.fillStyle = "#334155";
  else ctx.fillStyle = "#E5E7EB";
  ctx.font = "9px monospace";
  ctx.textAlign = "right";
  ctx.fillText(certId, W - 50, H - (template === "modern" ? 70 : 50));
}

// ─── Reusable image upload hook ───────────────────────────────────────────────
function useImageUpload(label: string, onLoad: (img: HTMLImageElement, url: string) => void) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await fetch(`${BASE}/api/upload/image`, { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json() as { url: string };
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => onLoad(img, data.url);
      img.onerror = () => {
        const img2 = new Image();
        img2.onload = () => onLoad(img2, data.url);
        img2.src = data.url;
      };
      img.src = data.url;
      toast({ title: `${label} uploaded!` });
    } catch {
      toast({ title: `${label} upload failed`, variant: "destructive" });
    }
    setUploading(false);
    if (e.target) e.target.value = "";
  }

  return { uploading, handleUpload };
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Certificates() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [activeTab, setActiveTab] = useState<"generate" | "issued">("generate");

  // Form state
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [issuedBy, setIssuedBy] = useState("ShikshaLok");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [template, setTemplate] = useState<Template>("classic");
  const [search, setSearch] = useState("");

  // Logo state
  const [logoUrl, setLogoUrl] = useState("");
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [logoX, setLogoX] = useState(50);   // % across width
  const [logoY, setLogoY] = useState(10);   // % down height
  const [logoSize, setLogoSize] = useState(100); // size multiplier

  // Background image state
  const [bgUrl, setBgUrl] = useState("");
  const [bgImg, setBgImg] = useState<HTMLImageElement | null>(null);
  const [bgOpacity, setBgOpacity] = useState(30); // %

  // Logo upload
  const { uploading: logoUploading, handleUpload: handleLogoUpload } = useImageUpload("Logo", (img, url) => {
    setLogoImg(img);
    setLogoUrl(url);
  });

  // Background upload
  const { uploading: bgUploading, handleUpload: handleBgUpload } = useImageUpload("Background", (img, url) => {
    setBgImg(img);
    setBgUrl(url);
  });

  // ── Data fetching ──
  const { data: certsData, isLoading: certsLoading } = useQuery({
    queryKey: ["/api/certificates"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/certificates`);
      return res.json() as Promise<{ certificates: Certificate[]; total: number }>;
    },
  });

  const { data: usersData } = useQuery({
    queryKey: ["/api/users"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/users`);
      return res.json() as Promise<{ users: Student[] }>;
    },
  });

  const { data: coursesData } = useQuery({
    queryKey: ["/api/courses"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/courses`);
      return res.json() as Promise<{ courses: Course[] }>;
    },
  });

  const { data: enrollmentsData } = useQuery({
    queryKey: ["/api/enrollments"],
    queryFn: async () => {
      const res = await fetch(`${BASE}/api/enrollments`);
      return res.json() as Promise<{ enrollments: Enrollment[] }>;
    },
  });

  const certificates = certsData?.certificates ?? [];
  const students = usersData?.users ?? [];
  const courses = coursesData?.courses ?? [];
  const enrollments = enrollmentsData?.enrollments ?? [];

  const selectedStudent = students.find((s) => String(s.id) === selectedStudentId);
  const selectedCourse = courses.find((c) => String(c.id) === selectedCourseId);
  const studentName = selectedStudent
    ? `${selectedStudent.name}${selectedStudent.lastName ? " " + selectedStudent.lastName : ""}`
    : "";
  const courseTitle = selectedCourse?.title ?? "";

  const issuedSet = new Set(certificates.map((c) => `${c.studentId}-${c.courseId}`));
  const alreadyIssued =
    selectedStudentId && selectedCourseId
      ? issuedSet.has(`${selectedStudentId}-${selectedCourseId}`)
      : false;

  // ── Redraw canvas whenever anything changes ──
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawCertificate(canvas, {
      template, studentName, courseTitle, issuedBy, issueDate,
      logoImg, logoX, logoY, logoSize,
      bgImg, bgOpacity,
    });
  }, [template, studentName, courseTitle, issuedBy, issueDate,
      logoImg, logoX, logoY, logoSize, bgImg, bgOpacity]);

  useEffect(() => { redraw(); }, [redraw]);

  // ── Download PNG ──
  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.download = `certificate-${studentName || "student"}-${Date.now()}.png`;
    a.href = canvas.toDataURL("image/png", 1.0);
    a.click();
  }

  // ── Issue & Save ──
  const issueMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStudentId || !selectedCourseId) throw new Error("Select student and course");
      const res = await fetch(`${BASE}/api/certificates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: Number(selectedStudentId),
          studentName,
          studentEmail: selectedStudent?.email ?? "",
          courseId: Number(selectedCourseId),
          courseTitle,
          issuedBy,
          templateStyle: template,
          logoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to issue certificate");
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/certificates"] });
      toast({ title: "Certificate issued and saved!" });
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

  const filteredCerts = certificates.filter(
    (c) =>
      c.studentName.toLowerCase().includes(search.toLowerCase()) ||
      c.courseTitle.toLowerCase().includes(search.toLowerCase()) ||
      c.studentEmail.toLowerCase().includes(search.toLowerCase())
  );

  const studentEnrollments = enrollments.filter((e) => String(e.userId) === selectedStudentId);
  const enrolledCourseIds = new Set(studentEnrollments.map((e) => String(e.courseId)));
  const studentCourses = courses.filter((c) => enrolledCourseIds.has(String(c.id)));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Award className="h-6 w-6 text-yellow-500" /> Certificates
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Design and issue professional completion certificates
          </p>
        </div>
        <Badge variant="secondary" className="gap-1.5 text-sm px-3 py-1">
          <CheckCircle className="h-3.5 w-3.5 text-green-500" /> {certificates.length} Issued
        </Badge>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit">
        {[
          { key: "generate", label: "Generate Certificate", icon: Sparkles },
          { key: "issued",   label: `Issued (${certificates.length})`, icon: Award },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key as "generate" | "issued")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === key
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ── GENERATE TAB ── */}
      {activeTab === "generate" && (
        <div className="grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-6 items-start">

          {/* ── Left panel: controls ── */}
          <div className="space-y-4">

            {/* Template picker */}
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <LayoutTemplate className="h-4 w-4" /> Template Style
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: "classic", label: "Classic", color: "from-yellow-100 to-yellow-50", border: "border-yellow-400", text: "text-yellow-700" },
                  { key: "modern",  label: "Modern",  color: "from-blue-100 to-blue-50",   border: "border-blue-500",   text: "text-blue-700"   },
                  { key: "elegant", label: "Elegant", color: "from-slate-800 to-slate-900", border: "border-amber-400", text: "text-amber-400"  },
                ] as const).map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setTemplate(t.key)}
                    className={`rounded-lg p-3 bg-gradient-to-b ${t.color} border-2 transition-all text-center ${
                      template === t.key
                        ? `${t.border} shadow-md scale-105`
                        : "border-transparent opacity-60 hover:opacity-80"
                    }`}
                  >
                    <Award className={`h-5 w-5 mx-auto mb-1 ${t.text}`} />
                    <p className={`text-xs font-medium ${t.text}`}>{t.label}</p>
                  </button>
                ))}
              </div>
            </Card>

            {/* Background Image */}
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <ImageIcon className="h-4 w-4" /> Background Image
              </h3>
              {bgUrl ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-2.5 rounded-lg border bg-muted/30">
                    <img src={bgUrl} alt="BG" className="h-10 w-16 object-cover rounded" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">Background set</p>
                      <p className="text-xs text-muted-foreground truncate">{bgUrl.split("/").pop()}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => { setBgUrl(""); setBgImg(null); }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {/* Opacity slider */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs text-muted-foreground font-medium">Opacity</label>
                      <span className="text-xs font-semibold tabular-nums">{bgOpacity}%</span>
                    </div>
                    <Slider
                      min={5} max={80} step={5}
                      value={[bgOpacity]}
                      onValueChange={([v]) => setBgOpacity(v)}
                    />
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-all">
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground text-center">
                    {bgUploading ? "Uploading…" : "Upload background image (PNG, JPG, SVG)"}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} disabled={bgUploading} />
                </label>
              )}
            </Card>

            {/* Logo */}
            <Card className="p-4 space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-purple-500" /> Institution Logo
              </h3>
              {logoUrl ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-2.5 rounded-lg border bg-muted/30">
                    <img src={logoUrl} alt="Logo" className="h-10 max-w-[80px] object-contain rounded" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">Logo uploaded</p>
                      <p className="text-xs text-muted-foreground truncate">{logoUrl.split("/").pop()}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                      onClick={() => { setLogoUrl(""); setLogoImg(null); }}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  {/* Logo Position & Size sliders */}
                  <div className="space-y-3 pt-1">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Logo Position &amp; Size</p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-muted-foreground flex items-center gap-1"><MoveHorizontal className="h-3 w-3" /> Horizontal</label>
                        <span className="text-xs font-semibold tabular-nums">{logoX}%</span>
                      </div>
                      <Slider min={5} max={95} step={1} value={[logoX]} onValueChange={([v]) => setLogoX(v)} />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-muted-foreground flex items-center gap-1"><MoveVertical className="h-3 w-3" /> Vertical</label>
                        <span className="text-xs font-semibold tabular-nums">{logoY}%</span>
                      </div>
                      <Slider min={2} max={95} step={1} value={[logoY]} onValueChange={([v]) => setLogoY(v)} />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs text-muted-foreground flex items-center gap-1"><Maximize2 className="h-3 w-3" /> Size</label>
                        <span className="text-xs font-semibold tabular-nums">{logoSize}%</span>
                      </div>
                      <Slider min={30} max={250} step={5} value={[logoSize]} onValueChange={([v]) => setLogoSize(v)} />
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
                      onClick={() => { setLogoX(50); setLogoY(10); setLogoSize(100); }}
                    >
                      Reset Position
                    </Button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-all">
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground text-center">
                    {logoUploading ? "Uploading…" : "Upload logo (PNG, JPG, SVG)"}
                  </span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} disabled={logoUploading} />
                </label>
              )}
            </Card>

            {/* Student & Course */}
            <Card className="p-4 space-y-4">
              <h3 className="font-semibold text-sm">Student Information</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground font-medium mb-1.5 block">Select Student *</label>
                  <Select
                    value={selectedStudentId}
                    onValueChange={(v) => { setSelectedStudentId(v); setSelectedCourseId(""); }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a student" />
                    </SelectTrigger>
                    <SelectContent>
                      {students.length === 0 ? (
                        <SelectItem value="_none" disabled>No students found</SelectItem>
                      ) : students.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.name}{s.lastName ? " " + s.lastName : ""} — {s.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedStudentId && (
                  <div>
                    <label className="text-xs text-muted-foreground font-medium mb-1.5 block">Select Course *</label>
                    <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                      <SelectTrigger>
                        <SelectValue placeholder={studentCourses.length === 0 ? "No enrolled courses" : "Choose a course"} />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.length === 0 ? (
                          <SelectItem value="_none" disabled>No courses found</SelectItem>
                        ) : courses.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>{c.title}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {alreadyIssued && (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400 text-xs">
                    <CheckCircle className="h-4 w-4 shrink-0" />
                    Certificate already issued — you can still download
                  </div>
                )}
              </div>
            </Card>

            {/* Certificate Details */}
            <Card className="p-4 space-y-4">
              <h3 className="font-semibold text-sm">Certificate Details</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground font-medium mb-1.5 block">Issued By / Institution Name</label>
                  <Input value={issuedBy} onChange={(e) => setIssuedBy(e.target.value)} placeholder="e.g. ShikshaLok Academy" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground font-medium mb-1.5 block">Issue Date</label>
                  <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
                </div>
              </div>
            </Card>

            {/* Actions */}
            <div className="flex flex-col gap-2">
              <Button className="w-full gap-2" size="lg" onClick={handleDownload}>
                <Download className="h-4 w-4" /> Download as PNG
              </Button>
              <Button
                variant="outline"
                className="w-full gap-2"
                size="lg"
                onClick={() => issueMutation.mutate()}
                disabled={!selectedStudentId || !selectedCourseId || alreadyIssued || issueMutation.isPending}
              >
                {issueMutation.isPending ? "Saving…" : <><Plus className="h-4 w-4" /> Issue &amp; Save to Records</>}
              </Button>
            </div>
          </div>

          {/* ── Right panel: live preview ── */}
          <div className="space-y-3 sticky top-6">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">Live Preview</span>
              <Badge variant="secondary" className="text-xs">A4 Landscape</Badge>
            </div>
            <div className="border rounded-2xl overflow-hidden shadow-lg bg-muted/20 flex items-center justify-center p-4">
              <canvas
                ref={canvasRef}
                width={794}
                height={562}
                className="w-full max-w-[794px] rounded-xl shadow-md"
                style={{ aspectRatio: "794/562" }}
              />
            </div>
            <p className="text-xs text-center text-muted-foreground">
              Adjust fields on the left — the preview updates in real-time
            </p>
          </div>
        </div>
      )}

      {/* ── ISSUED TAB ── */}
      {activeTab === "issued" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: "Total Issued", value: certificates.length, icon: Award, color: "text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400" },
              { label: "Enrolled Students", value: enrollments.length, icon: BookOpen, color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400" },
              { label: "Courses Covered", value: new Set(certificates.map((c) => c.courseId)).size, icon: CheckCircle, color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400" },
            ].map((s) => (
              <Card key={s.label} className="p-4 flex items-center gap-4">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by student or course…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {certsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
            </div>
          ) : filteredCerts.length === 0 ? (
            <div className="py-16 text-center border rounded-xl border-dashed">
              <Award className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
              <p className="font-medium text-muted-foreground">No certificates found.</p>
              <p className="text-sm text-muted-foreground mt-1">Switch to the "Generate Certificate" tab to create one.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCerts.map((cert) => (
                <Card key={cert.id} className="p-4 flex items-center gap-4">
                  <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${
                    cert.templateStyle === "modern" ? "bg-blue-100 dark:bg-blue-900/30"
                    : cert.templateStyle === "elegant" ? "bg-slate-800"
                    : "bg-yellow-100 dark:bg-yellow-900/30"
                  }`}>
                    {cert.logoUrl ? (
                      <img src={cert.logoUrl} alt="logo" className="h-8 w-8 object-contain rounded" />
                    ) : (
                      <Award className={`h-6 w-6 ${
                        cert.templateStyle === "modern" ? "text-blue-600"
                        : cert.templateStyle === "elegant" ? "text-amber-400"
                        : "text-yellow-600"
                      }`} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{cert.studentName}</p>
                    <p className="text-sm text-muted-foreground truncate">{cert.studentEmail}</p>
                    <p className="text-sm text-muted-foreground">Course: <span className="font-medium text-foreground">{cert.courseTitle}</span></p>
                  </div>
                  <div className="text-right shrink-0 space-y-1.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs">
                        <CheckCircle className="h-3 w-3 mr-1" /> Issued
                      </Badge>
                      <Badge variant="outline" className="text-xs capitalize">{cert.templateStyle}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{new Date(cert.createdAt).toLocaleDateString("en-IN")}</p>
                    <p className="text-xs text-muted-foreground">By: {cert.issuedBy}</p>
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
        </div>
      )}
    </div>
  );
}
