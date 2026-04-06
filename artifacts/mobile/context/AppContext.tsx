import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Alert, AppState as RNAppState } from "react-native";
import { router } from "expo-router";
import { apiFetch, API_BASE } from "@/lib/api";

export type UserRole = "student" | "educator" | "admin";

export interface User {
  id: string;
  name: string;
  lastName?: string;
  email: string;
  mobile?: string;
  address?: string;
  role: UserRole;
  avatar?: string;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate?: string;
  enrolledCourses: string[];
  bookmarks: string[];
  completedLessons: string[];
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  category: string;
  thumbnail?: string;
  rating: number;
  studentsCount: number;
  lessonsCount: number;
  duration: string;
  price: number;
  isFree: boolean;
  isPremium: boolean;
  tags: string[];
  description: string;
  progress?: number;
  introVideoUrl?: string;
  reelsViewCount?: number;
  likesCount?: number;
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  duration: string;
  type: "video" | "reel" | "quiz" | "pdf";
  videoUrl?: string;
  isCompleted?: boolean;
  thumbnailUrl?: string;
  description?: string;
}

export interface MockTest {
  id: string;
  title: string;
  subject: string;
  questionCount: number;
  duration: number;
  difficulty: "easy" | "medium" | "hard";
  negativeMarking: boolean;
  maxScore: number;
  attemptedBy: number;
  avgScore: number;
}

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  subject?: string;
}

export interface TestResult {
  testId: string;
  score: number;
  maxScore: number;
  correctAnswers: number;
  incorrectAnswers: number;
  skipped: number;
  timeTaken: number;
  rank?: number;
  percentile?: number;
  date: string;
}

