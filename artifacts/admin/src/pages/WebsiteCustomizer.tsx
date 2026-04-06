import { useState, useEffect } from "react";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Save, CheckCircle, Loader2, Plus, Trash2, Globe, ExternalLink, ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const ADMIN_API_BASE = window.location.origin;

interface BrandingConfig {
  faviconUrl: string;
  navLogoUrl: string;
  footerLogoUrl: string;
}

interface HeroConfig {
  tagline: string;
  subtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  badgeText: string;
  statsStudents: string;
  statsCourses: string;
  statsEducators: string;
  statsStudentsLabel: string;
  statsRatingValue: string;
  statsRatingLabel: string;
  statsResultsValue: string;
  statsResultsLabel: string;
  card1Title: string;
  card1Subtitle: string;
  card2Title: string;
  card2Subtitle: string;
}

interface HeroSlide {
  title: string;
  subtitle: string;
  badge: string;
  ctaPrimary: string;
  ctaPrimaryLink: string;
  ctaSecondary: string;
  ctaSecondaryLink: string;
  image: string;
  courseBuyText: string;
  courseBuyLink: string;
}

interface CategoryConfig {
  name: string;
  icon: string;
  color: string;
  description: string;
}

interface TestimonialConfig {
  name: string;
  role: string;
  text: string;
  avatar: string;
  rating: number;
}

interface SeoConfig {
  metaTitle: string;
  metaDescription: string;
  keywords: string;
}

interface FooterLinkItem {
  title: string;
  url: string;
}

interface FooterConfig {
  copyright: string;
  tagline: string;
  description: string;
  socialLinks: {
    twitter: string;
    instagram: string;
    youtube: string;
    telegram: string;
  };
  quickLinksTitle: string;
  quickLinks: FooterLinkItem[];
  legalLinksTitle: string;
  legalLinks: FooterLinkItem[];
}

interface AnnouncementConfig {
  enabled: boolean;
  text: string;
  link: string;
}

interface NavLinkConfig {
  label: string;
  href: string;
}

interface NavConfig {
  links: NavLinkConfig[];
  studentLoginText: string;
  educatorLoginText: string;
}

interface WhyChooseItem {
  icon: string;
  title: string;
  description: string;
}

interface WhyChooseConfig {
  title: string;
  subtitle: string;
  items: WhyChooseItem[];
}

interface FeatureCardItem {
  icon: string;
  title: string;
  description: string;
  color: string;
}

interface FeaturesSectionConfig {
  visible: boolean;
  title: string;
  subtitle: string;
  items: FeatureCardItem[];
}

interface CtaSectionConfig {
  visible: boolean;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
}

interface WebsiteConfig {
  branding: BrandingConfig;
  hero: HeroConfig;
  heroSlides: HeroSlide[];
  featuresSection: FeaturesSectionConfig;
  whyChoose: WhyChooseConfig;
  ctaSection: CtaSectionConfig;
  categories: CategoryConfig[];
  testimonials: TestimonialConfig[];
  seo: SeoConfig;
  footer: FooterConfig;
  announcement: AnnouncementConfig;
  nav: NavConfig;
  featuredTitle: string;
  educatorsTitle: string;
}

const DEFAULT_CONFIG: WebsiteConfig = {
  branding: {
    faviconUrl: "",
    navLogoUrl: "",
    footerLogoUrl: "",
  },
  heroSlides: [],
  featuresSection: {
    visible: true,
    title: "Everything You Need to Succeed",
    subtitle: "A complete learning ecosystem built to take you from preparation to success.",
    items: [
      { icon: "📺", title: "Live Classes", description: "Join real-time sessions with top educators and get doubts resolved instantly.", color: "blue" },
      { icon: "🗄️", title: "QBank", description: "10,000+ curated questions with detailed solutions for every topic and exam.", color: "violet" },
      { icon: "📋", title: "Mock Tests", description: "Simulate real exam conditions with AI-powered analytics and rankings.", color: "green" },
      { icon: "🎬", title: "Recorded Courses", description: "Watch at your own pace, rewind and relearn until you're confident.", color: "rose" },
    ],
  },
  ctaSection: {
    visible: true,
    title: "Ready to start your journey?",
    subtitle: "Join today and get access to India's best educators.",
    buttonText: "Get Started Now",
    buttonLink: "/auth",
  },
  whyChoose: {
    title: "Why Choose Us?",
    subtitle: "We provide everything you need to succeed in your exams, designed by experts.",
    items: [
      { icon: "▶️", title: "Interactive Live Classes", description: "Engage with top educators in real-time, ask doubts, and learn dynamically." },
      { icon: "📖", title: "Structured Study Material", description: "Comprehensive notes, mind maps, and practice questions for every topic." },
      { icon: "🏆", title: "All-India Mock Tests", description: "Benchmark your performance with thousands of students nationwide." },
    ],
  },
  hero: {
    tagline: "Learn from India's Best Educators",
    subtitle: "Master UPSC, JEE, NEET, SSC & more with expert-led courses, live classes, and AI-powered doubt support.",
    ctaPrimary: "Explore Courses",
    ctaSecondary: "Watch Demo",
    badgeText: "Trusted by 2M+ Students",
    statsStudents: "2M+",
    statsCourses: "500+",
    statsEducators: "100+",
    statsStudentsLabel: "Students",
    statsRatingValue: "4.8/5",
    statsRatingLabel: "Rating",
    statsResultsValue: "Top",
    statsResultsLabel: "Results",
    card1Title: "Live Classes",
    card1Subtitle: "Starting at 9AM",
    card2Title: "Expert Faculty",
    card2Subtitle: "Top rankers",
  },
  categories: [
    { name: "UPSC Civil Services", icon: "🏛️", color: "#6366f1", description: "IAS, IPS, IFS preparation" },
    { name: "JEE / Engineering", icon: "⚙️", color: "#f59e0b", description: "IIT JEE Mains & Advanced" },
    { name: "NEET / Medical", icon: "🩺", color: "#10b981", description: "MBBS & BDS entrance exams" },
    { name: "SSC / Banking", icon: "🏦", color: "#3b82f6", description: "SSC CGL, CHSL, Banking" },
  ],
  testimonials: [
    { name: "Priya Sharma", role: "IAS 2023 (Rank 42)", text: "The structured course content and mentorship helped me crack UPSC in my first attempt.", avatar: "", rating: 5 },
    { name: "Rahul Mehta", role: "IIT Bombay, CSE", text: "The JEE Advanced preparation material is exceptional. My rank improved from 5000 to 312.", avatar: "", rating: 5 },
    { name: "Ananya Singh", role: "AIIMS Delhi, MBBS", text: "Best NEET platform — live classes, practice tests, and doubt clearing all in one place.", avatar: "", rating: 5 },
  ],
  seo: {
    metaTitle: "ShikshaLok — Learn from India's Best Educators",
    metaDescription: "India's premier online learning platform for UPSC, JEE, NEET, SSC and more. Expert educators, live classes, AI-powered doubt support.",
    keywords: "UPSC, JEE, NEET, SSC, online learning, competitive exams, India",
  },
  footer: {
    copyright: "© 2025 ShikshaLok. All rights reserved.",
    tagline: "Empowering India's next generation of leaders.",
    description: "India's premier online learning platform for competitive exams. Transform your future with top educators.",
    socialLinks: { twitter: "", instagram: "", youtube: "", telegram: "" },
    quickLinksTitle: "Quick Links",
    quickLinks: [
      { title: "All Courses", url: "/courses" },
      { title: "Dashboard", url: "/dashboard" },
      { title: "Login", url: "/auth" },
    ],
    legalLinksTitle: "Legal",
    legalLinks: [
      { title: "About Us", url: "/about" },
      { title: "Contact", url: "/contact" },
      { title: "Terms", url: "/terms" },
      { title: "Privacy", url: "/privacy" },
    ],
  },
  announcement: {
    enabled: false,
    text: "New UPSC batch starting April 15 — limited seats!",
    link: "/courses",
  },
  nav: {
    links: [
      { label: "Courses", href: "/courses" },
    ],
    studentLoginText: "Student Login",
    educatorLoginText: "Educator Login",
  },
  featuredTitle: "Trending Courses",
  educatorsTitle: "Learn from the Best",
};

