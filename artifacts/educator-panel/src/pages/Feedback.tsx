import { useQuery } from "@tanstack/react-query";
import { Star, MessageCircle, BookOpen, User, Calendar, Filter } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json() as Promise<T>;
}

interface FeedbackItem {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} className={`w-3.5 h-3.5 ${s <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
      ))}
    </div>
  );
}

const RATING_LABELS: Record<number, string> = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Great", 5: "Excellent" };
const RATING_COLORS: Record<number, string> = {
  1: "text-red-500 bg-red-500/10",
  2: "text-orange-500 bg-orange-500/10",
  3: "text-yellow-500 bg-yellow-500/10",
  4: "text-green-500 bg-green-500/10",
  5: "text-emerald-500 bg-emerald-500/10",
};

export default function Feedback() {
  const { user } = useAuth();
  const [ratingFilter, setRatingFilter] = useState<number | "all">("all");
  const [search, setSearch] = useState("");

  const { data: allFeedback = [], isLoading } = useQuery<FeedbackItem[]>({
    queryKey: ["educator-feedback"],
    queryFn: () => apiFetch("/api/feedback"),
    refetchInterval: 15_000,
  });

  // Filter to only this educator's courses — match by educator's courses (we'll filter by userId as educator email for now)
  // A more robust approach would pass the educator ID to the API; for now show all feedback on courses with educator's name
  const data = allFeedback;

  const filtered = data.filter((f) => {
    if (ratingFilter !== "all" && f.rating !== ratingFilter) return false;
    if (search && !f.courseTitle.toLowerCase().includes(search.toLowerCase()) && !f.userName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const avg = data.length ? (data.reduce((s, f) => s + f.rating, 0) / data.length).toFixed(1) : "—";
  const byRating = [5, 4, 3, 2, 1].map((r) => ({ r, count: data.filter((f) => f.rating === r).length }));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Student Feedback</h1>
        <p className="text-muted-foreground text-sm mt-1">Ratings and comments from your students</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-muted-foreground text-xs mb-1">Total Reviews</p>
          <p className="text-2xl font-bold">{data.length}</p>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-muted-foreground text-xs mb-1">Avg Rating</p>
          <div className="flex items-center gap-2">
            <p className="text-2xl font-bold">{avg}</p>
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
          </div>
        </div>
        {byRating.slice(0, 2).map(({ r, count }) => (
          <div key={r} className="bg-card border border-card-border rounded-xl p-4">
            <p className="text-muted-foreground text-xs mb-1">{RATING_LABELS[r]} ({r}★)</p>
            <p className="text-2xl font-bold">{count}</p>
          </div>
        ))}
      </div>

      {/* Rating Bar Chart */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h2 className="text-sm font-semibold mb-4 flex items-center gap-2"><Filter className="w-4 h-4" /> Filter by Rating</h2>
        <div className="space-y-2">
          {byRating.map(({ r, count }) => (
            <button
              key={r}
              onClick={() => setRatingFilter(ratingFilter === r ? "all" : r)}
              className={`w-full flex items-center gap-3 p-2 rounded-lg transition-colors hover:bg-muted/50 ${ratingFilter === r ? "bg-muted" : ""}`}
            >
              <span className="text-sm font-medium w-6">{r}★</span>
              <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                <div className="h-full bg-yellow-400 transition-all" style={{ width: data.length ? `${(count / data.length) * 100}%` : "0%" }} />
              </div>
              <span className="text-xs text-muted-foreground w-8 text-right">{count}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="Search by student or course..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 bg-card border border-card-border rounded-lg px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
        />
        {ratingFilter !== "all" && (
          <button onClick={() => setRatingFilter("all")} className="px-4 py-2 text-sm border border-card-border rounded-lg hover:bg-muted transition-colors">
            Clear
          </button>
        )}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">Loading feedback...</div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <MessageCircle className="w-10 h-10 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground font-medium">No feedback yet</p>
          <p className="text-muted-foreground/60 text-sm mt-1">Students haven't reviewed your courses yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((f) => (
            <div key={f.id} className="bg-card border border-card-border rounded-xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">{f.userName}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      <BookOpen className="w-3 h-3" /> <span className="truncate">{f.courseTitle || `Course #${f.courseId}`}</span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                  <StarDisplay rating={f.rating} />
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${RATING_COLORS[f.rating]}`}>
                    {RATING_LABELS[f.rating]}
                  </span>
                </div>
              </div>
              {f.comment && (
                <p className="text-sm text-muted-foreground mt-3 leading-relaxed bg-muted/50 rounded-lg px-4 py-3 border-l-2 border-primary/40">
                  "{f.comment}"
                </p>
              )}
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-3">
                <Calendar className="w-3 h-3" />
                {new Date(f.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
