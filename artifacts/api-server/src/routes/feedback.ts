import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, feedbackTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/feedback", async (_req, res): Promise<void> => {
  const rows = await db.select().from(feedbackTable).orderBy(desc(feedbackTable.createdAt));
  res.json(rows.map((r) => ({ ...r, id: String(r.id) })));
});

router.get("/feedback/course/:courseId", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(feedbackTable)
    .where(eq(feedbackTable.courseId, req.params.courseId))
    .orderBy(desc(feedbackTable.createdAt));
  res.json(rows.map((r) => ({ ...r, id: String(r.id) })));
});

router.post("/feedback", async (req, res): Promise<void> => {
  const { userId, userName, courseId, courseTitle, rating, comment } = req.body;
  if (!userId || !userName || !courseId || !rating) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  if (rating < 1 || rating > 5) {
    res.status(400).json({ error: "Rating must be between 1 and 5" });
    return;
  }
  // One review per user per course
  const existing = await db
    .select()
    .from(feedbackTable)
    .where(and(eq(feedbackTable.userId, userId), eq(feedbackTable.courseId, courseId)))
    .limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "Already reviewed", existing: { ...existing[0], id: String(existing[0].id) } });
    return;
  }
  const [row] = await db
    .insert(feedbackTable)
    .values({ userId, userName, courseId, courseTitle: courseTitle ?? "", rating: Number(rating), comment: comment ?? "" })
    .returning();
  res.status(201).json({ ...row, id: String(row.id) });
});

export default router;