type TabKey = "branding" | "hero" | "hero-cards" | "features" | "categories" | "testimonials" | "seo" | "footer" | "announcement" | "navigation" | "custom-pages";

const TABS: { key: TabKey; label: string }[] = [
  { key: "branding", label: "Branding" },
  { key: "hero", label: "Hero Section" },
  { key: "hero-cards", label: "Hero Cards" },
  { key: "features", label: "Features" },
  { key: "navigation", label: "Navigation" },
  { key: "categories", label: "Categories" },
  { key: "testimonials", label: "Testimonials" },
  { key: "seo", label: "SEO & Meta" },
  { key: "footer", label: "Footer" },
  { key: "announcement", label: "Announcement" },
  { key: "custom-pages", label: "Custom Pages" },
];

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h3 className="font-semibold text-sm text-foreground">{title}</h3>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export default function WebsiteCustomizer() {
  const queryClient = useQueryClient();
  const { data: settings, isLoading } = useGetSettings();
  const updateMutation = useUpdateSettings();

  const [activeTab, setActiveTab] = useState<TabKey>("hero");
  const [config, setConfig] = useState<WebsiteConfig>(DEFAULT_CONFIG);
  const [saved, setSaved] = useState(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [uploadingSlideIdx, setUploadingSlideIdx] = useState<number | null>(null);
  const [featuredTitle, setFeaturedTitle] = useState(DEFAULT_CONFIG.featuredTitle);
  const [educatorsTitle, setEducatorsTitle] = useState(DEFAULT_CONFIG.educatorsTitle);

  interface CustomPage { id: string; slug: string; title: string; content?: string | null; imageUrl?: string | null; isPublished: boolean; showInNav: boolean; navLabel?: string | null; }
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const [cpLoading, setCpLoading] = useState(false);
  const [cpForm, setCpForm] = useState({ title: "", slug: "", content: "", navLabel: "", showInNav: false, isPublished: true, imageUrl: "" });
  const [cpCreating, setCpCreating] = useState(false);
  const [cpImageUploading, setCpImageUploading] = useState(false);
  const [cpError, setCpError] = useState("");

  const fetchCustomPages = async () => {
    setCpLoading(true);
    try {
      const r = await fetch(`${ADMIN_API_BASE}/api/custom-pages`);
      if (r.ok) setCustomPages(await r.json());
    } finally { setCpLoading(false); }
  };

  useEffect(() => {
    if (activeTab === "custom-pages") fetchCustomPages();
  }, [activeTab]);

  const createCustomPage = async () => {
    setCpError("");
    if (!cpForm.title.trim() || !cpForm.slug.trim()) { setCpError("Title and slug are required."); return; }
    setCpCreating(true);
    try {
      const r = await fetch(`${ADMIN_API_BASE}/api/custom-pages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cpForm.title.trim(),
          slug: cpForm.slug.trim(),
          content: cpForm.content.trim() || null,
          imageUrl: cpForm.imageUrl || null,
          showInNav: cpForm.showInNav,
          isPublished: cpForm.isPublished,
          navLabel: cpForm.navLabel.trim() || cpForm.title.trim(),
        }),
      });
      const data = await r.json();
      if (!r.ok) { setCpError(data.error || "Failed to create page"); return; }
      setCpForm({ title: "", slug: "", content: "", navLabel: "", showInNav: false, isPublished: true, imageUrl: "" });
      await fetchCustomPages();
    } finally { setCpCreating(false); }
  };

  const deleteCustomPage = async (id: string) => {
    if (!confirm("Delete this custom page? This cannot be undone.")) return;
    await fetch(`${ADMIN_API_BASE}/api/custom-pages/${id}`, { method: "DELETE" });
    await fetchCustomPages();
  };

  const toggleCustomPageNav = async (page: CustomPage) => {
    await fetch(`${ADMIN_API_BASE}/api/custom-pages/${page.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showInNav: !page.showInNav }),
    });
    await fetchCustomPages();
  };

  const toggleCustomPagePublish = async (page: CustomPage) => {
    await fetch(`${ADMIN_API_BASE}/api/custom-pages/${page.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !page.isPublished }),
    });
    await fetchCustomPages();
  };

  const uploadCpImage = async (file: File) => {
    setCpImageUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${ADMIN_API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setCpForm(f => ({ ...f, imageUrl: data.url }));
    } catch {
      setCpError("Image upload failed.");
    } finally { setCpImageUploading(false); }
  };

  useEffect(() => {
    if (!settings) return;
    try {
      const parsed: WebsiteConfig = JSON.parse(settings.websiteConfig || "{}");
      setConfig({
        ...DEFAULT_CONFIG,
        ...parsed,
        branding: { ...DEFAULT_CONFIG.branding, ...parsed.branding },
        heroSlides: parsed.heroSlides ?? DEFAULT_CONFIG.heroSlides,
        ctaSection: { ...DEFAULT_CONFIG.ctaSection, ...parsed.ctaSection },
        featuresSection: {
          ...DEFAULT_CONFIG.featuresSection,
          ...parsed.featuresSection,
          items: parsed.featuresSection?.items ?? DEFAULT_CONFIG.featuresSection.items,
        },
        whyChoose: {
          ...DEFAULT_CONFIG.whyChoose,
          ...parsed.whyChoose,
          items: parsed.whyChoose?.items ?? DEFAULT_CONFIG.whyChoose.items,
        },
        hero: { ...DEFAULT_CONFIG.hero, ...parsed.hero },
        seo: { ...DEFAULT_CONFIG.seo, ...parsed.seo },
        footer: {
          ...DEFAULT_CONFIG.footer,
          ...parsed.footer,
          socialLinks: { ...DEFAULT_CONFIG.footer.socialLinks, ...(parsed.footer?.socialLinks || {}) },
          quickLinks: parsed.footer?.quickLinks ?? DEFAULT_CONFIG.footer.quickLinks,
          legalLinks: parsed.footer?.legalLinks ?? DEFAULT_CONFIG.footer.legalLinks,
        },
        announcement: { ...DEFAULT_CONFIG.announcement, ...parsed.announcement },
        nav: {
          ...DEFAULT_CONFIG.nav,
          ...parsed.nav,
          links: parsed.nav?.links ?? DEFAULT_CONFIG.nav.links,
        },
      });
      setFeaturedTitle(parsed.featuredTitle || DEFAULT_CONFIG.featuredTitle);
      setEducatorsTitle(parsed.educatorsTitle || DEFAULT_CONFIG.educatorsTitle);
    } catch {
      // use defaults
    }
  }, [settings]);

  const handleSave = async () => {
    const merged: WebsiteConfig = { ...config, featuredTitle, educatorsTitle };
    await updateMutation.mutateAsync({ data: { websiteConfig: JSON.stringify(merged) } });
    await queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const uploadTestimonialAvatar = async (i: number, file: File) => {
    setUploadingIdx(i);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${ADMIN_API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      updateTestimonial(i, "avatar", data.url);
    } catch {
    } finally {
      setUploadingIdx(null);
    }
  };

  const addHeroSlide = () => setConfig(c => ({
    ...c,
    heroSlides: [...(c.heroSlides || []), {
      title: c.hero.tagline,
      subtitle: c.hero.subtitle,
      badge: c.hero.badgeText,
      ctaPrimary: c.hero.ctaPrimary,
      ctaPrimaryLink: "/courses",
      ctaSecondary: c.hero.ctaSecondary,
      ctaSecondaryLink: "/courses",
      image: "",
      courseBuyText: "Buy Now",
      courseBuyLink: "",
    }],
  }));
  const updateHeroSlide = (i: number, key: keyof HeroSlide, value: string) => setConfig(c => {
    const slides = [...(c.heroSlides || [])];
    slides[i] = { ...slides[i], [key]: value };
    return { ...c, heroSlides: slides };
  });
  const removeHeroSlide = (i: number) => setConfig(c => ({ ...c, heroSlides: (c.heroSlides || []).filter((_, idx) => idx !== i) }));
  const uploadHeroSlideImage = async (i: number, file: File) => {
    setUploadingSlideIdx(i);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${ADMIN_API_BASE}/api/upload/image`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      updateHeroSlide(i, "image", data.url);
    } catch {
    } finally {
      setUploadingSlideIdx(null);
    }
  };

  const updateBranding = (key: keyof BrandingConfig, value: string) => setConfig(c => ({ ...c, branding: { ...c.branding, [key]: value } }));

  const [uploadingBranding, setUploadingBranding] = useState<string | null>(null);

  const uploadBrandingImage = async (file: File, field: keyof BrandingConfig) => {
    setUploadingBranding(field);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${ADMIN_API_BASE}/api/upload/image`, { method: "POST", body: fd });
      const data = await res.json();
      if (data.url) updateBranding(field, data.url);
    } finally {
      setUploadingBranding(null);
    }
  };

  const updateCtaSection = (key: keyof CtaSectionConfig, value: string | boolean) => setConfig(c => ({ ...c, ctaSection: { ...c.ctaSection, [key]: value } }));

  const updateWhyChoose = (key: keyof WhyChooseConfig, value: string) => setConfig(c => ({ ...c, whyChoose: { ...c.whyChoose, [key]: value } }));
  const addWhyChooseItem = () => setConfig(c => ({ ...c, whyChoose: { ...c.whyChoose, items: [...c.whyChoose.items, { icon: "⭐", title: "", description: "" }] } }));
  const updateWhyChooseItem = (i: number, key: keyof WhyChooseItem, value: string) => setConfig(c => { const items = [...c.whyChoose.items]; items[i] = { ...items[i], [key]: value }; return { ...c, whyChoose: { ...c.whyChoose, items } }; });
  const removeWhyChooseItem = (i: number) => setConfig(c => ({ ...c, whyChoose: { ...c.whyChoose, items: c.whyChoose.items.filter((_, idx) => idx !== i) } }));

  const updateFeaturesSection = (key: keyof Omit<FeaturesSectionConfig, "items">, value: string | boolean) =>
    setConfig(c => ({ ...c, featuresSection: { ...c.featuresSection, [key]: value } }));
  const addFeatureCard = () =>
    setConfig(c => ({ ...c, featuresSection: { ...c.featuresSection, items: [...c.featuresSection.items, { icon: "⭐", title: "New Feature", description: "", color: "blue" }] } }));
  const updateFeatureCard = (i: number, key: keyof FeatureCardItem, value: string) =>
    setConfig(c => { const items = [...c.featuresSection.items]; items[i] = { ...items[i], [key]: value }; return { ...c, featuresSection: { ...c.featuresSection, items } }; });
  const removeFeatureCard = (i: number) =>
    setConfig(c => ({ ...c, featuresSection: { ...c.featuresSection, items: c.featuresSection.items.filter((_, idx) => idx !== i) } }));

  const updateHero = (key: keyof HeroConfig, value: string) => setConfig(c => ({ ...c, hero: { ...c.hero, [key]: value } }));
  const updateSeo = (key: keyof SeoConfig, value: string) => setConfig(c => ({ ...c, seo: { ...c.seo, [key]: value } }));
  const updateFooter = (key: keyof FooterConfig, value: string) => setConfig(c => ({ ...c, footer: { ...c.footer, [key]: value } }));
  const updateSocial = (key: keyof FooterConfig["socialLinks"], value: string) => setConfig(c => ({ ...c, footer: { ...c.footer, socialLinks: { ...c.footer.socialLinks, [key]: value } } }));
  const updateAnnouncement = (key: keyof AnnouncementConfig, value: string | boolean) => setConfig(c => ({ ...c, announcement: { ...c.announcement, [key]: value } }));

  const addCategory = () => setConfig(c => ({ ...c, categories: [...c.categories, { name: "", icon: "📚", color: "#6366f1", description: "" }] }));
  const updateCategory = (i: number, key: keyof CategoryConfig, value: string) => setConfig(c => { const cats = [...c.categories]; cats[i] = { ...cats[i], [key]: value }; return { ...c, categories: cats }; });
  const removeCategory = (i: number) => setConfig(c => ({ ...c, categories: c.categories.filter((_, idx) => idx !== i) }));

  const addTestimonial = () => setConfig(c => ({ ...c, testimonials: [...c.testimonials, { name: "", role: "", text: "", avatar: "", rating: 5 }] }));
  const updateTestimonial = (i: number, key: keyof TestimonialConfig, value: string | number) => setConfig(c => { const ts = [...c.testimonials]; ts[i] = { ...ts[i], [key]: value }; return { ...c, testimonials: ts }; });
  const removeTestimonial = (i: number) => setConfig(c => ({ ...c, testimonials: c.testimonials.filter((_, idx) => idx !== i) }));

  const addNavLink = () => setConfig(c => ({ ...c, nav: { ...c.nav, links: [...c.nav.links, { label: "", href: "/" }] } }));
  const updateNavLink = (i: number, key: keyof NavLinkConfig, value: string) => setConfig(c => { const links = [...c.nav.links]; links[i] = { ...links[i], [key]: value }; return { ...c, nav: { ...c.nav, links } }; });
  const removeNavLink = (i: number) => setConfig(c => ({ ...c, nav: { ...c.nav, links: c.nav.links.filter((_, idx) => idx !== i) } }));
  const updateNavSetting = (key: "studentLoginText" | "educatorLoginText", value: string) => setConfig(c => ({ ...c, nav: { ...c.nav, [key]: value } }));

  const addQuickLink = () => setConfig(c => ({ ...c, footer: { ...c.footer, quickLinks: [...(c.footer.quickLinks || []), { title: "", url: "/" }] } }));
  const updateQuickLink = (i: number, key: keyof FooterLinkItem, value: string) => setConfig(c => { const links = [...(c.footer.quickLinks || [])]; links[i] = { ...links[i], [key]: value }; return { ...c, footer: { ...c.footer, quickLinks: links } }; });
  const removeQuickLink = (i: number) => setConfig(c => ({ ...c, footer: { ...c.footer, quickLinks: (c.footer.quickLinks || []).filter((_, idx) => idx !== i) } }));

  const addLegalLink = () => setConfig(c => ({ ...c, footer: { ...c.footer, legalLinks: [...(c.footer.legalLinks || []), { title: "", url: "/" }] } }));
  const updateLegalLink = (i: number, key: keyof FooterLinkItem, value: string) => setConfig(c => { const links = [...(c.footer.legalLinks || [])]; links[i] = { ...links[i], [key]: value }; return { ...c, footer: { ...c.footer, legalLinks: links } }; });
  const removeLegalLink = (i: number) => setConfig(c => ({ ...c, footer: { ...c.footer, legalLinks: (c.footer.legalLinks || []).filter((_, idx) => idx !== i) } }));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-6 px-4 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold">Website Customizer</h1>
            <p className="text-sm text-muted-foreground">Edit your public-facing website content</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/website/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            Preview
          </a>
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending || saved}
            size="sm"
            className="gap-2"
          >
            {updateMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saved ? "Saved!" : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="flex gap-1 p-1 bg-muted rounded-xl overflow-x-auto">
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === tab.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "branding" && (
        <div className="space-y-4">
          {(["faviconUrl", "navLogoUrl", "footerLogoUrl"] as (keyof BrandingConfig)[]).map((field) => {
            const labels: Record<keyof BrandingConfig, { title: string; hint: string; accept: string; aspect: string }> = {
              faviconUrl: { title: "Favicon", hint: "Shown in the browser tab. Use a square image (PNG/ICO recommended, 32×32 or 64×64).", accept: "image/*", aspect: "w-10 h-10" },
              navLogoUrl: { title: "Navbar Logo", hint: "Replaces the text platform name in the top navigation bar. Transparent PNG recommended.", accept: "image/*", aspect: "h-10 w-40 object-contain" },
              footerLogoUrl: { title: "Footer Logo", hint: "Shown in the footer brand section. If empty, falls back to the Navbar Logo.", accept: "image/*", aspect: "h-10 w-40 object-contain" },
            };
            const meta = labels[field];
            const currentUrl = config.branding[field];
            return (
              <SectionCard key={field} title={meta.title}>
                <p className="text-xs text-muted-foreground mb-3">{meta.hint}</p>
                <div className="flex items-start gap-4">
                  {/* Preview */}
                  <div className="shrink-0 rounded-lg border border-border bg-muted/30 flex items-center justify-center p-2 min-w-[5rem] min-h-[4rem]">
                    {currentUrl ? (
                      <img src={currentUrl} alt={meta.title} className={`${meta.aspect} object-contain`} />
                    ) : (
                      <span className="text-xs text-muted-foreground text-center">{field === "faviconUrl" ? "🖼️" : "No logo"}</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    {/* Upload button */}
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept={meta.accept}
                        className="sr-only"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) await uploadBrandingImage(file, field);
                          e.target.value = "";
                        }}
                      />
                      <span className={cn(
                        "inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border text-sm font-medium transition-colors",
                        "bg-background hover:bg-muted cursor-pointer",
                        uploadingBranding === field && "opacity-50 pointer-events-none"
                      )}>
                        {uploadingBranding === field ? (
                          <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</>
                        ) : (
                          <><ImagePlus className="h-4 w-4" /> Upload Image</>
                        )}
                      </span>
                    </label>
                    {/* URL input */}
                    <Input
                      value={currentUrl}
                      onChange={e => updateBranding(field, e.target.value)}
                      placeholder="Or paste an image URL…"
                      className="text-xs"
                    />
                    {/* Clear button */}
                    {currentUrl && (
                      <button
                        onClick={() => updateBranding(field, "")}
                        className="text-xs text-destructive hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}

      {activeTab === "hero" && (
        <div className="space-y-4">
          <SectionCard title="Hero Headline">
            <div className="grid grid-cols-1 gap-4">
              <Field label="Main Tagline">
                <Input value={config.hero.tagline} onChange={e => updateHero("tagline", e.target.value)} placeholder="Learn from India's Best Educators" />
              </Field>
              <Field label="Subtitle / Description">
                <Textarea value={config.hero.subtitle} onChange={e => updateHero("subtitle", e.target.value)} placeholder="Platform description shown below tagline" rows={2} />
              </Field>
              <Field label="Badge Text (above tagline)">
                <Input value={config.hero.badgeText} onChange={e => updateHero("badgeText", e.target.value)} placeholder="Trusted by 2M+ Students" />
              </Field>
            </div>
          </SectionCard>
          <SectionCard title="CTA Buttons">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Primary Button Label">
                <Input value={config.hero.ctaPrimary} onChange={e => updateHero("ctaPrimary", e.target.value)} placeholder="Explore Courses" />
              </Field>
              <Field label="Secondary Button Label">
                <Input value={config.hero.ctaSecondary} onChange={e => updateHero("ctaSecondary", e.target.value)} placeholder="Watch Demo" />
              </Field>
            </div>
          </SectionCard>
          <SectionCard title="Hero Stats">
            <div className="grid grid-cols-3 gap-4">
              <Field label="Students Count">
                <Input value={config.hero.statsStudents} onChange={e => updateHero("statsStudents", e.target.value)} placeholder="2M+" />
              </Field>
              <Field label="Courses Count">
                <Input value={config.hero.statsCourses} onChange={e => updateHero("statsCourses", e.target.value)} placeholder="500+" />
              </Field>
              <Field label="Educators Count">
                <Input value={config.hero.statsEducators} onChange={e => updateHero("statsEducators", e.target.value)} placeholder="100+" />
              </Field>
            </div>
          </SectionCard>
          <SectionCard title="Section Titles">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Featured Courses Section Title">
                <Input value={featuredTitle} onChange={e => setFeaturedTitle(e.target.value)} placeholder="Trending Courses" />
              </Field>
              <Field label="Educators Section Title">
                <Input value={educatorsTitle} onChange={e => setEducatorsTitle(e.target.value)} placeholder="Learn from the Best" />
              </Field>
            </div>
          </SectionCard>

          {/* Hero Slides */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm text-foreground">Hero Slides</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Add multiple slides — the website auto-cycles them every 5 seconds. Leave empty to use the single hero above.</p>
              </div>
              <Button size="sm" variant="outline" onClick={addHeroSlide} className="gap-1.5 shrink-0">
                <Plus className="h-3.5 w-3.5" /> Add Slide
              </Button>
            </div>

            {(config.heroSlides || []).length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                No slides added — click "Add Slide" to create one
              </p>
            )}

            {(config.heroSlides || []).map((slide, i) => (
              <div key={i} className="border border-border rounded-xl p-4 space-y-3 bg-muted/20">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-foreground">Slide {i + 1}</span>
                  <button onClick={() => removeHeroSlide(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Image Upload */}
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-muted-foreground">Hero Image</Label>
                  <div className="flex items-start gap-3">
                    <div className="relative h-20 w-32 rounded-lg border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0">
                      {slide.image ? (
                        <>
                          <img src={slide.image} alt="slide" className="w-full h-full object-cover" />
                          <button
                            onClick={() => updateHeroSlide(i, "image", "")}
                            className="absolute top-1 right-1 bg-background/80 rounded-full p-0.5"
                          >
                            <X className="h-3 w-3 text-foreground" />
                          </button>
                        </>
                      ) : uploadingSlideIdx === i ? (
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      ) : (
                        <ImagePlus className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <label className="cursor-pointer">
                        <span className="text-xs text-primary underline-offset-2 hover:underline">
                          {slide.image ? "Change image" : "Upload image"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => { if (e.target.files?.[0]) uploadHeroSlideImage(i, e.target.files[0]); }}
                        />
                      </label>
                      <p className="text-xs text-muted-foreground">Or paste URL:</p>
                      <Input
                        value={slide.image}
                        onChange={e => updateHeroSlide(i, "image", e.target.value)}
                        placeholder="https://..."
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <Field label="Badge Text">
                    <Input value={slide.badge} onChange={e => updateHeroSlide(i, "badge", e.target.value)} placeholder="Admissions open!" />
                  </Field>
                  <Field label="Title / Headline">
                    <Input value={slide.title} onChange={e => updateHeroSlide(i, "title", e.target.value)} placeholder="Learn from India's Best Educators" />
                  </Field>
                  <Field label="Subtitle">
                    <Textarea value={slide.subtitle} onChange={e => updateHeroSlide(i, "subtitle", e.target.value)} placeholder="Short description" rows={2} />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Primary Button Label">
                    <Input value={slide.ctaPrimary} onChange={e => updateHeroSlide(i, "ctaPrimary", e.target.value)} placeholder="Start Learning" />
                  </Field>
                  <Field label="Primary Button Link">
                    <Input value={slide.ctaPrimaryLink} onChange={e => updateHeroSlide(i, "ctaPrimaryLink", e.target.value)} placeholder="/courses" />
                  </Field>
                  <Field label="Secondary Button Label">
                    <Input value={slide.ctaSecondary} onChange={e => updateHeroSlide(i, "ctaSecondary", e.target.value)} placeholder="Explore Courses" />
                  </Field>
                  <Field label="Secondary Button Link">
                    <Input value={slide.ctaSecondaryLink} onChange={e => updateHeroSlide(i, "ctaSecondaryLink", e.target.value)} placeholder="/courses" />
                  </Field>
                </div>

                <div className="border-t border-border pt-3 grid grid-cols-2 gap-3">
                  <Field label="Buy Button Label (optional)">
                    <Input value={slide.courseBuyText} onChange={e => updateHeroSlide(i, "courseBuyText", e.target.value)} placeholder="Buy Now" />
                  </Field>
                  <Field label="Buy Button Link / Course URL">
                    <Input value={slide.courseBuyLink} onChange={e => updateHeroSlide(i, "courseBuyLink", e.target.value)} placeholder="/courses/123" />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "hero-cards" && (
        <div className="space-y-4">
          <SectionCard title="Hero Stats Bar">
            <p className="text-xs text-muted-foreground -mt-2">The three trust indicators shown below the CTA buttons.</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Stat 1 — Count (e.g. 50k+)">
                <Input value={config.hero.statsStudents} onChange={e => updateHero("statsStudents", e.target.value)} placeholder="50k+" />
              </Field>
              <Field label="Stat 1 — Label (e.g. Students)">
                <Input value={config.hero.statsStudentsLabel} onChange={e => updateHero("statsStudentsLabel", e.target.value)} placeholder="Students" />
              </Field>
              <Field label="Stat 2 — Value (e.g. 4.8/5)">
                <Input value={config.hero.statsRatingValue} onChange={e => updateHero("statsRatingValue", e.target.value)} placeholder="4.8/5" />
              </Field>
              <Field label="Stat 2 — Label (e.g. Rating)">
                <Input value={config.hero.statsRatingLabel} onChange={e => updateHero("statsRatingLabel", e.target.value)} placeholder="Rating" />
              </Field>
              <Field label="Stat 3 — Value (e.g. Top)">
                <Input value={config.hero.statsResultsValue} onChange={e => updateHero("statsResultsValue", e.target.value)} placeholder="Top" />
              </Field>
              <Field label="Stat 3 — Label (e.g. Results)">
                <Input value={config.hero.statsResultsLabel} onChange={e => updateHero("statsResultsLabel", e.target.value)} placeholder="Results" />
              </Field>
            </div>
          </SectionCard>

          <SectionCard title="Floating Card 1 (top-left)">
            <p className="text-xs text-muted-foreground -mt-2">The badge that appears on the top-left of the hero image.</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Title">
                <Input value={config.hero.card1Title} onChange={e => updateHero("card1Title", e.target.value)} placeholder="Live Classes" />
              </Field>
              <Field label="Subtitle">
                <Input value={config.hero.card1Subtitle} onChange={e => updateHero("card1Subtitle", e.target.value)} placeholder="Starting at 9AM" />
              </Field>
            </div>
          </SectionCard>

          <SectionCard title="Floating Card 2 (bottom-right)">
            <p className="text-xs text-muted-foreground -mt-2">The badge that appears on the bottom-right of the hero image.</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Title">
                <Input value={config.hero.card2Title} onChange={e => updateHero("card2Title", e.target.value)} placeholder="Expert Faculty" />
              </Field>
              <Field label="Subtitle">
                <Input value={config.hero.card2Subtitle} onChange={e => updateHero("card2Subtitle", e.target.value)} placeholder="Top rankers" />
              </Field>
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === "features" && (
        <div className="space-y-4">

          {/* Feature Cards Section */}
          <SectionCard title="'Everything You Need' Section Header">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-muted-foreground">The 4-card section on the homepage below the hero.</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{config.featuresSection.visible ? "Visible" : "Hidden"}</span>
                <Switch checked={config.featuresSection.visible} onCheckedChange={v => updateFeaturesSection("visible", v)} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <Field label="Section Title">
                <Input value={config.featuresSection.title} onChange={e => updateFeaturesSection("title", e.target.value)} placeholder="Everything You Need to Succeed" />
              </Field>
              <Field label="Section Subtitle">
                <Textarea value={config.featuresSection.subtitle} onChange={e => updateFeaturesSection("subtitle", e.target.value)} placeholder="A complete learning ecosystem..." rows={2} />
              </Field>
            </div>
          </SectionCard>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm text-foreground">Feature Cards</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Each card has an emoji icon, color, title, and description. Pick any emoji as the icon.</p>
              </div>
              <Button size="sm" variant="outline" onClick={addFeatureCard} className="gap-1.5 shrink-0">
                <Plus className="h-3.5 w-3.5" /> Add Card
              </Button>
            </div>

            {config.featuresSection.items.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                No feature cards — click "Add Card" to create one
              </p>
            )}

            {config.featuresSection.items.map((item, i) => (
              <div key={i} className="border border-border rounded-xl p-4 space-y-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Card {i + 1}</span>
                  <button onClick={() => removeFeatureCard(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-3">
                  <Field label="Icon (emoji)">
                    <Input value={item.icon} onChange={e => updateFeatureCard(i, "icon", e.target.value)} placeholder="📺" className="text-xl text-center" />
                  </Field>
                  <div className="col-span-3">
                    <Field label="Card Title">
                      <Input value={item.title} onChange={e => updateFeatureCard(i, "title", e.target.value)} placeholder="Live Classes" />
                    </Field>
                  </div>
                </div>

                <Field label="Description">
                  <Textarea value={item.description} onChange={e => updateFeatureCard(i, "description", e.target.value)} placeholder="Short description of this feature..." rows={2} />
                </Field>

                <div>
                  <Label className="text-xs font-medium text-muted-foreground mb-2 block">Card Color</Label>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: "blue", bg: "bg-blue-500", label: "Blue" },
                      { key: "violet", bg: "bg-violet-500", label: "Violet" },
                      { key: "green", bg: "bg-emerald-500", label: "Green" },
                      { key: "rose", bg: "bg-rose-500", label: "Rose" },
                      { key: "orange", bg: "bg-orange-500", label: "Orange" },
                      { key: "cyan", bg: "bg-cyan-500", label: "Cyan" },
                      { key: "indigo", bg: "bg-indigo-500", label: "Indigo" },
                      { key: "yellow", bg: "bg-yellow-500", label: "Yellow" },
                    ].map(opt => (
                      <button
                        key={opt.key}
                        onClick={() => updateFeatureCard(i, "color", opt.key)}
                        title={opt.label}
                        className={cn(
                          "w-7 h-7 rounded-full border-2 transition-all",
                          opt.bg,
                          item.color === opt.key ? "border-foreground scale-110 shadow-md" : "border-transparent hover:scale-105"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* CTA Banner */}
          <SectionCard title="CTA Banner (Bottom of Page)">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground">The full-width "Ready to start your journey?" call-to-action section.</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{config.ctaSection.visible ? "Visible" : "Hidden"}</span>
                <Switch checked={config.ctaSection.visible} onCheckedChange={v => updateCtaSection("visible", v)} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <Field label="Title">
                <Input value={config.ctaSection.title} onChange={e => updateCtaSection("title", e.target.value)} placeholder="Ready to start your journey?" />
              </Field>
              <Field label="Subtitle">
                <Input value={config.ctaSection.subtitle} onChange={e => updateCtaSection("subtitle", e.target.value)} placeholder="Join today and get access to India's best educators." />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Button Text">
                  <Input value={config.ctaSection.buttonText} onChange={e => updateCtaSection("buttonText", e.target.value)} placeholder="Get Started Now" />
                </Field>
                <Field label="Button Link">
                  <Input value={config.ctaSection.buttonLink} onChange={e => updateCtaSection("buttonLink", e.target.value)} placeholder="/auth" />
                </Field>
              </div>
            </div>
          </SectionCard>

          {/* Why Choose Section */}
          <SectionCard title="'Why Choose Us?' Section Header">
            <Field label="Section Title">
              <Input value={config.whyChoose.title} onChange={e => updateWhyChoose("title", e.target.value)} placeholder="Why Choose Us?" />
            </Field>
            <Field label="Section Subtitle">
              <Textarea value={config.whyChoose.subtitle} onChange={e => updateWhyChoose("subtitle", e.target.value)} placeholder="We provide everything you need..." rows={2} />
            </Field>
          </SectionCard>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm text-foreground">Feature Cards</h3>
                <p className="text-xs text-muted-foreground mt-0.5">The blue cards shown in the "Why Choose" section. Use any emoji as the icon.</p>
              </div>
              <Button size="sm" variant="outline" onClick={addWhyChooseItem} className="gap-1.5 shrink-0">
                <Plus className="h-3.5 w-3.5" /> Add Card
              </Button>
            </div>

            {config.whyChoose.items.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4 border border-dashed border-border rounded-lg">
                No feature cards — click "Add Card" to create one
              </p>
            )}

            {config.whyChoose.items.map((item, i) => (
              <div key={i} className="border border-border rounded-xl p-4 space-y-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Card {i + 1}</span>
                  <button onClick={() => removeWhyChooseItem(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-3">
                  <Field label="Icon (emoji)">
                    <Input value={item.icon} onChange={e => updateWhyChooseItem(i, "icon", e.target.value)} placeholder="▶️" className="text-xl text-center" />
                  </Field>
                  <div className="col-span-3">
                    <Field label="Card Title">
                      <Input value={item.title} onChange={e => updateWhyChooseItem(i, "title", e.target.value)} placeholder="Interactive Live Classes" />
                    </Field>
                  </div>
                </div>
                <Field label="Description">
                  <Textarea value={item.description} onChange={e => updateWhyChooseItem(i, "description", e.target.value)} placeholder="Short description of this feature..." rows={2} />
                </Field>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "navigation" && (
        <div className="space-y-4">
          <SectionCard title="Nav Links">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground">Links shown in the top navigation bar.</p>
              <Button variant="outline" size="sm" onClick={addNavLink} className="gap-1.5">
                <Plus className="h-4 w-4" /> Add Link
              </Button>
            </div>
            {config.nav.links.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-xl">
                No nav links. Click "Add Link" to add one.
              </div>
            )}
            {config.nav.links.map((link, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/30">
                <div className="flex-1 grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Label</Label>
                    <Input
                      value={link.label}
                      onChange={e => updateNavLink(i, "label", e.target.value)}
                      placeholder="e.g. Courses"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">URL / Path</Label>
                    <Input
                      value={link.href}
                      onChange={e => updateNavLink(i, "href", e.target.value)}
                      placeholder="e.g. /courses"
                    />
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeNavLink(i)}
                  className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive mt-4"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </SectionCard>

          <SectionCard title="Auth Buttons">
            <p className="text-xs text-muted-foreground -mt-2">Labels for the login buttons shown in the top-right corner.</p>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Student Login Button Text">
                <Input
                  value={config.nav.studentLoginText}
                  onChange={e => updateNavSetting("studentLoginText", e.target.value)}
                  placeholder="Student Login"
                />
              </Field>
              <Field label="Educator Login Button Text">
                <Input
                  value={config.nav.educatorLoginText}
                  onChange={e => updateNavSetting("educatorLoginText", e.target.value)}
                  placeholder="Educator Login"
                />
              </Field>
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === "categories" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Add exam categories shown on the homepage.</p>
            <Button variant="outline" size="sm" onClick={addCategory} className="gap-1.5">
              <Plus className="h-4 w-4" /> Add Category
            </Button>
          </div>
          {config.categories.map((cat, i) => (
            <SectionCard key={i} title={`Category ${i + 1}`}>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Name">
                  <Input value={cat.name} onChange={e => updateCategory(i, "name", e.target.value)} placeholder="UPSC Civil Services" />
                </Field>
                <Field label="Icon (emoji)">
                  <Input value={cat.icon} onChange={e => updateCategory(i, "icon", e.target.value)} placeholder="🏛️" />
                </Field>
                <Field label="Description">
                  <Input value={cat.description} onChange={e => updateCategory(i, "description", e.target.value)} placeholder="IAS, IPS, IFS preparation" />
                </Field>
                <Field label="Accent Color">
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      value={cat.color}
                      onChange={e => updateCategory(i, "color", e.target.value)}
                      className="h-9 w-16 rounded cursor-pointer border border-input"
                    />
                    <Input value={cat.color} onChange={e => updateCategory(i, "color", e.target.value)} placeholder="#6366f1" className="flex-1" />
                  </div>
                </Field>
              </div>
              <div className="flex justify-end pt-1">
                <Button variant="ghost" size="sm" onClick={() => removeCategory(i)} className="text-destructive gap-1.5 hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4" /> Remove
                </Button>
              </div>
            </SectionCard>
          ))}
          {config.categories.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm border border-dashed rounded-xl">
              No categories yet. Click "Add Category" to get started.
            </div>
          )}
        </div>
      )}

      {activeTab === "testimonials" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Student success stories shown on the homepage.</p>
            <Button variant="outline" size="sm" onClick={addTestimonial} className="gap-1.5">
              <Plus className="h-4 w-4" /> Add Testimonial
            </Button>
          </div>
          {config.testimonials.map((t, i) => (
            <SectionCard key={i} title={`Testimonial ${i + 1}`}>
              <div className="flex items-start gap-5">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div className="h-20 w-20 rounded-full border-2 border-border overflow-hidden bg-muted flex items-center justify-center text-2xl font-bold text-muted-foreground relative">
                    {t.avatar ? (
                      <img src={t.avatar} alt={t.name} className="w-full h-full object-cover" />
                    ) : (
                      <span>{(t.name?.[0] ?? "?").toUpperCase()}</span>
                    )}
                    {uploadingIdx === i && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full">
                        <Loader2 className="h-5 w-5 text-white animate-spin" />
                      </div>
                    )}
                  </div>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingIdx === i}
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) uploadTestimonialAvatar(i, file);
                        e.target.value = "";
                      }}
                    />
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-muted transition-colors font-medium">
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingIdx === i ? "Uploading…" : "Upload"}
                    </span>
                  </label>
                  {t.avatar && (
                    <button
                      onClick={() => updateTestimonial(i, "avatar", "")}
                      className="text-xs text-destructive hover:underline flex items-center gap-0.5"
                    >
                      <X className="h-3 w-3" /> Remove
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Student Name">
                      <Input value={t.name} onChange={e => updateTestimonial(i, "name", e.target.value)} placeholder="Priya Sharma" />
                    </Field>
                    <Field label="Role / Achievement">
                      <Input value={t.role} onChange={e => updateTestimonial(i, "role", e.target.value)} placeholder="IAS 2023 (Rank 42)" />
                    </Field>
                  </div>
                  <Field label="Star Rating (1–5)">
                    <Input type="number" min={1} max={5} value={t.rating} onChange={e => updateTestimonial(i, "rating", parseInt(e.target.value) || 5)} className="w-24" />
                  </Field>
                  <Field label="Testimonial Text">
                    <Textarea value={t.text} onChange={e => updateTestimonial(i, "text", e.target.value)} placeholder="Share their success story..." rows={2} />
                  </Field>
                </div>
              </div>
              <div className="flex justify-end pt-1 border-t border-border/50 mt-2">
                <Button variant="ghost" size="sm" onClick={() => removeTestimonial(i)} className="text-destructive gap-1.5 hover:bg-destructive/10">
                  <Trash2 className="h-4 w-4" /> Remove
                </Button>
              </div>
            </SectionCard>
          ))}
          {config.testimonials.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm border border-dashed rounded-xl">
              No testimonials yet. Click "Add Testimonial" to get started.
            </div>
          )}
        </div>
      )}

      {activeTab === "seo" && (
        <SectionCard title="SEO & Meta Tags">
          <Field label="Meta Title (browser tab & search results)">
            <Input value={config.seo.metaTitle} onChange={e => updateSeo("metaTitle", e.target.value)} placeholder="ShikshaLok — Learn from India's Best Educators" />
          </Field>
          <Field label="Meta Description (search snippet, max 160 chars)">
            <Textarea value={config.seo.metaDescription} onChange={e => updateSeo("metaDescription", e.target.value)} rows={2} placeholder="India's premier online learning platform..." />
            <p className="text-xs text-muted-foreground mt-1">{config.seo.metaDescription.length} / 160 characters</p>
          </Field>
          <Field label="Keywords (comma-separated)">
            <Input value={config.seo.keywords} onChange={e => updateSeo("keywords", e.target.value)} placeholder="UPSC, JEE, NEET, SSC, online learning" />
          </Field>
        </SectionCard>
      )}

      {activeTab === "footer" && (
        <div className="space-y-4">
          <SectionCard title="Footer Brand Section">
            <Field label="Brand Description">
              <Textarea
                value={config.footer.description || ""}
                onChange={e => updateFooter("description", e.target.value)}
                placeholder="India's premier online learning platform for competitive exams..."
                rows={3}
              />
            </Field>
            <p className="text-xs text-muted-foreground -mt-1">This appears beneath the logo/platform name in the footer.</p>
            <Field label="Copyright Text">
              <Input value={config.footer.copyright} onChange={e => updateFooter("copyright", e.target.value)} placeholder="© 2025 ShikshaLok. All rights reserved." />
            </Field>
            <Field label="Tagline (bottom bar)">
              <Input value={config.footer.tagline} onChange={e => updateFooter("tagline", e.target.value)} placeholder="Empowering India's next generation of leaders." />
            </Field>
          </SectionCard>
          <SectionCard title="Social Media Links">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Twitter / X URL">
                <Input value={config.footer.socialLinks.twitter} onChange={e => updateSocial("twitter", e.target.value)} placeholder="https://twitter.com/..." />
              </Field>
              <Field label="Instagram URL">
                <Input value={config.footer.socialLinks.instagram} onChange={e => updateSocial("instagram", e.target.value)} placeholder="https://instagram.com/..." />
              </Field>
              <Field label="YouTube URL">
                <Input value={config.footer.socialLinks.youtube} onChange={e => updateSocial("youtube", e.target.value)} placeholder="https://youtube.com/..." />
              </Field>
              <Field label="Telegram URL">
                <Input value={config.footer.socialLinks.telegram} onChange={e => updateSocial("telegram", e.target.value)} placeholder="https://t.me/..." />
              </Field>
            </div>
          </SectionCard>

          <SectionCard title="Quick Links Column">
            <Field label="Column Heading">
              <Input value={config.footer.quickLinksTitle || "Quick Links"} onChange={e => updateFooter("quickLinksTitle", e.target.value)} placeholder="Quick Links" />
            </Field>
            <div className="space-y-2 mt-2">
              {(config.footer.quickLinks || []).map((link, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input className="flex-1" value={link.title} onChange={e => updateQuickLink(i, "title", e.target.value)} placeholder="Link label" />
                  <Input className="flex-1" value={link.url} onChange={e => updateQuickLink(i, "url", e.target.value)} placeholder="/path or https://..." />
                  <Button size="icon" variant="ghost" onClick={() => removeQuickLink(i)} className="text-destructive shrink-0">✕</Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={addQuickLink} className="mt-1">+ Add Link</Button>
            </div>
          </SectionCard>

          <SectionCard title="Legal Links Column">
            <Field label="Column Heading">
              <Input value={config.footer.legalLinksTitle || "Legal"} onChange={e => updateFooter("legalLinksTitle", e.target.value)} placeholder="Legal" />
            </Field>
            <div className="space-y-2 mt-2">
              {(config.footer.legalLinks || []).map((link, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <Input className="flex-1" value={link.title} onChange={e => updateLegalLink(i, "title", e.target.value)} placeholder="Link label" />
                  <Input className="flex-1" value={link.url} onChange={e => updateLegalLink(i, "url", e.target.value)} placeholder="/path or https://..." />
                  <Button size="icon" variant="ghost" onClick={() => removeLegalLink(i)} className="text-destructive shrink-0">✕</Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={addLegalLink} className="mt-1">+ Add Link</Button>
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === "announcement" && (
        <SectionCard title="Announcement Banner">
          <div className="flex items-center gap-3 pb-2 border-b border-border">
            <Switch
              checked={config.announcement.enabled}
              onCheckedChange={v => updateAnnouncement("enabled", v)}
            />
            <div>
              <p className="text-sm font-medium">{config.announcement.enabled ? "Banner is visible" : "Banner is hidden"}</p>
              <p className="text-xs text-muted-foreground">Toggle to show/hide the announcement bar at the top of your website.</p>
            </div>
          </div>
          <Field label="Announcement Text">
            <Input value={config.announcement.text} onChange={e => updateAnnouncement("text", e.target.value)} placeholder="New UPSC batch starting April 15 — limited seats!" />
          </Field>
          <Field label="CTA Link (where clicking leads)">
            <Input value={config.announcement.link} onChange={e => updateAnnouncement("link", e.target.value)} placeholder="/courses" />
          </Field>
          {config.announcement.enabled && (
            <div className="mt-2 rounded-lg bg-primary/10 border border-primary/20 px-4 py-3 text-sm text-primary">
              Preview: {config.announcement.text || "(no text set)"}
            </div>
          )}
        </SectionCard>
      )}

      {activeTab === "custom-pages" && (
        <div className="space-y-4">
          <SectionCard title="Create New Page">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Page Title *">
                <Input
                  value={cpForm.title}
                  onChange={e => {
                    const t = e.target.value;
                    const autoSlug = t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
                    setCpForm(f => ({ ...f, title: t, slug: f.slug || autoSlug }));
                  }}
                  placeholder="About Us"
                />
              </Field>
              <Field label="Slug (URL path) *">
                <Input
                  value={cpForm.slug}
                  onChange={e => setCpForm(f => ({ ...f, slug: e.target.value }))}
                  placeholder="about-us"
                />
                <p className="text-xs text-muted-foreground">Accessible at <span className="font-mono">/website/p/{cpForm.slug || "slug"}</span></p>
              </Field>
            </div>
            <Field label="Content">
              <Textarea
                value={cpForm.content}
                onChange={e => setCpForm(f => ({ ...f, content: e.target.value }))}
                placeholder="Write the page content here..."
                rows={5}
              />
            </Field>
            <Field label="Header Image">
              {cpForm.imageUrl ? (
                <div className="relative group w-full aspect-[4/1] rounded-lg overflow-hidden border border-border">
                  <img src={cpForm.imageUrl} alt="Header" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setCpForm(f => ({ ...f, imageUrl: "" }))}
                    className="absolute top-2 right-2 bg-background/80 rounded-full p-1 text-destructive hover:bg-background"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className={cn("flex flex-col items-center gap-2 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors", cpImageUploading && "opacity-60 pointer-events-none")}>
                  <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadCpImage(f); }} />
                  {cpImageUploading ? <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /> : <ImagePlus className="h-6 w-6 text-muted-foreground" />}
                  <span className="text-xs text-muted-foreground">{cpImageUploading ? "Uploading…" : "Click to upload header image"}</span>
                </label>
              )}
            </Field>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Nav Label (shown in top nav)">
                <Input
                  value={cpForm.navLabel}
                  onChange={e => setCpForm(f => ({ ...f, navLabel: e.target.value }))}
                  placeholder={cpForm.title || "About Us"}
                />
              </Field>
              <div className="flex flex-col gap-4 pt-1">
                <div className="flex items-center gap-3">
                  <Switch checked={cpForm.showInNav} onCheckedChange={v => setCpForm(f => ({ ...f, showInNav: v }))} />
                  <Label className="text-sm">Show in website navigation</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={cpForm.isPublished} onCheckedChange={v => setCpForm(f => ({ ...f, isPublished: v }))} />
                  <Label className="text-sm">Published (visible to visitors)</Label>
                </div>
              </div>
            </div>
            {cpError && <p className="text-sm text-destructive">{cpError}</p>}
            <div className="flex justify-end pt-1">
              <Button onClick={createCustomPage} disabled={cpCreating} className="gap-2">
                {cpCreating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Create Page
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Existing Pages">
            {cpLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : customPages.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-xl">
                No custom pages yet. Create one above.
              </div>
            ) : (
              <div className="space-y-3">
                {customPages.map(page => (
                  <div key={page.id} className="flex items-start gap-3 p-4 rounded-lg border border-border bg-muted/30">
                    {page.imageUrl && (
                      <div className="shrink-0 w-14 h-14 rounded-md overflow-hidden border border-border">
                        <img src={page.imageUrl} alt={page.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm text-foreground">{page.title}</span>
                        <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">/p/{page.slug}</span>
                        {!page.isPublished && <span className="text-xs text-amber-600 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded">Draft</span>}
                        {page.showInNav && <span className="text-xs text-green-600 bg-green-50 dark:bg-green-950 px-2 py-0.5 rounded">In Nav: {page.navLabel || page.title}</span>}
                      </div>
                      {page.content && <p className="text-xs text-muted-foreground mt-1 truncate">{page.content}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`/website/p/${page.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Preview page"
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-muted text-muted-foreground"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                      <button
                        onClick={() => toggleCustomPagePublish(page)}
                        title={page.isPublished ? "Unpublish" : "Publish"}
                        className={cn("inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-muted", page.isPublished ? "text-green-600" : "text-muted-foreground")}
                      >
                        <Globe className="h-4 w-4" />
                      </button>
                      <div className="flex items-center gap-1">
                        <Switch
                          checked={page.showInNav}
                          onCheckedChange={() => toggleCustomPageNav(page)}
                        />
                        <Label className="text-xs text-muted-foreground">Nav</Label>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteCustomPage(page.id)}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <Button
          onClick={handleSave}
          disabled={updateMutation.isPending || saved || activeTab === "custom-pages"}
          className="gap-2"
        >
          {updateMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : saved ? (
            <CheckCircle className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saved ? "Saved!" : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