export interface RegisterData {
  name: string;
  lastName: string;
  email: string;
  mobile: string;
  password: string;
  role?: "student" | "educator";
  qualification?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface AppSettings {
  platformName: string;
  logoUrl: string;
  appIconUrl: string;
  splashScreenUrl: string;
  contactPhone: string;
  contactEmail: string;
  contactAddress: string;
  privacyPolicy: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  twitterUrl: string;
  whatsappNumber: string;
  telegramUrl: string;
  playStoreUrl: string;
  appStoreUrl: string;
  bannerEnabled: boolean;
  bannerBadge: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerCta: string;
  bannerGradientFrom: string;
  bannerGradientMid: string;
  bannerGradientTo: string;
  tabsConfig: string;
  tabFontWeight: string;
  appPrimaryColor: string;
  appBgColor: string;
  appCardColor: string;
  homeTagline: string;
  showReels: boolean;
  showLeaderboard: boolean;
  showAiDoubt: boolean;
  showStreak: boolean;
  showCategoryFilter: boolean;
  heroSections: string;
  pageConfigs: string;
  paymentGateways: string;
  websiteConfig: string;
  loginHeroTagline: string;
  loginHeroHeading: string;
  loginHeroSubheading: string;
  loginHeroImageUrl: string;
  loginHeroGradientFrom: string;
  loginHeroGradientTo: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  platformName: "ShikshaLok",
  logoUrl: "",
  appIconUrl: "",
  splashScreenUrl: "",
  contactPhone: "",
  contactEmail: "",
  contactAddress: "",
  privacyPolicy: "",
  facebookUrl: "",
  instagramUrl: "",
  youtubeUrl: "",
  twitterUrl: "",
  whatsappNumber: "",
  telegramUrl: "",
  playStoreUrl: "",
  appStoreUrl: "",
  bannerEnabled: true,
  bannerBadge: "Limited Time",
  bannerTitle: "Get Pro Access",
  bannerSubtitle: "at 50% Off",
  bannerCta: "Claim Offer",
  bannerGradientFrom: "#6C5CE7",
  bannerGradientMid: "#a855f7",
  bannerGradientTo: "#ec4899",
  tabsConfig: '[{"key":"index","label":"Home","icon":"🏠","visible":true},{"key":"courses","label":"Courses","icon":"📚","visible":true},{"key":"learn","label":"Learn","icon":"▶️","visible":true},{"key":"tests","label":"Tests","icon":"📝","visible":true},{"key":"profile","label":"Profile","icon":"👤","visible":true}]',
  tabFontWeight: "normal",
  appPrimaryColor: "#7B61FF",
  appBgColor: "#08080f",
  appCardColor: "#11111e",
  homeTagline: "Your learning journey",
  showReels: true,
  showLeaderboard: true,
  showAiDoubt: true,
  showStreak: true,
  showCategoryFilter: true,
  heroSections: '[{"id":"1","enabled":true,"type":"gradient","badge":"LIMITED TIME","title":"Get Pro Access","subtitle":"at 50% Off","cta":"Claim Offer","gradientFrom":"#6C5CE7","gradientMid":"#a855f7","gradientTo":"#ec4899","imageUrl":""}]',
  pageConfigs: '{"courses":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"All Courses","heroSubtitle":"","heroBadge":"","heroCta":"","heroGradientFrom":"#6C5CE7","heroGradientTo":"#a855f7","heroImageUrl":""},"learn":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"","heroSubtitle":"","heroBadge":"","heroCta":"","heroGradientFrom":"#0984e3","heroGradientTo":"#6C5CE7","heroImageUrl":""},"tests":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"","heroSubtitle":"","heroBadge":"","heroCta":"","heroGradientFrom":"#00b894","heroGradientTo":"#0984e3","heroImageUrl":""},"profile":{"bgColor":"","textColor":"","heroEnabled":false,"heroTitle":"","heroSubtitle":"","heroBadge":"","heroCta":"","heroGradientFrom":"#e17055","heroGradientTo":"#d63031","heroImageUrl":""}}',
  paymentGateways: '[{"id":"razorpay","name":"Razorpay","enabled":false,"displayName":"Pay with Razorpay","keyId":"","keySecret":""},{"id":"phonepay","name":"PhonePe","enabled":false,"displayName":"Pay with PhonePe","keyId":"","keySecret":""},{"id":"paytm","name":"Paytm","enabled":false,"displayName":"Pay with Paytm","keyId":"","keySecret":""},{"id":"stripe","name":"Stripe","enabled":false,"displayName":"Pay with Stripe","keyId":"","keySecret":""}]',
  websiteConfig: '{"testimonials":[{"id":"1","name":"Rahul Sharma","role":"IAS Officer 2023","text":"Amazing platform! Cleared UPSC in first attempt with ShikshaLok.","avatar":"","rating":5},{"id":"2","name":"Priya Mehta","role":"IIT Delhi Student","text":"Best JEE preparation platform I have ever used. Highly recommended!","avatar":"","rating":5},{"id":"3","name":"Amit Singh","role":"SSC CGL Selected","text":"ShikshaLok made SSC preparation easy and effective for me.","avatar":"","rating":5}]}',
  loginHeroTagline: "Learn, Grow, Succeed",
  loginHeroHeading: "Welcome back",
  loginHeroSubheading: "Sign in to continue learning",
  loginHeroImageUrl: "",
  loginHeroGradientFrom: "#7B61FF",
  loginHeroGradientTo: "#9B8DFF",
};

export interface EducatorNotification {
  id: string;
  educator: string;
  courseTitle: string;
  courseId: string;
  at: number;
}

export interface EducatorInfo {
  id: string;
  name: string;
  lastName: string;
  subject: string;
  avatar: string | null;
  followersCount: number;
}

interface AppState {
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  darkMode: boolean;
  courses: Course[];
  recentCourses: Course[];
  recommendedCourses: Course[];
  featuredCourses: Course[];
  dailyGoal: number;
  dailyProgress: number;
  notifications: number;
  coursesLoading: boolean;
  appSettings: AppSettings;
  settingsLoaded: boolean;
  followedEducators: string[];
  educatorNotifications: EducatorNotification[];
  educatorFollowersMap: Record<string, number>;
  educatorsList: EducatorInfo[];
}

interface AppContextType extends AppState {
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (data: RegisterData) => Promise<{ ok: boolean; error?: string }>;
  loginAsGuest: () => Promise<void>;
  logout: () => Promise<void>;
  toggleDarkMode: () => void;
  addXP: (amount: number) => void;
  toggleBookmark: (courseId: string) => void;
  markLessonComplete: (lessonId: string) => void;
  updateDailyProgress: (minutes: number) => void;
  enrollCourse: (courseId: string) => void;
  refreshCourses: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  followEducator: (name: string) => void;
  unfollowEducator: (name: string) => void;
  isFollowing: (name: string) => boolean;
  dismissEducatorNotification: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

interface ApiCourse {
  id: string;
  title: string;
  instructor: string;
  category: string;
  rating: number;
  studentsCount: number;
  lessonsCount: number;
  duration: string;
  price: number;
  isFree: boolean;
  isPremium: boolean;
  tags: string[];
  description: string;
  status: string;
  createdAt: string;
  revenue: number;
  thumbnailUrl?: string;
  introVideoUrl?: string | null;
  reelsViewCount?: number;
  likesCount?: number;
}

interface ApiCoursesResponse {
  courses: ApiCourse[];
  total: number;
  page: number;
  limit: number;
}

function mapApiCourse(c: ApiCourse): Course {
  return {
    id: c.id,
    title: c.title,
    instructor: c.instructor,
    category: c.category,
    rating: c.rating,
    studentsCount: c.studentsCount,
    lessonsCount: c.lessonsCount,
    duration: c.duration,
    price: c.price,
    isFree: c.isFree,
    isPremium: c.isPremium,
    tags: c.tags,
    description: c.description,
    thumbnail: c.thumbnailUrl ?? undefined,
    introVideoUrl: c.introVideoUrl ?? undefined,
    reelsViewCount: c.reelsViewCount ?? 0,
    likesCount: c.likesCount ?? 0,
  };
}

const FALLBACK_COURSES: Course[] = [
  {
    id: "1",
    title: "Complete Mathematics for JEE 2025",
    instructor: "Dr. Priya Sharma",
    category: "Mathematics",
    rating: 4.9,
    studentsCount: 45200,
    lessonsCount: 180,
    duration: "120h",
    price: 2999,
    isFree: false,
    isPremium: true,
    tags: ["JEE", "Mathematics", "Calculus"],
    description: "Master all JEE Mathematics topics with 1000+ practice problems",
    progress: 35,
  },
  {
    id: "2",
    title: "Physics Masterclass - NEET & JEE",
    instructor: "Rahul Verma",
    category: "Physics",
    rating: 4.8,
    studentsCount: 38100,
    lessonsCount: 156,
    duration: "98h",
    price: 0,
    isFree: true,
    isPremium: false,
    tags: ["NEET", "JEE", "Physics"],
    description: "Comprehensive physics course covering mechanics, electromagnetism & modern physics",
    progress: 12,
  },
  {
    id: "3",
    title: "Chemistry Crash Course for NEET",
    instructor: "Dr. Anita Kumar",
    category: "Chemistry",
    rating: 4.7,
    studentsCount: 29400,
    lessonsCount: 120,
    duration: "75h",
    price: 1999,
    isFree: false,
    isPremium: true,
    tags: ["NEET", "Chemistry", "Organic"],
    description: "Focus on organic, inorganic and physical chemistry with shortcuts",
  },
  {
    id: "4",
    title: "English Grammar & Writing Skills",
    instructor: "Prof. S. Mehta",
    category: "English",
    rating: 4.6,
    studentsCount: 15600,
    lessonsCount: 80,
    duration: "42h",
    price: 0,
    isFree: true,
    isPremium: false,
    tags: ["English", "Grammar", "Writing"],
    description: "Build strong grammar foundation and writing skills",
    progress: 68,
  },
  {
    id: "5",
    title: "Data Structures & Algorithms",
    instructor: "Arjun Patel",
    category: "Computer Science",
    rating: 4.9,
    studentsCount: 62800,
    lessonsCount: 200,
    duration: "150h",
    price: 3499,
    isFree: false,
    isPremium: true,
    tags: ["DSA", "Coding", "Placement"],
    description: "Complete DSA course for tech interviews and competitive programming",
  },
  {
    id: "6",
    title: "Biology for NEET - Complete Guide",
    instructor: "Dr. Meera Singh",
    category: "Biology",
    rating: 4.8,
    studentsCount: 41200,
    lessonsCount: 165,
    duration: "110h",
    price: 2499,
    isFree: false,
    isPremium: false,
    tags: ["NEET", "Biology", "Botany"],
    description: "Detailed biology course covering all NEET syllabus topics",
  },
];

const MOCK_USER: User = {
  id: "user_1",
  name: "Aryan Gupta",
  email: "aryan@example.com",
  role: "student",
  xp: 2850,
  level: 12,
  streakDays: 7,
  lastActiveDate: new Date().toISOString().split("T")[0],
  enrolledCourses: ["1", "2", "4"],
  bookmarks: ["3", "5"],
  completedLessons: ["l1", "l2", "l3", "l4", "l5"],
};

const POLL_INTERVAL_MS = 5_000;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    user: null,
    isLoggedIn: false,
    isLoading: true,
    darkMode: false,
    courses: FALLBACK_COURSES,
    recentCourses: FALLBACK_COURSES.slice(0, 3),
    recommendedCourses: FALLBACK_COURSES.slice(2, 5),
    featuredCourses: FALLBACK_COURSES.filter((c) => c.isPremium).slice(0, 3),
    dailyGoal: 60,
    dailyProgress: 25,
    notifications: 3,
    coursesLoading: false,
    appSettings: DEFAULT_SETTINGS,
    settingsLoaded: false,
    followedEducators: [],
    educatorNotifications: [],
    educatorFollowersMap: {},
    educatorsList: [],
  });

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMounted = useRef(true);
  const knownCourseIds = useRef(new Set<string>());
  const followedRef = useRef<string[]>([]);

  const applyCoursesToState = useCallback((courses: Course[]) => {
    if (!isMounted.current || courses.length === 0) return;
    const newNotifications: EducatorNotification[] = [];
    const firstLoad = knownCourseIds.current.size === 0;
    courses.forEach((c) => {
      if (!knownCourseIds.current.has(c.id)) {
        knownCourseIds.current.add(c.id);
        if (!firstLoad && followedRef.current.includes(c.instructor)) {
          newNotifications.push({
            id: `notif-${c.id}-${Date.now()}`,
            educator: c.instructor,
            courseTitle: c.title,
            courseId: c.id,
            at: Date.now(),
          });
        }
      }
    });
    setState((prev) => ({
      ...prev,
      courses,
      recentCourses: courses.slice(0, 3),
      recommendedCourses: courses.slice(2, Math.min(5, courses.length)),
      featuredCourses: courses.filter((c) => c.isPremium).slice(0, 3),
      coursesLoading: false,
      educatorNotifications: newNotifications.length > 0
        ? [...prev.educatorNotifications, ...newNotifications]
        : prev.educatorNotifications,
    }));
  }, []);

  const fetchEducatorFollowerCounts = useCallback(async () => {
    try {
      const data = await apiFetch<{ educators: Array<{
        id: string; name: string; lastName: string; subject: string;
        avatar: string | null; followersCount: number;
      }> }>("/api/educators?limit=200&hidden=false");
      const map: Record<string, number> = {};
      const list: EducatorInfo[] = [];
      for (const edu of data.educators) {
        if (edu.name) {
          map[edu.name] = edu.followersCount ?? 0;
          list.push({
            id: edu.id,
            name: edu.name,
            lastName: edu.lastName ?? "",
            subject: edu.subject ?? "",
            avatar: edu.avatar ?? null,
            followersCount: edu.followersCount ?? 0,
          });
        }
      }
      setState((prev) => ({ ...prev, educatorFollowersMap: { ...prev.educatorFollowersMap, ...map }, educatorsList: list }));
    } catch {
      // silently ignore
    }
  }, []);

  const fetchCourses = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setState((prev) => ({ ...prev, coursesLoading: true }));
    }
    try {
      const data = await apiFetch<ApiCoursesResponse>("/api/courses?limit=100");
      const mapped = data.courses.map(mapApiCourse);
      applyCoursesToState(mapped);
    } catch {
      if (showLoading) {
        setState((prev) => ({ ...prev, coursesLoading: false }));
      }
    }
  }, [applyCoursesToState]);

  const refreshCourses = useCallback(async () => {
    await fetchCourses(true);
  }, [fetchCourses]);

  const buildSettingsFromRaw = (raw: Record<string, unknown>): AppSettings => {
    const b = (key: string, fallback: boolean): boolean =>
      typeof raw[key] === "boolean" ? (raw[key] as boolean) : fallback;
    const s = (key: string, fallback: string): string =>
      typeof raw[key] === "string" && (raw[key] as string).length > 0 ? (raw[key] as string) : fallback;
    return {
      platformName: s("platformName", DEFAULT_SETTINGS.platformName),
      logoUrl: raw["logoUrl"] as string ?? DEFAULT_SETTINGS.logoUrl,
      appIconUrl: raw["appIconUrl"] as string ?? DEFAULT_SETTINGS.appIconUrl,
      splashScreenUrl: raw["splashScreenUrl"] as string ?? DEFAULT_SETTINGS.splashScreenUrl,
      contactPhone: raw["contactPhone"] as string ?? DEFAULT_SETTINGS.contactPhone,
      contactEmail: raw["contactEmail"] as string ?? DEFAULT_SETTINGS.contactEmail,
      contactAddress: raw["contactAddress"] as string ?? DEFAULT_SETTINGS.contactAddress,
      privacyPolicy: raw["privacyPolicy"] as string ?? DEFAULT_SETTINGS.privacyPolicy,
      facebookUrl: raw["facebookUrl"] as string ?? DEFAULT_SETTINGS.facebookUrl,
      instagramUrl: raw["instagramUrl"] as string ?? DEFAULT_SETTINGS.instagramUrl,
      youtubeUrl: raw["youtubeUrl"] as string ?? DEFAULT_SETTINGS.youtubeUrl,
      twitterUrl: raw["twitterUrl"] as string ?? DEFAULT_SETTINGS.twitterUrl,
      whatsappNumber: raw["whatsappNumber"] as string ?? DEFAULT_SETTINGS.whatsappNumber,
      telegramUrl: raw["telegramUrl"] as string ?? DEFAULT_SETTINGS.telegramUrl,
      playStoreUrl: raw["playStoreUrl"] as string ?? DEFAULT_SETTINGS.playStoreUrl,
      appStoreUrl: raw["appStoreUrl"] as string ?? DEFAULT_SETTINGS.appStoreUrl,
      bannerEnabled: b("bannerEnabled", DEFAULT_SETTINGS.bannerEnabled),
      bannerBadge: s("bannerBadge", DEFAULT_SETTINGS.bannerBadge),
      bannerTitle: s("bannerTitle", DEFAULT_SETTINGS.bannerTitle),
      bannerSubtitle: s("bannerSubtitle", DEFAULT_SETTINGS.bannerSubtitle),
      bannerCta: s("bannerCta", DEFAULT_SETTINGS.bannerCta),
      bannerGradientFrom: s("bannerGradientFrom", DEFAULT_SETTINGS.bannerGradientFrom),
      bannerGradientMid: s("bannerGradientMid", DEFAULT_SETTINGS.bannerGradientMid),
      bannerGradientTo: s("bannerGradientTo", DEFAULT_SETTINGS.bannerGradientTo),
      tabsConfig: s("tabsConfig", DEFAULT_SETTINGS.tabsConfig),
      appPrimaryColor: s("appPrimaryColor", DEFAULT_SETTINGS.appPrimaryColor),
      appBgColor: s("appBgColor", DEFAULT_SETTINGS.appBgColor),
      appCardColor: s("appCardColor", DEFAULT_SETTINGS.appCardColor),
      homeTagline: s("homeTagline", DEFAULT_SETTINGS.homeTagline),
      showReels: b("showReels", DEFAULT_SETTINGS.showReels),
      showLeaderboard: b("showLeaderboard", DEFAULT_SETTINGS.showLeaderboard),
      showAiDoubt: b("showAiDoubt", DEFAULT_SETTINGS.showAiDoubt),
      showStreak: b("showStreak", DEFAULT_SETTINGS.showStreak),
      showCategoryFilter: b("showCategoryFilter", DEFAULT_SETTINGS.showCategoryFilter),
      heroSections: s("heroSections", DEFAULT_SETTINGS.heroSections),
      pageConfigs: s("pageConfigs", DEFAULT_SETTINGS.pageConfigs),
      paymentGateways: s("paymentGateways", DEFAULT_SETTINGS.paymentGateways),
      tabFontWeight: s("tabFontWeight", DEFAULT_SETTINGS.tabFontWeight),
      websiteConfig: typeof raw["websiteConfig"] === "string" && raw["websiteConfig"].length > 0
        ? raw["websiteConfig"] as string
        : DEFAULT_SETTINGS.websiteConfig,
      loginHeroTagline: s("loginHeroTagline", DEFAULT_SETTINGS.loginHeroTagline),
      loginHeroHeading: s("loginHeroHeading", DEFAULT_SETTINGS.loginHeroHeading),
      loginHeroSubheading: s("loginHeroSubheading", DEFAULT_SETTINGS.loginHeroSubheading),
      loginHeroImageUrl: (raw["loginHeroImageUrl"] as string) ?? DEFAULT_SETTINGS.loginHeroImageUrl,
      loginHeroGradientFrom: s("loginHeroGradientFrom", DEFAULT_SETTINGS.loginHeroGradientFrom),
      loginHeroGradientTo: s("loginHeroGradientTo", DEFAULT_SETTINGS.loginHeroGradientTo),
    };
  };

  const fetchSettings = useCallback(async () => {
    try {
      const data = await apiFetch<Record<string, unknown>>("/api/settings");
      if (!isMounted.current) return;
      const appSettings = buildSettingsFromRaw(data);
      // Persist to AsyncStorage so next launch loads instantly
      AsyncStorage.setItem("appSettings", JSON.stringify(appSettings)).catch(() => {});
      setState((prev) => ({ ...prev, appSettings, settingsLoaded: true }));
    } catch {
      /* keep cached/defaults */
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    await fetchSettings();
  }, [fetchSettings]);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    setState((prev) => {
      if (!prev.user) return prev;
      const updated = { ...prev.user, ...updates };
      AsyncStorage.setItem("user", JSON.stringify(updated)).catch(() => {});
      return { ...prev, user: updated };
    });
  }, []);

  useEffect(() => {
    isMounted.current = true;

    const syncUserFromApi = async (userId: string) => {
      try {
        // Fetch user profile + enrollments in parallel
        const [userRes, enrollRes] = await Promise.all([
          fetch(`${API_BASE}/api/users/${userId}`),
          fetch(`${API_BASE}/api/enrollments?userId=${userId}`),
        ]);
        if (!isMounted.current) return;

        const apiUser = userRes.ok
          ? (await userRes.json() as Partial<User> & { lastName?: string; mobile?: string; address?: string })
          : {};

        // Build enrolled course IDs from the real DB enrollments
        let enrolledCourses: string[] | undefined;
        if (enrollRes.ok) {
          const enrollData = await enrollRes.json() as { enrollments: Array<{ courseId: number }> };
          enrolledCourses = enrollData.enrollments.map((e) => String(e.courseId));
        }

        setState((prev) => {
          if (!prev.user) return prev;
          const merged: User = {
            ...prev.user,
            name: apiUser.name ?? prev.user.name,
            lastName: apiUser.lastName ?? prev.user.lastName,
            email: apiUser.email ?? prev.user.email,
            mobile: apiUser.mobile ?? prev.user.mobile,
            address: apiUser.address ?? prev.user.address,
            avatar: (apiUser.avatar as string | null | undefined) ?? prev.user.avatar,
            xp: apiUser.xp ?? prev.user.xp,
            level: apiUser.level ?? prev.user.level,
            streakDays: apiUser.streakDays ?? prev.user.streakDays,
            // Always use DB enrollments if we got them — they include web-enrolled courses
            enrolledCourses: enrolledCourses ?? prev.user.enrolledCourses,
          };
          AsyncStorage.setItem("user", JSON.stringify(merged)).catch(() => {});
          return { ...prev, user: merged };
        });
      } catch { /* ignore network errors */ }
    };

    const loadUser = async () => {
      try {
        const [savedUser, savedDarkMode, savedSettings] = await Promise.all([
          AsyncStorage.getItem("user"),
          AsyncStorage.getItem("darkMode"),
          AsyncStorage.getItem("appSettings"),
        ]);
        let parsedUser: User | null = null;
        setState((prev) => {
          const next: typeof prev = {
            ...prev,
            isLoading: false,
            darkMode: savedDarkMode === "true",
          };
          if (savedUser) {
            parsedUser = JSON.parse(savedUser) as User;
            next.user = parsedUser;
            next.isLoggedIn = true;
          }
          if (savedSettings) {
            try {
              const parsed = JSON.parse(savedSettings) as AppSettings;
              next.appSettings = { ...DEFAULT_SETTINGS, ...parsed };
              next.settingsLoaded = true;
            } catch { /* use defaults */ }
          }
          return next;
        });
        if (parsedUser && (parsedUser as User).id) {
          syncUserFromApi((parsedUser as User).id);
        }
      } catch {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    };
    loadUser();
    // Load persisted follow list
    AsyncStorage.getItem("followedEducators").then((val) => {
      if (val) {
        const list: string[] = JSON.parse(val);
        followedRef.current = list;
        setState((prev) => ({ ...prev, followedEducators: list }));
      }
    }).catch(() => {});
    fetchCourses(true);
    fetchSettings();
    fetchEducatorFollowerCounts();

    pollRef.current = setInterval(() => {
      fetchCourses(false);
      fetchSettings();
      fetchEducatorFollowerCounts();
    }, POLL_INTERVAL_MS);

    const sub = RNAppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        fetchCourses(false);
        fetchSettings();
        fetchEducatorFollowerCounts();
        setState((prev) => {
          if (prev.user?.id) syncUserFromApi(prev.user.id);
          return prev;
        });
      }
    });

    return () => {
      isMounted.current = false;
      if (pollRef.current) clearInterval(pollRef.current);
      sub.remove();
    };
  }, [fetchCourses, fetchEducatorFollowerCounts]);

  const login = useCallback(async (email: string, password: string): Promise<{ ok: boolean; error?: string; requireEmailOtp?: boolean; requireMobileOtp?: boolean; otpPending?: boolean; userId?: string; userEmail?: string; userMobile?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json() as Record<string, unknown>;
      if (!res.ok) {
        return { ok: false, error: (data.error as string) ?? "Login failed. Please try again." };
      }

      const requireEmailOtp = Boolean(data.requireEmailOtp);
      const requireMobileOtp = Boolean(data.requireMobileOtp);
      const otpPending = Boolean(data.otpPending);

      if (otpPending) {
        return {
          ok: true,
          requireEmailOtp,
          requireMobileOtp,
          otpPending: true,
          userId: String(data.id),
          userEmail: String(data.email),
          userMobile: String(data.mobile ?? ""),
        };
      }

      const user: User = {
        id: String(data.id),
        name: String(data.name),
        lastName: (data.lastName as string | undefined) || undefined,
        email: String(data.email),
        mobile: (data.mobile as string | undefined) || undefined,
        address: (data.address as string | undefined) || undefined,
        role: (data.role as UserRole) ?? "student",
        avatar: (data.avatar as string | undefined),
        xp: Number(data.xp ?? 0),
        level: Number(data.level ?? 1),
        streakDays: Number(data.streakDays ?? 0),
        lastActiveDate: "",
        enrolledCourses: [],
        bookmarks: [],
        completedLessons: [],
      };
      await AsyncStorage.setItem("user", JSON.stringify(user));
      if (data.sessionToken && user.role === "student") {
        await AsyncStorage.setItem("sessionToken", String(data.sessionToken));
      }
      setState((prev) => ({ ...prev, user, isLoggedIn: true }));
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error. Please check your connection." };
    }
  }, []);

  const register = useCallback(async (data: RegisterData): Promise<{ ok: boolean; error?: string; requireEmailOtp?: boolean; requireMobileOtp?: boolean }> => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json() as Record<string, unknown>;
      if (!res.ok) {
        return { ok: false, error: (body.error as string) ?? "Registration failed. Please try again." };
      }
      const user: User = {
        id: String(body.id),
        name: String(body.name),
        email: String(body.email),
        role: (body.role as UserRole) ?? "student",
        avatar: undefined,
        xp: Number(body.xp ?? 0),
        level: Number(body.level ?? 1),
        streakDays: Number(body.streakDays ?? 0),
        lastActiveDate: "",
        enrolledCourses: [],
        bookmarks: [],
        completedLessons: [],
      };
      await AsyncStorage.setItem("user", JSON.stringify(user));
      if (body.sessionToken && user.role === "student") {
        await AsyncStorage.setItem("sessionToken", String(body.sessionToken));
      }
      setState((prev) => ({ ...prev, user, isLoggedIn: true }));
      return {
        ok: true,
        requireEmailOtp: Boolean(body.requireEmailOtp),
        requireMobileOtp: Boolean(body.requireMobileOtp),
      };
    } catch {
      return { ok: false, error: "Network error. Please check your connection." };
    }
  }, []);

  const loginAsGuest = useCallback(async () => {
    const guest: User = {
      ...MOCK_USER,
      id: "guest",
      name: "Guest User",
      email: "guest@example.com",
      xp: 0,
      level: 1,
      streakDays: 0,
      enrolledCourses: [],
      bookmarks: [],
      completedLessons: [],
    };
    await AsyncStorage.setItem("user", JSON.stringify(guest));
    setState((prev) => ({ ...prev, user: guest, isLoggedIn: true }));
  }, []);

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove(["user", "sessionToken"]);
    setState((prev) => ({ ...prev, user: null, isLoggedIn: false }));
  }, []);

  const toggleDarkMode = useCallback(() => {
    setState((prev) => {
      const newMode = !prev.darkMode;
      AsyncStorage.setItem("darkMode", String(newMode));
      return { ...prev, darkMode: newMode };
    });
  }, []);

  const addXP = useCallback((amount: number) => {
    setState((prev) => {
      if (!prev.user) return prev;
      const newXP = prev.user.xp + amount;
      const newLevel = Math.floor(newXP / 250) + 1;
      const updatedUser = { ...prev.user, xp: newXP, level: newLevel };
      AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      return { ...prev, user: updatedUser };
    });
  }, []);

  const toggleBookmark = useCallback((courseId: string) => {
    setState((prev) => {
      if (!prev.user) return prev;
      const bookmarks = prev.user.bookmarks.includes(courseId)
        ? prev.user.bookmarks.filter((id) => id !== courseId)
        : [...prev.user.bookmarks, courseId];
      const updatedUser = { ...prev.user, bookmarks };
      AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      return { ...prev, user: updatedUser };
    });
  }, []);

  const markLessonComplete = useCallback((lessonId: string) => {
    setState((prev) => {
      if (!prev.user) return prev;
      if (prev.user.completedLessons.includes(lessonId)) return prev;
      const completedLessons = [...prev.user.completedLessons, lessonId];
      const updatedUser = { ...prev.user, completedLessons };
      AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      return {
        ...prev,
        user: updatedUser,
        dailyProgress: Math.min(prev.dailyProgress + 8, prev.dailyGoal),
      };
    });
  }, []);

  const updateDailyProgress = useCallback((minutes: number) => {
    setState((prev) => ({
      ...prev,
      dailyProgress: Math.min(prev.dailyProgress + minutes, prev.dailyGoal),
    }));
  }, []);

  const followEducator = useCallback((name: string) => {
    // Optimistic update: immediately increment count so UI reflects it instantly
    setState((prev) => {
      if (prev.followedEducators.includes(name)) return prev;
      const list = [...prev.followedEducators, name];
      followedRef.current = list;
      AsyncStorage.setItem("followedEducators", JSON.stringify(list)).catch(() => {});
      const currentCount = prev.educatorFollowersMap[name] ?? 0;
      return {
        ...prev,
        followedEducators: list,
        educatorFollowersMap: { ...prev.educatorFollowersMap, [name]: currentCount + 1 },
      };
    });
    // Sync with server and reconcile with real count
    fetch(`${API_BASE}/api/educators/follow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })
      .then((r) => r.json())
      .then((data: { followersCount?: number }) => {
        if (typeof data.followersCount === "number") {
          const count = data.followersCount;
          setState((p) => ({
            ...p,
            educatorFollowersMap: { ...p.educatorFollowersMap, [name]: count },
          }));
        }
      })
      .catch(() => {});
  }, []);

  const unfollowEducator = useCallback((name: string) => {
    // Optimistic update: immediately decrement count so UI reflects it instantly
    setState((prev) => {
      const list = prev.followedEducators.filter((n) => n !== name);
      followedRef.current = list;
      AsyncStorage.setItem("followedEducators", JSON.stringify(list)).catch(() => {});
      const currentCount = prev.educatorFollowersMap[name] ?? 0;
      return {
        ...prev,
        followedEducators: list,
        educatorFollowersMap: { ...prev.educatorFollowersMap, [name]: Math.max(0, currentCount - 1) },
      };
    });
    // Sync with server and reconcile with real count
    fetch(`${API_BASE}/api/educators/unfollow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })
      .then((r) => r.json())
      .then((data: { followersCount?: number }) => {
        if (typeof data.followersCount === "number") {
          const count = data.followersCount;
          setState((p) => ({
            ...p,
            educatorFollowersMap: { ...p.educatorFollowersMap, [name]: count },
          }));
        }
      })
      .catch(() => {});
  }, []);

  const isFollowing = useCallback((name: string): boolean => {
    return followedRef.current.includes(name);
  }, []);

  const dismissEducatorNotification = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      educatorNotifications: prev.educatorNotifications.filter((n) => n.id !== id),
    }));
  }, []);

  const enrollCourse = useCallback((courseId: string) => {
    setState((prev) => {
      if (!prev.user) return prev;
      if (prev.user.enrolledCourses.includes(courseId)) return prev;
      const enrolledCourses = [...prev.user.enrolledCourses, courseId];
      const updatedUser = { ...prev.user, enrolledCourses };
      AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      fetch(`${API_BASE}/api/enrollments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: prev.user.id, courseId, amount: 0 }),
      }).catch(() => {});
      return { ...prev, user: updatedUser };
    });
  }, []);

  useEffect(() => {
    const POLL_MS = 10_000;
    const interval = setInterval(async () => {
      const currentUser = (await AsyncStorage.getItem("user").then((v) => v ? JSON.parse(v) as { id?: string; role?: string } : null));
      if (!currentUser?.id || currentUser?.role !== "student") return;
      const token = await AsyncStorage.getItem("sessionToken");
      if (!token) return;
      try {
        const res = await fetch(
          `${API_BASE}/api/auth/validate-session?userId=${encodeURIComponent(currentUser.id)}&token=${encodeURIComponent(token)}`
        );
        if (!res.ok) return;
        const data = await res.json() as { valid: boolean };
        if (!data.valid) {
          await AsyncStorage.multiRemove(["user", "sessionToken"]);
          setState((prev) => ({ ...prev, user: null, isLoggedIn: false }));
          router.replace("/login");
          Alert.alert(
            "Session Ended",
            "You have been signed in on another device. Please sign in again."
          );
        }
      } catch { /* ignore network errors */ }
    }, POLL_MS);
    return () => clearInterval(interval);
  }, []);

  return (
    <AppContext.Provider
      value={{
        ...state,
        login,
        register,
        loginAsGuest,
        logout,
        toggleDarkMode,
        addXP,
        toggleBookmark,
        markLessonComplete,
        updateDailyProgress,
        enrollCourse,
        refreshCourses,
        refreshSettings,
        updateUser,
        followEducator,
        unfollowEducator,
        isFollowing,
        dismissEducatorNotification,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
