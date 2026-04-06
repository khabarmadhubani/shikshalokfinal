import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { Layout } from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseCard } from "@/components/CourseCard";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Users, Star, Award, Briefcase, GraduationCap, ChevronLeft } from "lucide-react";

interface Educator {
  id: string;
  name: string;
  lastName: string;
  avatar?: string;
  subject: string;
  qualification: string;
  bio: string;
  experience: string;
  followersCount: number;
  status: string;
}

interface Course {
  id: string;
  title: string;
  description?: string;
  category?: string;
  price?: number;
  originalPrice?: number;
  rating?: number;
  studentsCount?: number;
  lessonsCount?: number;
  instructor?: string;
  thumbnailUrl?: string;
  level?: string;
  tags?: string;
}

export default function EducatorProfile() {
  const [, params] = useRoute("/educators/:id");
  const educatorId = params?.id;

  const [educator, setEducator] = useState<Educator | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingEducator, setLoadingEducator] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [stats, setStats] = useState({ totalCourses: 0, totalStudents: 0, avgRating: 0 });

  useEffect(() => {
    if (!educatorId) return;
    setLoadingEducator(true);
    fetch(`/api/educators/${educatorId}`)
      .then(r => r.ok ? r.json() : null)
      .then((data: Educator | null) => {
        setEducator(data);
        setLoadingEducator(false);
        if (data) {
          // Fetch courses by this educator
          setLoadingCourses(true);
          fetch(`/api/courses?search=${encodeURIComponent(data.name)}&limit=50`)
            .then(r => r.ok ? r.json() : { courses: [] })
            .then((res: { courses: Course[] }) => {
              const filtered = (res.courses || []).filter(c =>
                c.instructor?.toLowerCase().includes(data.name.toLowerCase())
              );
              setCourses(filtered);
              // Compute stats
              const totalStudents = filtered.reduce((s, c) => s + (c.studentsCount || 0), 0);
              const avgRating = filtered.length
                ? filtered.reduce((s, c) => s + (c.rating || 0), 0) / filtered.length
                : 0;
              setStats({ totalCourses: filtered.length, totalStudents, avgRating });
              setLoadingCourses(false);
            })
            .catch(() => setLoadingCourses(false));
        }
      })
      .catch(() => setLoadingEducator(false));
  }, [educatorId]);

  const fullName = educator ? `${educator.name}${educator.lastName ? " " + educator.lastName : ""}` : "";
  const initials = educator
    ? `${educator.name[0] || ""}${educator.lastName?.[0] || ""}`.toUpperCase()
    : "?";

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Back */}
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-6">
          <ChevronLeft className="w-4 h-4" /> Back to Home
        </Link>

        {loadingEducator ? (
          <div className="space-y-4">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-96" />
          </div>
        ) : !educator ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg">Educator not found.</p>
            <Link href="/"><Button className="mt-4">Go Home</Button></Link>
          </div>
        ) : (
          <>
            {/* Profile Card */}
            <div className="rounded-2xl border border-border bg-card p-8 mb-8">
              <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
                {/* Avatar */}
                <div className="shrink-0">
                  {educator.avatar ? (
                    <img
                      src={educator.avatar}
                      alt={fullName}
                      className="w-28 h-28 rounded-2xl object-cover border-2 border-border shadow"
                    />
                  ) : (
                    <div className="w-28 h-28 rounded-2xl bg-primary/10 flex items-center justify-center text-primary font-bold text-4xl border-2 border-border">
                      {initials}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-2">
                    <h1 className="text-2xl md:text-3xl font-bold">{fullName}</h1>
                    {educator.status === "active" && (
                      <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">Verified</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground mb-3 flex-wrap">
                    {educator.subject && (
                      <span className="flex items-center gap-1 text-sm font-medium text-primary">
                        <BookOpen className="w-4 h-4" /> {educator.subject}
                      </span>
                    )}
                    {educator.qualification && (
                      <span className="flex items-center gap-1 text-sm">
                        <GraduationCap className="w-4 h-4" /> {educator.qualification}
                      </span>
                    )}
                    {educator.experience && (
                      <span className="flex items-center gap-1 text-sm">
                        <Briefcase className="w-4 h-4" /> {educator.experience}
                      </span>
                    )}
                  </div>
                  {educator.bio && (
                    <p className="text-muted-foreground text-sm leading-relaxed max-w-2xl">{educator.bio}</p>
                  )}
                </div>

                {/* Stats */}
                <div className="flex md:flex-col gap-6 md:gap-4 shrink-0">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.totalCourses}</div>
                    <div className="text-xs text-muted-foreground">Courses</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {stats.totalStudents >= 1000
                        ? `${(stats.totalStudents / 1000).toFixed(1)}k`
                        : stats.totalStudents}
                    </div>
                    <div className="text-xs text-muted-foreground">Students</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{stats.avgRating > 0 ? stats.avgRating.toFixed(1) : "—"}</div>
                    <div className="text-xs text-muted-foreground">Rating</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {educator.followersCount >= 1000
                        ? `${(educator.followersCount / 1000).toFixed(1)}k`
                        : educator.followersCount}
                    </div>
                    <div className="text-xs text-muted-foreground">Followers</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Courses */}
            <div>
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                Courses by {educator.name}
              </h2>

              {loadingCourses ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-72 rounded-xl" />
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <div className="text-center py-16 rounded-xl border border-dashed border-border">
                  <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No courses published yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {courses.map(course => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
