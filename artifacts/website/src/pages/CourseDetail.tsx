import { Layout } from "@/components/Layout";
import { useGetCourse } from "@workspace/api-client-react";
import { useParams, Link, useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, FileText, Lock, MessageSquare, PlayCircle, Star, Users, Loader2, ShoppingCart, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getStudentUser } from "@/lib/session";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface Lesson {
  id: string;
  title: string;
  type: "video" | "pdf" | "quiz";
  duration?: string;
  orderIndex: number;
}

export default function CourseDetail() {
  const params = useParams();
  const id = params.id || "";
  const [videoOpen, setVideoOpen] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState("");
  const studentUser = getStudentUser();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useGetCourse(id, {
    query: { enabled: !!id, queryKey: ["/api/courses", id] }
  });

  // Check if this student is already enrolled in this course
  const { data: enrollmentsData } = useQuery({
    queryKey: ["/api/enrollments", studentUser?.id],
    enabled: !!studentUser?.id,
    queryFn: async () => {
      const res = await fetch(`/api/enrollments?userId=${studentUser!.id}`);
      if (!res.ok) return { enrollments: [], total: 0 };
      return res.json() as Promise<{ enrollments: Array<{ courseId: number }>, total: number }>;
    },
  });

  const isEnrolled = enrollmentsData?.enrollments?.some(
    (e) => e.courseId === Number(id)
  ) ?? false;

  const { data: lessonsData } = useQuery({
    queryKey: ["/api/courses/lessons", id],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(`/api/courses/${id}/lessons`);
      if (!res.ok) return { lessons: [] };
      return res.json() as Promise<{ lessons: Lesson[] }>;
    },
  });
  const lessons = lessonsData?.lessons ?? [];

  // Course reviews (public — visible to all)
  const { data: reviews = [] } = useQuery<Array<{ id: string; userId: string; userName: string; rating: number; comment: string; createdAt: string }>>({
    queryKey: ["/api/feedback/course", id],
    enabled: !!id,
    queryFn: async () => {
      const res = await fetch(`/api/feedback/course/${id}`);
      if (!res.ok) return [];
      return res.json();
    },
  });

  const avgRating = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) : 0;
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
  }));

  async function handleEnroll() {
    if (!studentUser) {
      setLocation("/auth");
      return;
    }
    setEnrolling(true);
    setEnrollError("");
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: Number(studentUser.id),
          studentName: `${studentUser.name} ${studentUser.lastName}`.trim(),
          studentEmail: studentUser.email,
          courseId: Number(id),
          courseTitle: course?.title ?? "",
          paidAmount: course?.isFree ? 0 : (course?.price ?? 0),
          paymentMethod: course?.isFree ? "free" : "web",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEnrollError(data.error ?? "Enrollment failed. Please try again.");
        return;
      }
      // Invalidate enrollment cache so dashboard refreshes
      await queryClient.invalidateQueries({ queryKey: ["/api/enrollments", studentUser.id] });
      setLocation(`/courses/${id}/learn`);
    } catch {
      setEnrollError("Something went wrong. Please try again.");
    } finally {
      setEnrolling(false);
    }
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Skeleton className="h-10 w-3/4 mb-4" />
          <Skeleton className="h-6 w-1/2 mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-[400px] w-full rounded-2xl" />
              <Skeleton className="h-32 w-full" />
            </div>
            <div>
              <Skeleton className="h-[300px] w-full rounded-xl" />
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-3xl font-bold mb-4">Course not found</h1>
          <p className="text-muted-foreground mb-8">The course you are looking for doesn't exist or has been removed.</p>
          <Link href="/courses">
            <Button>Browse All Courses</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Course Header */}
      <div className="bg-foreground text-background py-12 lg:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div className="flex gap-2 mb-6">
              <Badge variant="secondary" className="bg-primary/20 text-primary-foreground hover:bg-primary/30 border-none">
                {course.category}
              </Badge>
              {course.isPremium && (
                <Badge className="bg-accent text-accent-foreground border-none">Premium</Badge>
              )}
            </div>
            
            <h1 className="text-3xl md:text-5xl font-bold mb-6 leading-tight">
              {course.title}
            </h1>
            
            {course.description && (
              <p className="text-lg text-background/80 mb-8 line-clamp-2">{course.description}</p>
            )}
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-background/70 mb-8">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                <span className="font-medium text-background">
                  {reviews.length > 0
                    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
                    : course.rating || "—"}
                </span>
                {reviews.length > 0 && (
                  <span>({reviews.length} {reviews.length === 1 ? "review" : "reviews"})</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{(course.studentsCount || 0).toLocaleString("en-IN")} students</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{course.duration || "Self-paced"}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-muted overflow-hidden">
                <span className="flex items-center justify-center h-full w-full bg-primary/20 text-primary-foreground font-medium">
                  {course.instructor?.charAt(0) || "E"}
                </span>
              </div>
              <div>
                <p className="text-sm text-background/70">Created by</p>
                <p className="font-medium text-background">{course.instructor || "Expert Educator"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-10">
            {/* Video Placeholder */}
            <div className="rounded-2xl overflow-hidden bg-card border shadow-sm relative group cursor-pointer aspect-video" onClick={() => setVideoOpen(true)}>
              {course.thumbnailUrl ? (
                <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
              ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">
                  <PlayCircle className="h-20 w-20 text-muted-foreground opacity-30" />
                </div>
              )}
              
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-20 w-20 bg-background/90 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform text-primary">
                  <PlayCircle className="h-10 w-10 ml-1" />
                </div>
              </div>
            </div>

            {course.description && (
              <section>
                <h2 className="text-2xl font-bold mb-4">Course Description</h2>
                <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none">
                  <p>{course.description}</p>
                </div>
              </section>
            )}
            
            <section>
              <h2 className="text-2xl font-bold mb-4">
                Course Content
                {lessons.length > 0 && (
                  <span className="ml-3 text-base font-normal text-muted-foreground">{lessons.length} lessons</span>
                )}
              </h2>
              <div className="border rounded-xl divide-y overflow-hidden">
                {lessons.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground text-sm">No lessons added yet.</div>
                ) : (
                  lessons.map((lesson, idx) => {
                    const hasFreePreview = lessons.length > 1;
                    const unlocked = course?.isFree || isEnrolled || (idx === 0 && hasFreePreview);
                    return (
                      <Link key={lesson.id} href={unlocked ? `/courses/${id}/learn` : `/courses/${id}`}>
                        <div className="p-4 hover:bg-muted/30 transition-colors flex items-center justify-between cursor-pointer group">
                          <div className="flex items-center gap-3">
                            {unlocked
                              ? <PlayCircle className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                              : <Lock className="h-5 w-5 text-muted-foreground" />}
                            <div>
                              <span className="font-medium group-hover:text-primary transition-colors">
                                {idx + 1}. {lesson.title}
                              </span>
                              {idx === 0 && hasFreePreview && !course?.isFree && !isEnrolled && (
                                <span className="ml-2 text-xs text-green-600 font-medium">Free preview</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            {lesson.duration && (
                              <span className="text-sm text-muted-foreground">{lesson.duration}</span>
                            )}
                            {!unlocked && (
                              <span className="text-xs text-amber-600 font-medium">Locked</span>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>
          </div>
          
          {/* Sidebar CTA */}
          <div>
            <div className="sticky top-24 bg-card border shadow-lg rounded-2xl p-6">
              <div className="mb-2">
                {course.isFree ? (
                  <span className="text-3xl font-bold text-green-600">Free</span>
                ) : (course as any).discountedPrice ? (
                  <div className="flex items-baseline gap-3">
                    <span className="text-3xl font-bold text-foreground">₹{((course as any).discountedPrice).toLocaleString("en-IN")}</span>
                    <span className="text-xl text-muted-foreground line-through">₹{(course.price || 4999).toLocaleString("en-IN")}</span>
                    <span className="text-sm font-semibold text-red-500 bg-red-50 dark:bg-red-950/30 px-2 py-0.5 rounded-full">
                      {Math.round(((course.price - (course as any).discountedPrice) / course.price) * 100)}% OFF
                    </span>
                  </div>
                ) : (
                  <span className="text-3xl font-bold text-foreground">₹{course.price || 4999}</span>
                )}
              </div>
              {!course.isFree && (
                <p className="text-sm text-muted-foreground mb-4">One-time payment • Lifetime access</p>
              )}

              {enrollError && (
                <p className="text-sm text-destructive mb-3 bg-destructive/10 rounded-lg px-3 py-2">{enrollError}</p>
              )}

              {isEnrolled ? (
                <Link href={`/courses/${id}/learn`}>
                  <Button size="lg" className="w-full h-14 text-lg mb-4 bg-green-600 hover:bg-green-700 shadow-md">
                    <CheckCircle className="mr-2 h-5 w-5" /> Continue Learning
                  </Button>
                </Link>
              ) : !studentUser ? (
                <Link href="/auth">
                  <Button size="lg" className="w-full h-14 text-lg mb-4 shadow-md shadow-primary/20">
                    Login to Enroll
                  </Button>
                </Link>
              ) : course.isFree ? (
                <Button
                  size="lg"
                  className="w-full h-14 text-lg mb-4 bg-green-600 hover:bg-green-700 shadow-md"
                  onClick={handleEnroll}
                  disabled={enrolling}
                >
                  {enrolling ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Zap className="mr-2 h-5 w-5" />}
                  {enrolling ? "Enrolling..." : "Enroll Free"}
                </Button>
              ) : (
                <Button
                  size="lg"
                  className="w-full h-14 text-lg mb-4 shadow-md shadow-primary/20"
                  onClick={() => setLocation(`/courses/${id}/checkout`)}
                >
                  <ShoppingCart className="mr-2 h-5 w-5" />
                  {`Buy Now · ₹${((course as any).discountedPrice ?? course.price ?? 4999).toLocaleString("en-IN")}`}
                </Button>
              )}
              
              <Button size="lg" variant="outline" className="w-full h-12 mb-6">
                Add to Wishlist
              </Button>
              
              <div className="space-y-3 text-sm mb-6">
                <div className="flex items-center gap-3">
                  <PlayCircle className="h-5 w-5 text-muted-foreground shrink-0" />
                  <span>{course.lessonsCount || "0"} video lessons</span>
                </div>
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                  <span>Downloadable resources</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-muted-foreground shrink-0" />
                  <span>Full lifetime access</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-muted-foreground shrink-0" />
                  <span>Access on mobile and web</span>
                </div>
              </div>
              
              <div className="border-t pt-4 text-center text-xs text-muted-foreground">
                30-day money-back guarantee
              </div>
            </div>
          </div>
          
        </div>
      </div>
      
      {/* Student Reviews */}
      <div className="container mx-auto px-4 pb-16">
        <section>
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Star className="h-6 w-6 text-yellow-400 fill-yellow-400" />
            Student Reviews
            {reviews.length > 0 && (
              <span className="text-base font-normal text-muted-foreground ml-1">({reviews.length} {reviews.length === 1 ? "review" : "reviews"})</span>
            )}
          </h2>

          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-10 text-center">
              <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-semibold mb-1">No reviews yet</p>
              <p className="text-sm text-muted-foreground">Be the first to review this course after enrolling.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Summary / distribution */}
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl border bg-card p-6 flex flex-col items-center">
                  <p className="text-6xl font-extrabold text-foreground">{avgRating.toFixed(1)}</p>
                  <div className="flex gap-1 my-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={cn("h-5 w-5", s <= Math.round(avgRating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/25")} />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">Course Rating</p>
                </div>
                <div className="rounded-2xl border bg-card p-4 space-y-2">
                  {dist.map(({ star, count }) => (
                    <div key={star} className="flex items-center gap-2 text-sm">
                      <span className="w-3 text-right text-muted-foreground">{star}</span>
                      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400 shrink-0" />
                      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-yellow-400 transition-all"
                          style={{ width: reviews.length ? `${(count / reviews.length) * 100}%` : "0%" }}
                        />
                      </div>
                      <span className="w-5 text-right text-muted-foreground">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Individual review cards */}
              <div className="lg:col-span-2 space-y-4">
                {reviews.slice(0, 8).map((review) => (
                  <div key={review.id} className="rounded-xl border bg-card p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                          {review.userName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{review.userName}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-0.5 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={cn("h-4 w-4", s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/20")} />
                        ))}
                      </div>
                    </div>
                    {review.comment ? (
                      <p className="text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">No comment added.</p>
                    )}
                  </div>
                ))}
                {reviews.length > 8 && (
                  <p className="text-sm text-muted-foreground text-center pt-2">Showing 8 of {reviews.length} reviews</p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Video Modal */}
      <Dialog open={videoOpen} onOpenChange={setVideoOpen}>
        <DialogContent className="sm:max-w-4xl p-0 overflow-hidden bg-black border-none">
          <DialogHeader className="sr-only">
            <DialogTitle>{course.title}</DialogTitle>
            <DialogDescription>Course preview video</DialogDescription>
          </DialogHeader>
          <div className="aspect-video w-full bg-black relative flex items-center justify-center text-white">
            {course.introVideoUrl ? (
              <video src={course.introVideoUrl} controls autoPlay className="w-full h-full" />
            ) : (
              <div className="text-center">
                <PlayCircle className="h-16 w-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">Preview video not available yet.</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
