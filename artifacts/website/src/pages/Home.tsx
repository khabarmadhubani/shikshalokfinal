import { useEffect, useRef, useState } from "react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { useListCourses } from "@workspace/api-client-react";
import { CourseCard } from "@/components/CourseCard";
import { useParsedSettings } from "@/hooks/use-settings";
import { ArrowRight, BookOpen, CheckCircle, ChevronRight, GraduationCap, PlayCircle, Radio, Star, Trophy, Users, Lock, LogIn } from "lucide-react";
import { Link, useLocation } from "wouter";
import heroImg from "@/assets/hero.png";
import { Skeleton } from "@/components/ui/skeleton";
import { getStudentUser } from "@/lib/session";

interface Educator {
  id: string;
  name: string;
  lastName: string;
  avatar?: string;
  subject: string;
  qualification: string;
  bio: string;
  followersCount: number;
}

export default function Home() {
  const { settings, config, isLoading: settingsLoading } = useParsedSettings();
  const isLoggedIn = !!getStudentUser();
  const [, navigate] = useLocation();
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  function requireLogin(destination: string) {
    sessionStorage.setItem("auth_redirect", destination);
    setShowLoginPrompt(true);
  }
  const { data: coursesData, isLoading: coursesLoading } = useListCourses({
    limit: 6,
  });

  const [educators, setEducators] = useState<Educator[]>([]);
  const [educatorsLoading, setEducatorsLoading] = useState(true);
  const [liveSessions, setLiveSessions] = useState<{ id: string; title: string; thumbnail: string; educatorName: string; subject: string; viewerCount: number; scheduledAt: string | null; status: string }[]>([]);
  const [recordings, setRecordings] = useState<{ id: string; title: string; thumbnail?: string; educatorName?: string; duration: number; createdAt: string }[]>([]);

  useEffect(() => {
    fetch("/api/live-sessions?limit=12")
      .then(r => r.ok ? r.json() : [])
      .then((data: typeof liveSessions) => setLiveSessions(Array.isArray(data) ? data : []))
      .catch(() => {});
    fetch("/api/recordings?limit=12")
      .then(r => r.ok ? r.json() : [])
      .then((data: typeof recordings) => setRecordings(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const liveNow = liveSessions.filter(s => s.status === "live");
  const upcomingSessions = liveSessions.filter(s => s.status === "scheduled");

  useEffect(() => {
    fetch("/api/educators?limit=8&status=active&hidden=false")
      .then(r => r.ok ? r.json() : { educators: [] })
      .then((data: { educators: Educator[] }) => {
        setEducators(data.educators || []);
        setEducatorsLoading(false);
      })
      .catch(() => setEducatorsLoading(false));
  }, []);

  const platformName = settings?.platformName || "ShikshaLok";
  
  // Default values if config is missing
  const heroTagline = config.hero?.tagline || "Unlock Your True Potential";
  const heroSubtitle = config.hero?.subtitle || "India's premier learning destination for UPSC, JEE, NEET & more. Learn from the best educators and crack your exams.";
  const heroCtaPrimary = config.hero?.ctaPrimary || "Start Learning Free";
  const heroCtaSecondary = config.hero?.ctaSecondary || "Explore Courses";
  
  const heroStatsStudentsCount = config.hero?.statsStudents || "50k+";
  const heroStatsStudentsLabel = config.hero?.statsStudentsLabel || "Students";
  const heroStatsRatingValue = config.hero?.statsRatingValue || "4.8/5";
  const heroStatsRatingLabel = config.hero?.statsRatingLabel || "Rating";
  const heroStatsResultsValue = config.hero?.statsResultsValue || "Top";
  const heroStatsResultsLabel = config.hero?.statsResultsLabel || "Results";
  const heroCard1Title = config.hero?.card1Title || "Live Classes";
  const heroCard1Subtitle = config.hero?.card1Subtitle || "Starting at 9AM";
  const heroCard2Title = config.hero?.card2Title || "Expert Faculty";
  const heroCard2Subtitle = config.hero?.card2Subtitle || "Top rankers";

  // Hero Slides carousel
  const heroSlides: any[] = config.heroSlides || [];
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const heroSlideIdxRef = useRef(0);
  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = setInterval(() => {
      const next = (heroSlideIdxRef.current + 1) % heroSlides.length;
      heroSlideIdxRef.current = next;
      setHeroSlideIdx(next);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const categories = config.categories || [
    { name: "UPSC", icon: "🏛️", desc: "Civil Services Exam" },
    { name: "JEE", icon: "📐", desc: "Engineering Entrance" },
    { name: "NEET", icon: "🧬", desc: "Medical Entrance" },
    { name: "SSC", icon: "📝", desc: "Staff Selection Commission" },
  ];

  const testimonials = config.testimonials || [
    { name: "Priya S.", exam: "UPSC AIR 45", quote: "The structured approach and exceptional faculty helped me clear my dream exam on the first attempt.", avatar: "" },
    { name: "Rahul M.", exam: "JEE Advanced", quote: "The mock tests and detailed analytics were game-changers for my preparation strategy.", avatar: "" },
    { name: "Ananya K.", exam: "NEET UG", quote: "High-yield video lectures and comprehensive notes made complex concepts incredibly easy to grasp.", avatar: "" },
    { name: "Meena R.", exam: "NEET UG", quote: "Excellent doubt-clearing sessions and live classes. Best platform for medical entrance prep.", avatar: "" },
  ];

  // Always build exactly 2 pages of 4 cards (repeat if needed so scroll always works)
  const CARDS_PER_PAGE = 4;
  const buildPages = (items: any[]): any[][] => {
    if (items.length === 0) return [];
    // Pad items to at least 8 by cycling, so we always have 2 pages
    const minItems = CARDS_PER_PAGE * 2;
    const cycled = items.length < minItems
      ? Array.from({ length: minItems }, (_, i) => items[i % items.length])
      : items;
    const result: any[][] = [];
    for (let i = 0; i < cycled.length; i += CARDS_PER_PAGE) {
      result.push(cycled.slice(i, i + CARDS_PER_PAGE));
    }
    return result;
  };
  const pages = buildPages(testimonials);
  const carouselPages = pages.length > 0 ? [...pages, ...pages] : [];

  // Scroll-reveal: observe all .reveal-section elements
  useEffect(() => {
    const els = document.querySelectorAll(".reveal-section");
    const obs = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-visible"); obs.unobserve(e.target); } }),
      { threshold: 0.1 }
    );
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [coursesData, recordings, educators, liveSessions]);

  const [carouselIdx, setCarouselIdx] = useState(0);
  const [carouselAnim, setCarouselAnim] = useState(true);
  const carouselIdxRef = useRef(0);

  useEffect(() => {
    if (pages.length < 2) return;
    const timer = setInterval(() => {
      const next = carouselIdxRef.current + 1;
      carouselIdxRef.current = next;
      setCarouselIdx(next);
      if (next >= pages.length) {
        setTimeout(() => {
          setCarouselAnim(false);
          carouselIdxRef.current = 0;
          setCarouselIdx(0);
          requestAnimationFrame(() => requestAnimationFrame(() => setCarouselAnim(true)));
        }, 750);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [pages.length]);

  return (
    <Layout>
      {/* Hero Section */}
      {heroSlides.length > 0 ? (
        /* ── Multi-slide carousel hero ── */
        <section className="relative overflow-hidden bg-background pt-16 md:pt-24 pb-16">
          <div className="absolute inset-0 bg-primary/5 [mask-image:radial-gradient(ellipse_at_center,white,transparent_80%)] -z-10" />
          <div className="container mx-auto px-4">
            <div className="relative" style={{ minHeight: 480 }}>
              {heroSlides.map((slide: any, i: number) => (
                <div
                  key={i}
                  className="absolute inset-0 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-8 items-center"
                  style={{ opacity: i === heroSlideIdx ? 1 : 0, transition: "opacity 0.8s ease-in-out", pointerEvents: i === heroSlideIdx ? "auto" : "none" }}
                >
                  {/* Left — text */}
                  <div className="max-w-2xl">
                    {slide.badge && (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                        {slide.badge}
                      </div>
                    )}
                    <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground mb-6 leading-[1.1]">
                      {slide.title}
                    </h1>
                    {slide.subtitle && (
                      <p className="text-lg md:text-xl text-muted-foreground mb-8 leading-relaxed">
                        {slide.subtitle}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3">
                      {slide.ctaPrimary && (
                        <Link href={slide.ctaPrimaryLink || "/courses"}>
                          <Button size="lg" className="btn-gradient text-base h-12 px-8">
                            {slide.ctaPrimary} <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        </Link>
                      )}
                      {slide.ctaSecondary && (
                        <Link href={slide.ctaSecondaryLink || "/courses"}>
                          <Button size="lg" variant="outline" className="text-base h-12 px-8">
                            {slide.ctaSecondary}
                          </Button>
                        </Link>
                      )}
                      {slide.courseBuyLink && (
                        <Link href={slide.courseBuyLink}>
                          <Button size="lg" variant="secondary" className="text-base h-12 px-8 gap-2">
                            <BookOpen className="h-4 w-4" />
                            {slide.courseBuyText || "Buy Now"}
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Right — image */}
                  <div className="relative lg:ml-auto w-full max-w-lg">
                    <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-[2rem] blur opacity-20 animate-pulse"></div>
                    <div className="relative bg-card border border-border/50 rounded-[2rem] p-2 shadow-2xl overflow-hidden aspect-[4/3] md:aspect-[3/4] lg:aspect-square">
                      <img
                        src={slide.image && slide.image.startsWith("http") ? slide.image : heroImg}
                        alt={slide.title}
                        className="w-full h-full object-cover rounded-2xl"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Slide dot indicators */}
            {heroSlides.length > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                {heroSlides.map((_: any, i: number) => (
                  <button
                    key={i}
                    onClick={() => { heroSlideIdxRef.current = i; setHeroSlideIdx(i); }}
                    className={`h-2 rounded-full transition-all duration-300 ${i === heroSlideIdx ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30"}`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        /* ── Single static hero (default) ── */
        <section className="relative overflow-hidden bg-background pt-16 md:pt-24 pb-32">
          <div className="absolute inset-0 bg-primary/5 [mask-image:radial-gradient(ellipse_at_center,white,transparent_80%)] -z-10" />
          
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                  </span>
                  Admissions open for 2025 batches
                </div>
                
                {settingsLoading ? (
                  <div className="space-y-4 mb-6">
                    <Skeleton className="h-14 w-3/4" />
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                ) : (
                  <>
                    <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground mb-6 leading-[1.1]">
                      {heroTagline}
                    </h1>
                    <p className="text-lg md:text-xl text-muted-foreground mb-8 leading-relaxed">
                      {heroSubtitle}
                    </p>
                  </>
                )}

                <div className="flex flex-col sm:flex-row gap-4">
                  <Link href={isLoggedIn ? "/dashboard" : "/auth"}>
                    <Button size="lg" className="btn-gradient w-full sm:w-auto text-base h-12 px-8">
                      {isLoggedIn ? "Go to Dashboard" : heroCtaPrimary} <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href="/courses">
                    <Button size="lg" variant="outline" className="w-full sm:w-auto text-base h-12 px-8">
                      {heroCtaSecondary}
                    </Button>
                  </Link>
                </div>
                
                <div className="mt-10 flex items-center gap-6 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-foreground">{heroStatsStudentsCount}</span> {heroStatsStudentsLabel}
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 text-amber-500" />
                    <span className="font-semibold text-foreground">{heroStatsRatingValue}</span> {heroStatsRatingLabel}
                  </div>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-foreground">{heroStatsResultsValue}</span> {heroStatsResultsLabel}
                  </div>
                </div>
              </div>
              
              <div className="relative lg:ml-auto w-full max-w-lg">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-[2rem] blur opacity-20 animate-pulse"></div>
                <div className="relative bg-card border border-border/50 rounded-[2rem] p-2 shadow-2xl overflow-hidden aspect-[4/3] md:aspect-[3/4] lg:aspect-square">
                  <img 
                    src={heroImg} 
                    alt="Students studying" 
                    className="w-full h-full object-cover rounded-2xl"
                  />
                  
                  {/* Floating Elements */}
                  <div className="absolute top-8 -left-4 md:-left-8 bg-background border border-border/50 rounded-xl p-4 shadow-xl flex items-center gap-4 animate-in fade-in slide-in-from-bottom-4 delay-150 fill-mode-both duration-700">
                    <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-600 dark:text-green-400">
                      <CheckCircle className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">{heroCard1Title}</p>
                      <p className="text-xs text-muted-foreground">{heroCard1Subtitle}</p>
                    </div>
                  </div>
                  
                  <div className="absolute bottom-12 -right-4 md:-right-8 bg-background border border-border/50 rounded-xl p-4 shadow-xl flex items-center gap-4 animate-in fade-in slide-in-from-top-4 delay-300 fill-mode-both duration-700">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <GraduationCap className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">{heroCard2Title}</p>
                      <p className="text-xs text-muted-foreground">{heroCard2Subtitle}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Feature Cards */}
      {(config.featuresSection?.visible !== false) && (() => {
        const FEATURE_COLORS: Record<string, string> = {
          blue:   "from-blue-500 to-blue-700",
          violet: "from-violet-500 to-purple-700",
          green:  "from-emerald-500 to-teal-700",
          rose:   "from-rose-500 to-pink-700",
          orange: "from-orange-500 to-amber-700",
          cyan:   "from-cyan-500 to-teal-600",
          indigo: "from-indigo-500 to-indigo-700",
          yellow: "from-yellow-500 to-orange-600",
        };
        type FeatureItem = { icon: string; color: string; title: string; description: string };
        const featureItems: FeatureItem[] = (config.featuresSection?.items?.length
          ? config.featuresSection.items
          : [
              { icon: "📺", color: "blue",   title: "Live Classes",      description: "Join real-time sessions with top educators and get doubts resolved instantly." },
              { icon: "🗄️", color: "violet", title: "QBank",             description: "10,000+ curated questions with detailed solutions for every topic and exam." },
              { icon: "📋", color: "green",  title: "Mock Tests",        description: "Simulate real exam conditions with AI-powered analytics and rankings." },
              { icon: "🎬", color: "rose",   title: "Recorded Courses",  description: "Watch at your own pace, rewind and relearn until you're confident." },
            ]) as FeatureItem[];
        return (
          <section className="py-16 bg-[#F8FAFC] border-y border-border/60 reveal-section">
            <div className="container mx-auto px-4">
              <div className="text-center mb-12">
                <h2 className="text-2xl md:text-3xl font-bold text-[#0F172A] mb-3">
                  {config.featuresSection?.title || "Everything You Need to Succeed"}
                </h2>
                <p className="text-[#64748B] max-w-xl mx-auto">
                  {config.featuresSection?.subtitle || "A complete learning ecosystem built to take you from preparation to success."}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {featureItems.map((f, i) => (
                  <div key={i} className="bg-white rounded-2xl p-6 border border-border/50 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 group">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${FEATURE_COLORS[f.color] || FEATURE_COLORS.blue} flex items-center justify-center text-white mb-5 group-hover:scale-110 transition-transform text-2xl`}>
                      {f.icon}
                    </div>
                    <h3 className="font-bold text-[#0F172A] text-lg mb-2">{f.title}</h3>
                    <p className="text-[#64748B] text-sm leading-relaxed">{f.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Categories */}
      <section className="py-20 bg-muted/30 reveal-section">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-bold mb-2">Explore Categories</h2>
              <p className="text-muted-foreground">Find the perfect course for your goal</p>
            </div>
            <Link href="/courses">
              <Button variant="ghost" className="hidden sm:flex group">
                View All <ChevronRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {categories.map((cat: any, i: number) => (
              <Link key={i} href={`/courses?category=${cat.name}`}>
                <div className="bg-background border border-border/50 hover:border-primary/50 hover:shadow-md hover:shadow-primary/10 rounded-2xl p-6 transition-all cursor-pointer group text-center flex flex-col items-center">
                  <div className="text-4xl mb-4 group-hover:scale-110 transition-transform">{cat.icon}</div>
                  <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{cat.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{cat.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Live Now Section */}
      {liveNow.length > 0 && (
        <section className="py-16 bg-gradient-to-b from-background to-muted/20 reveal-section">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 bg-red-500 text-white px-3 py-1.5 rounded-full text-sm font-bold animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-white" />
                  LIVE
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold">Live Now</h2>
                  <p className="text-muted-foreground text-sm mt-0.5">Join live sessions in progress</p>
                </div>
              </div>
              <span className="text-muted-foreground text-sm hidden sm:block">{liveNow.length} session{liveNow.length !== 1 ? "s" : ""} live</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {liveNow.map(ls => (
                <div
                  key={ls.id}
                  onClick={() => isLoggedIn ? navigate(`/live/${ls.id}`) : requireLogin(`/live/${ls.id}`)}
                  className="group bg-card border border-red-500/20 rounded-2xl overflow-hidden hover:border-red-500/50 hover:shadow-lg hover:shadow-red-500/10 transition-all cursor-pointer"
                >
                  <div className="relative h-44 bg-gradient-to-br from-red-950/80 to-background overflow-hidden">
                    {ls.thumbnail ? (
                      <img src={ls.thumbnail} alt={ls.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Radio className="w-14 h-14 text-red-500/50" />
                      </div>
                    )}
                    {ls.thumbnail && <div className="absolute inset-0 bg-black/30" />}
                    {!isLoggedIn && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                        <div className="w-12 h-12 rounded-full bg-black/60 border border-white/20 flex items-center justify-center">
                          <Lock className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-red-500 text-white px-2.5 py-1 rounded-full text-xs font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      LIVE
                    </div>
                    <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-black/60 text-white px-2 py-1 rounded-full text-xs">
                      <Users className="w-3 h-3" />
                      {ls.viewerCount}
                    </div>
                  </div>
                  <div className="p-4">
                    {ls.subject && (
                      <span className="text-xs font-semibold text-red-500 uppercase tracking-wide">{ls.subject}</span>
                    )}
                    <h3 className="font-semibold text-foreground mt-1 line-clamp-2 leading-snug">{ls.title}</h3>
                    {ls.educatorName && (
                      <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {ls.educatorName}
                      </p>
                    )}
                    <div className="mt-3 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-red-400 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                        Streaming now
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Sessions Section */}
      {upcomingSessions.length > 0 && (
        <section className="py-16 border-t bg-muted/10 reveal-section">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                  <span className="animate-pulse inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-500">
                    <span className="w-2.5 h-2.5 rounded-full bg-white" />
                  </span>
                  Upcoming Live Classes
                </h2>
                <p className="text-muted-foreground text-sm mt-1">Set a reminder — don't miss these sessions</p>
              </div>
              <span className="text-muted-foreground text-sm hidden sm:block">{upcomingSessions.length} scheduled</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {upcomingSessions.map(ls => (
                <div
                  key={ls.id}
                  onClick={() => isLoggedIn ? navigate(`/live/${ls.id}`) : requireLogin(`/live/${ls.id}`)}
                  className="group bg-card border border-border rounded-2xl overflow-hidden hover:border-blue-400/40 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="relative h-44 bg-gradient-to-br from-blue-950/40 to-muted overflow-hidden">
                    {ls.thumbnail ? (
                      <img src={ls.thumbnail} alt={ls.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <PlayCircle className="w-14 h-14 text-blue-400/40" />
                      </div>
                    )}
                    {ls.thumbnail && <div className="absolute inset-0 bg-black/20" />}
                    {!isLoggedIn && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                        <div className="w-12 h-12 rounded-full bg-black/60 border border-white/20 flex items-center justify-center">
                          <Lock className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 bg-blue-900/80 text-blue-200 px-2.5 py-1 rounded-full text-xs font-bold">
                      UPCOMING
                    </div>
                  </div>
                  <div className="p-4">
                    {ls.subject && (
                      <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">{ls.subject}</span>
                    )}
                    <h3 className="font-semibold text-foreground mt-1 line-clamp-2 leading-snug">{ls.title}</h3>
                    {ls.educatorName && (
                      <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {ls.educatorName}
                      </p>
                    )}
                    {ls.scheduledAt && (
                      <p className="text-xs text-blue-400 font-semibold mt-2">
                        🕐 {new Date(ls.scheduledAt).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Courses */}
      <section className="py-20 reveal-section">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-bold mb-2">{config.featuredTitle || "Featured Courses"}</h2>
              <p className="text-muted-foreground">Learn from the best to be the best</p>
            </div>
            <Link href="/courses">
              <Button variant="ghost" className="hidden sm:flex group">
                All Courses <ChevronRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {coursesLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex flex-col space-y-3">
                  <Skeleton className="h-[200px] w-full rounded-xl" />
                  <Skeleton className="h-4 w-[250px]" />
                  <Skeleton className="h-4 w-[200px]" />
                  <div className="flex gap-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                </div>
              ))
            ) : coursesData?.courses && coursesData.courses.length > 0 ? (
              coursesData.courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))
            ) : (
              <div className="col-span-full py-12 text-center border rounded-xl border-dashed">
                <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-foreground mb-1">No courses found</h3>
                <p className="text-muted-foreground">Check back later for new courses.</p>
              </div>
            )}
          </div>
          
          <div className="mt-8 sm:hidden">
            <Link href="/courses">
              <Button variant="outline" className="w-full">
                View All Courses
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Recorded Lectures Section */}
      {recordings.length > 0 && (
        <section className="py-16 border-t bg-muted/10 reveal-section">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                  <span>🎥</span> Recorded Lectures
                </h2>
                <p className="text-muted-foreground text-sm mt-1">Watch anytime — never miss a class</p>
              </div>
              <span className="text-muted-foreground text-sm hidden sm:block">{recordings.length} recording{recordings.length !== 1 ? "s" : ""}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {recordings.map(rec => (
                <div
                  key={rec.id}
                  onClick={() => isLoggedIn ? navigate(`/recordings?id=${rec.id}`) : requireLogin(`/recordings?id=${rec.id}`)}
                  className="group bg-card border border-border rounded-2xl overflow-hidden hover:border-purple-400/40 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="relative h-40 bg-gradient-to-br from-purple-950/40 to-muted overflow-hidden flex items-center justify-center">
                    {rec.thumbnail ? (
                      <img src={rec.thumbnail} alt={rec.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80" />
                    ) : (
                      <PlayCircle className="w-14 h-14 text-purple-400/40" />
                    )}
                    {rec.thumbnail && <div className="absolute inset-0 bg-black/30" />}
                    {!isLoggedIn && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                        <div className="w-12 h-12 rounded-full bg-black/60 border border-white/20 flex items-center justify-center">
                          <Lock className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 bg-purple-900/80 text-purple-200 px-2.5 py-1 rounded-full text-xs font-bold">
                      RECORDED
                    </div>
                    {rec.duration > 0 && (
                      <div className="absolute bottom-3 right-3 bg-black/70 text-white px-2 py-0.5 rounded text-xs font-medium">
                        {Math.floor(rec.duration / 60)}:{String(rec.duration % 60).padStart(2, "0")}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-foreground line-clamp-2 leading-snug">{rec.title}</h3>
                    {rec.educatorName && (
                      <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5" />
                        {rec.educatorName}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground mt-2">
                      {new Date(rec.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Educators Section */}
      {(educatorsLoading || educators.length > 0) && (
        <section className="py-20 bg-muted/30 border-y reveal-section">
          <div className="container mx-auto px-4">
            <div className="flex justify-between items-end mb-10">
              <div>
                <h2 className="text-3xl font-bold mb-2">{config.educatorsTitle || "Our Best Educators"}</h2>
                <p className="text-muted-foreground">India's top educators, handpicked for you</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {educatorsLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="rounded-2xl border border-border bg-card p-5 flex flex-col items-center gap-3">
                      <Skeleton className="w-20 h-20 rounded-full" />
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  ))
                : educators.map(edu => {
                    const fullName = `${edu.name}${edu.lastName ? " " + edu.lastName : ""}`;
                    const initials = `${edu.name[0] || ""}${edu.lastName?.[0] || ""}`.toUpperCase();
                    return (
                      <Link key={edu.id} href={`/educators/${edu.id}`}>
                        <div className="group rounded-2xl border border-border bg-card hover:border-primary/50 hover:shadow-md transition-all duration-200 p-5 flex flex-col items-center gap-3 cursor-pointer">
                          {/* Avatar */}
                          {edu.avatar ? (
                            <img
                              src={edu.avatar}
                              alt={fullName}
                              className="w-20 h-20 rounded-full object-cover border-2 border-border group-hover:border-primary/40 transition-colors"
                            />
                          ) : (
                            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-2xl border-2 border-border group-hover:border-primary/40 transition-colors">
                              {initials}
                            </div>
                          )}

                          {/* Name & subject */}
                          <div className="text-center">
                            <p className="font-semibold text-sm leading-tight group-hover:text-primary transition-colors">{fullName}</p>
                            {edu.subject && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{edu.subject}</p>
                            )}
                          </div>

                          {/* Followers */}
                          <div className="text-xs text-muted-foreground flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {edu.followersCount >= 1000
                              ? `${(edu.followersCount / 1000).toFixed(1)}k`
                              : edu.followersCount} followers
                          </div>

                          <span className="text-xs font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                            View Profile →
                          </span>
                        </div>
                      </Link>
                    );
                  })}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose / Features */}
      {(() => {
        const wc = config.whyChoose || {
          title: "Why Choose Us?",
          subtitle: "We provide everything you need to succeed in your exams, designed by experts.",
          items: [
            { icon: "▶️", title: "Interactive Live Classes", description: "Engage with top educators in real-time, ask doubts, and learn dynamically." },
            { icon: "📖", title: "Structured Study Material", description: "Comprehensive notes, mind maps, and practice questions for every topic." },
            { icon: "🏆", title: "All-India Mock Tests", description: "Benchmark your performance with thousands of students nationwide." },
          ],
        };
        const items = wc.items || [];
        if (items.length === 0) return null;
        const cols = items.length === 1 ? "md:grid-cols-1" : items.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3";
        return (
          <section className="py-20 bg-primary text-primary-foreground">
            <div className="container mx-auto px-4">
              <div className="text-center max-w-2xl mx-auto mb-16">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">{wc.title || "Why Choose Us?"}</h2>
                {wc.subtitle && <p className="text-primary-foreground/80 text-lg">{wc.subtitle}</p>}
              </div>
              <div className={`grid grid-cols-1 ${cols} gap-12 text-center`}>
                {items.map((item: any, i: number) => (
                  <div key={i}>
                    <div className="bg-primary-foreground/10 h-20 w-20 rounded-full flex items-center justify-center mx-auto mb-6">
                      <span className="text-3xl">{item.icon}</span>
                    </div>
                    <h3 className="text-xl font-bold mb-3">{item.title}</h3>
                    <p className="text-primary-foreground/80">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Testimonials Carousel */}
      <section className="py-24 bg-background reveal-section">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4">Student Success Stories</h2>
            <p className="text-muted-foreground">Join thousands of students who achieved their dreams with us.</p>
          </div>

          {/* 4-card page carousel — each slide shows all 4 at once */}
          <div className="overflow-hidden">
            <div
              className="flex"
              style={{
                transform: `translateX(-${carouselIdx * 100}%)`,
                transition: carouselAnim ? "transform 0.75s cubic-bezier(0.4,0,0.2,1)" : "none",
              }}
            >
              {carouselPages.map((page: any[], pi: number) => (
                <div key={pi} className="min-w-full flex-none grid grid-cols-4 gap-4">
                  {page.map((t: any, i: number) => {
                    const quote = t.text || t.quote || "";
                    const role = t.role || t.exam || "";
                    const avatarUrl = t.avatar && t.avatar.startsWith("http") ? t.avatar : null;
                    const initial = (t.name?.[0] ?? "?").toUpperCase();
                    const rating = typeof t.rating === "number" ? t.rating : 5;
                    return (
                      <div key={i} className="bg-card border border-border/50 p-6 rounded-2xl shadow-sm flex flex-col">
                        <div className="flex gap-0.5 mb-3">
                          {Array.from({ length: 5 }).map((_, si) => (
                            <Star key={si} className={`h-4 w-4 ${si < rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/20 fill-muted-foreground/10"}`} />
                          ))}
                        </div>
                        <p className="text-muted-foreground italic text-sm leading-relaxed flex-1 line-clamp-4 mb-5">"{quote}"</p>
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                            {avatarUrl
                              ? <img src={avatarUrl} alt={t.name} className="w-full h-full object-cover" />
                              : initial}
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm text-foreground">{t.name}</h4>
                            <p className="text-xs text-primary font-medium">{role}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Dot indicators — one per page */}
          {pages.length > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {pages.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCarouselAnim(true);
                    carouselIdxRef.current = i;
                    setCarouselIdx(i);
                  }}
                  className={`h-2 rounded-full transition-all duration-300 ${i === carouselIdx % pages.length ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30"}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>
      
      {/* CTA */}
      {(() => {
        const cta = config.ctaSection;
        if (cta && cta.visible === false) return null;
        const title = cta?.title || "Ready to start your journey?";
        const subtitle = cta?.subtitle || `Join ${platformName} today and get access to India's best educators.`;
        const btnText = cta?.buttonText || "Get Started Now";
        const btnLink = cta?.buttonLink || "/auth";
        return (
          <section className="py-24 reveal-section" style={{ background: "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)" }}>
            <div className="container mx-auto px-4 text-center max-w-3xl">
              <h2 className="text-3xl md:text-5xl font-bold mb-6 text-white">{title}</h2>
              <p className="text-xl mb-10 text-white/80">{subtitle}</p>
              <Link href={isLoggedIn ? "/dashboard" : btnLink}>
                <Button size="lg" className="h-14 px-10 text-lg bg-white text-[#2563EB] hover:bg-white/90 font-bold shadow-xl hover:-translate-y-1 transition-all">
                  {isLoggedIn ? "Go to Dashboard" : btnText}
                </Button>
              </Link>
            </div>
          </section>
        );
      })()}

      {/* Login Required Modal */}
      {showLoginPrompt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm px-4"
          onClick={() => setShowLoginPrompt(false)}
        >
          <div
            className="bg-card border border-border rounded-2xl p-6 max-w-xs w-full text-center shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-base font-bold text-foreground mb-2">Login First</h3>
            <p className="text-sm text-muted-foreground mb-5">
              Please log in to your student account to access live classes and recorded lectures.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => navigate("/auth")}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-semibold py-2.5 rounded-lg hover:bg-primary/90 transition-colors"
              >
                <LogIn className="h-4 w-4" /> Log In
              </button>
              <button
                onClick={() => setShowLoginPrompt(false)}
                className="w-full text-sm text-muted-foreground py-2 hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
