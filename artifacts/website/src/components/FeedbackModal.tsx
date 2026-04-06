import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, CheckCircle, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
}

interface FeedbackRow {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const LABELS: Record<number, string> = { 1: "Poor", 2: "Fair", 3: "Good", 4: "Great", 5: "Excellent!" };

export function FeedbackModal({ open, onClose, userId, userName, courseId, courseTitle }: Props) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [existing, setExisting] = useState<FeedbackRow | null>(null);
  const [checking, setChecking] = useState(false);

  // When modal opens, check if user already reviewed this course
  useEffect(() => {
    if (!open || !courseId || !userId) return;
    setChecking(true);
    fetch(`/api/feedback/course/${courseId}`)
      .then((r) => r.json())
      .then((rows: FeedbackRow[]) => {
        const mine = rows.find((r) => r.userId === userId) ?? null;
        setExisting(mine);
      })
      .catch(() => setExisting(null))
      .finally(() => setChecking(false));
  }, [open, courseId, userId]);

  const reset = () => { setRating(0); setHover(0); setComment(""); setDone(false); setExisting(null); };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async () => {
    if (!rating) return;
    setLoading(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, userName, courseId, courseTitle, rating, comment }),
      });
      if (res.status === 409) {
        const data = await res.json();
        setExisting(data.existing);
        return;
      }
      setDone(true);
      setTimeout(() => handleClose(), 2000);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg">Rate this Course</DialogTitle>
        </DialogHeader>

        {checking ? (
          <div className="flex items-center justify-center py-10">
            <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          </div>
        ) : existing ? (
          /* Already reviewed — show their review read-only */
          <div className="space-y-4 pt-1">
            <div className="flex items-center gap-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 px-4 py-3">
              <CheckCircle className="h-4 w-4 text-yellow-600 shrink-0" />
              <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400">You've already rated this course</p>
            </div>
            <p className="text-sm text-muted-foreground border-l-2 border-primary pl-3 py-0.5">{courseTitle}</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={cn("h-8 w-8", s <= existing.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/20")}
                />
              ))}
              <span className="ml-2 text-sm font-semibold text-yellow-600">{LABELS[existing.rating]}</span>
            </div>
            {existing.comment ? (
              <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm text-muted-foreground flex gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground/60" />
                <span>{existing.comment}</span>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">No comment added.</p>
            )}
            <p className="text-xs text-muted-foreground">
              Submitted on {new Date(existing.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <Button className="w-full" variant="outline" onClick={handleClose}>Close</Button>
          </div>
        ) : done ? (
          <div className="flex flex-col items-center gap-3 py-8">
            <CheckCircle className="h-14 w-14 text-green-500" />
            <p className="text-xl font-bold">Thank you!</p>
            <p className="text-muted-foreground text-sm text-center">Your feedback has been submitted successfully.</p>
          </div>
        ) : (
          <div className="space-y-5 pt-1">
            {/* Course name */}
            <p className="text-sm text-muted-foreground border-l-2 border-primary pl-3 py-0.5">{courseTitle}</p>

            {/* Star picker */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Your Rating</p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    onMouseEnter={() => setHover(s)}
                    onMouseLeave={() => setHover(0)}
                    onClick={() => setRating(s)}
                    className="transition-transform hover:scale-110 focus:outline-none"
                  >
                    <Star
                      className={cn(
                        "h-9 w-9 transition-colors",
                        s <= (hover || rating)
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-muted-foreground/30"
                      )}
                    />
                  </button>
                ))}
                {(hover || rating) > 0 && (
                  <span className="text-sm font-semibold text-yellow-600 ml-1">
                    {LABELS[hover || rating]}
                  </span>
                )}
              </div>
            </div>

            {/* Comment */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Comment <span className="text-muted-foreground font-normal">(optional)</span></p>
              <Textarea
                placeholder="Share what you liked or how we could improve..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <Button variant="outline" className="flex-1" onClick={handleClose} disabled={loading}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleSubmit}
                disabled={!rating || loading}
              >
                {loading ? "Submitting..." : "Submit Feedback"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
