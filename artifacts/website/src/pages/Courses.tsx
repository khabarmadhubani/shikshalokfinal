import { Layout } from "@/components/Layout";
import { CourseCard } from "@/components/CourseCard";
import { useListCourses, getListCoursesQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, BookOpen, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useParsedSettings } from "@/hooks/use-settings";

export default function Courses() {
  const searchParams = new URLSearchParams(window.location.search);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>(searchParams.get("category") || "");
  const [sortBy, setSortBy] = useState("newest");

  const { config } = useParsedSettings();
  const configCategories: string[] = config.categories?.map((c: { name: string }) => c.name) || ["UPSC", "JEE", "NEET", "SSC"];

  const isFiltering = !!(search || (category && category !== "all"));

  const filteredParams = { category: category && category !== "all" ? category : undefined, search: search || undefined, limit: 50 };
  const allParams = { limit: 200 };

  // Fetch filtered results when searching/filtering
  const { data: filteredData, isLoading: filteredLoading } = useListCourses(filteredParams, {
    query: { enabled: isFiltering, queryKey: getListCoursesQueryKey(filteredParams) },
  });

  // Fetch all courses for category-wise view
  const { data: allCoursesData, isLoading: allLoading } = useListCourses(allParams, {
    query: { enabled: !isFiltering, queryKey: getListCoursesQueryKey(allParams) },
  });

  const isLoading = isFiltering ? filteredLoading : allLoading;

  // Group courses by category for the browse view
  const groupedByCategory = (() => {
    if (isFiltering) return null;
    const courses = allCoursesData?.courses ?? [];
    const map = new Map<string, typeof courses>();
    for (const course of courses) {
      const cat = course.category || "Other";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(course);
    }
    // Sort categories by count desc
    return Array.from(map.entries()).sort((a, b) => b[1].length - a[1].length);
  })();

  function handleCategoryClick(cat: string) {
    setCategory(cat === category ? "" : cat);
    setSearch("");
  }

  return (
    <Layout>
      {/* Header */}
      <div className="bg-primary/5 border-b">
        <div className="container mx-auto px-4 py-10 md:py-14">
          <h1 className="text-3xl md:text-4xl font-bold mb-3 text-foreground">Explore Courses</h1>
          <p className="text-muted-foreground max-w-2xl mb-6">
            Discover courses for every exam — browse by category or search directly.
          </p>
          {/* Search bar in header */}
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search courses, instructors, topics..."
              className="w-full pl-10 h-12 text-base rounded-xl bg-background border shadow-sm"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCategory(""); }}
            />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => { setCategory(""); setSearch(""); }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
              !category && !search
                ? "bg-primary text-primary-foreground border-primary shadow"
                : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
            }`}
          >
            All
          </button>
          {configCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategoryClick(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
                category === cat
                  ? "bg-primary text-primary-foreground border-primary shadow"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-[200px] w-full rounded-xl" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : isFiltering ? (
          /* ── Filtered / Search results ── */
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-muted-foreground">
                {filteredData?.total ?? 0} course{(filteredData?.total ?? 0) !== 1 ? "s" : ""} found
                {category ? ` in "${category}"` : ""}
                {search ? ` for "${search}"` : ""}
              </p>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-44 h-9 text-sm">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredData?.courses && filteredData.courses.length > 0 ? (
                filteredData.courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))
              ) : (
                <div className="col-span-full py-20 text-center border rounded-xl border-dashed bg-card/50">
                  <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4 opacity-30" />
                  <h3 className="text-xl font-medium mb-2">No courses found</h3>
                  <p className="text-muted-foreground mb-6">Try adjusting your search or filters.</p>
                  <Button variant="outline" onClick={() => { setSearch(""); setCategory(""); }}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </>
        ) : (
          /* ── Category-wise browse view ── */
          <div className="space-y-14">
            {groupedByCategory && groupedByCategory.length > 0 ? (
              groupedByCategory.map(([cat, courses]) => (
                <section key={cat}>
                  {/* Category header */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-bold">{cat}</h2>
                      <Badge variant="secondary" className="text-xs">{courses.length} courses</Badge>
                    </div>
                    <button
                      onClick={() => handleCategoryClick(cat)}
                      className="flex items-center gap-1 text-sm text-primary hover:underline font-medium"
                    >
                      View all <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  {/* Course grid — show up to 3 per category in browse mode */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {courses.slice(0, 3).map((course) => (
                      <CourseCard key={course.id} course={course} />
                    ))}
                  </div>
                  {courses.length > 3 && (
                    <div className="mt-4 text-center">
                      <button
                        onClick={() => handleCategoryClick(cat)}
                        className="text-sm text-primary hover:underline font-medium"
                      >
                        +{courses.length - 3} more courses in {cat}
                      </button>
                    </div>
                  )}
                </section>
              ))
            ) : (
              <div className="py-24 text-center border rounded-xl border-dashed bg-card/50">
                <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4 opacity-30" />
                <h3 className="text-xl font-medium mb-2">No courses available yet</h3>
                <p className="text-muted-foreground">Check back soon — new courses are added regularly.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
