import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { useFeatures } from "@/context/FeaturesContext";
import { apiFetch } from "@/lib/api";
import {
  Users, BookOpen, Search, Loader2, Star, TrendingUp, EyeOff,
  UserCircle2, Calendar, CreditCard,
} from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

interface Enrollment {
  id: number;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  courseId: number;
  paidAmount: number;
  paymentMethod: string;
  paymentId: string;
  status: string;
  createdAt: string;
}

interface Course {
  id: string;
  title: string;
  studentsCount: number;
  rating: number;
  revenue: number;
  status: string;
  isFree: boolean;
  price: number;
}

interface EducatorEnrollmentsResponse {
  enrollments: Enrollment[];
  total: number;
  totalRevenue: number;
  courses: Course[];
}

export default function Students() {
  const { user } = useAuth();
  const { features } = useFeatures();
  const [search, setSearch] = useState("");

  const eduId = user?.educatorId ?? user?.id;

  const { data, isLoading } = useQuery({
    queryKey: ["educator-enrollments", eduId],
    queryFn: () =>
      apiFetch<EducatorEnrollmentsResponse>(
        `/api/educator/enrollments?educatorId=${eduId}`
      ),
    enabled: !!user && !!eduId,
  });

  const enrollments = data?.enrollments ?? [];
  const courses = data?.courses ?? [];

  const filtered = enrollments.filter(e => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      e.studentName.toLowerCase().includes(q) ||
      e.studentEmail.toLowerCase().includes(q) ||
      e.courseTitle.toLowerCase().includes(q)
    );
  });

  const totalStudents = enrollments.length;
  const totalRevenue = data?.totalRevenue ?? 0;
  const avgRating =
    courses.filter(c => c.rating > 0).length > 0
      ? courses.filter(c => c.rating > 0).reduce((s, c) => s + c.rating, 0) /
        courses.filter(c => c.rating > 0).length
      : 0;

  if (!features.canViewStudents) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex flex-col items-center justify-center py-24 text-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <EyeOff className="w-7 h-7 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Students View Disabled</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              Access to student enrollment data has been disabled by the admin.
              Please contact your administrator to enable this feature.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Students</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Students who have enrolled in your courses.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                Total Students
              </p>
              <p className="text-2xl font-bold mt-1">{totalStudents.toLocaleString()}</p>
            </div>
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-primary" />
            </div>
          </div>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                Avg. Rating
              </p>
              <p className="text-2xl font-bold mt-1">
                {avgRating > 0 ? avgRating.toFixed(1) : "—"}
              </p>
            </div>
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <Star className="w-5 h-5 text-amber-600" />
            </div>
          </div>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
                Total Revenue
              </p>
              <p className="text-2xl font-bold mt-1">
                ₹{totalRevenue.toLocaleString()}
              </p>
            </div>
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by student name, email, or course..."
          className="pl-9"
        />
      </div>

      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-card-border bg-muted/30">
          <div className="grid grid-cols-12 gap-3 text-xs font-medium text-muted-foreground uppercase tracking-wide">
            <div className="col-span-3">Student</div>
            <div className="col-span-4">Course</div>
            <div className="col-span-2 text-center">Payment</div>
            <div className="col-span-2 text-right">Amount</div>
            <div className="col-span-1 text-right">Date</div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Users className="w-10 h-10 text-muted-foreground/30 mb-3" />
            {enrollments.length === 0 ? (
              <>
                <p className="text-sm font-medium text-muted-foreground">No students yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                  When students enroll in your courses, they will appear here.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No results match your search</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-card-border">
            {filtered.map(e => (
              <div
                key={e.id}
                className="grid grid-cols-12 gap-3 items-center px-5 py-3.5 hover:bg-accent/20 transition-colors"
              >
                <div className="col-span-3 flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <UserCircle2 className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {e.studentName || "Anonymous"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{e.studentEmail}</p>
                  </div>
                </div>

                <div className="col-span-4 flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <p className="text-sm text-foreground truncate">{e.courseTitle}</p>
                </div>

                <div className="col-span-2 text-center">
                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    <CreditCard className="w-3 h-3" />
                    {e.paymentMethod === "free" ? "Free" : e.paymentMethod}
                  </span>
                </div>

                <div className="col-span-2 text-right">
                  <span className="text-sm font-semibold text-emerald-600">
                    {e.paidAmount > 0 ? `₹${e.paidAmount.toLocaleString()}` : "Free"}
                  </span>
                </div>

                <div className="col-span-1 text-right">
                  <span className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(e.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
