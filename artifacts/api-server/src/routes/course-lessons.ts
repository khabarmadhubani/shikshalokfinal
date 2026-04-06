import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, courseLessonsTable, coursesTable } from "@workspace/db";

const router: IRouter = Router();

const formatL = (l: typeof courseLessonsTable.$inferSelect) => ({
  ...l,
  id: String(l.id),
  courseId: String(l.courseId),
  createdAt: l.createdAt.toISOString(),
});

router.get("/courses/:id/lessons", async (req, res): Promise<void> => {
  const courseId = parseInt(req.params.id);
  if (isNaN(courseId)) { res.status(400).json({ error: "Invalid course id" }); return; }
  const rows = await db
    .select()
    .from(courseLessonsTable)
    .where(eq(courseLessonsTable.courseId, courseId))
    .orderBy(asc(courseLessonsTable.orderIndex), asc(courseLessonsTable.id));
  res.json({ lessons: rows.map(formatL) });
});

router.post("/courses/:id/lessons", async (req, res): Promise<void> => {
  const courseId = parseInt(req.params.id);
  if (isNaN(courseId)) { res.status(400).json({ error: "Invalid course id" }); return; }

  const course = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId)).limit(1);
  if (!course.length) { res.status(404).json({ error: "Course not found" }); return; }

  const { title, type, videoUrl, pdfUrl, duration, orderIndex, content, thumbnailUrl } = req.body as Record<string, unknown>;
  if (!title || !type || !["video", "pdf", "quiz"].includes(String(type))) {
    res.status(400).json({ error: "Missing required fields: title, type (video|pdf|quiz)" });
    return;
  }

  const existing = await db.select().from(courseLessonsTable).where(eq(courseLessonsTable.courseId, courseId));
  const order = typeof orderIndex === "number" ? orderIndex : existing.length;

  const [l] = await db.insert(courseLessonsTable).values({
    courseId,
    title: String(title),
    type: String(type) as "video" | "pdf" | "quiz",
    videoUrl: videoUrl ? String(videoUrl) : undefined,
    pdfUrl: pdfUrl ? String(pdfUrl) : undefined,
    duration: duration ? String(duration) : "",
    orderIndex: order,
    content: content ?? null,
    thumbnailUrl: thumbnailUrl ? String(thumbnailUrl) : null,
  }).returning();

  res.status(201).json(formatL(l));
});

router.get("/courses/:id/lessons/:lid", async (req, res): Promise<void> => {
  const lid = parseInt(req.params.lid);
  if (isNaN(lid)) { res.status(400).json({ error: "Invalid lesson id" }); return; }
  const [lesson] = await db.select().from(courseLessonsTable).where(eq(courseLessonsTable.id, lid)).limit(1);
  if (!lesson) { res.status(404).json({ error: "Lesson not found" }); return; }
  res.json(formatL(lesson));
});

router.put("/courses/:id/lessons/:lid", async (req, res): Promise<void> => {
  const lid = parseInt(req.params.lid);
  if (isNaN(lid)) { res.status(400).json({ error: "Invalid lesson id" }); return; }
  const { title, type, videoUrl, pdfUrl, duration, orderIndex, content } = req.body as Record<string, unknown>;
  const update: Record<string, unknown> = {};
  if (title !== undefined) update.title = String(title);
  if (type !== undefined && ["video", "pdf", "quiz"].includes(String(type))) update.type = String(type);
  if (videoUrl !== undefined) update.videoUrl = videoUrl ? String(videoUrl) : null;
  if (pdfUrl !== undefined) update.pdfUrl = pdfUrl ? String(pdfUrl) : null;
  if (duration !== undefined) update.duration = String(duration);
  if (orderIndex !== undefined) update.orderIndex = Number(orderIndex);
  if (content !== undefined) update.content = content;
  const [lesson] = await db.update(courseLessonsTable).set(update).where(eq(courseLessonsTable.id, lid)).returning();
  if (!lesson) { res.status(404).json({ error: "Lesson not found" }); return; }
  res.json(formatL(lesson));
});

router.delete("/courses/:id/lessons/:lid", async (req, res): Promise<void> => {
  const lid = parseInt(req.params.lid);
  if (isNaN(lid)) { res.status(400).json({ error: "Invalid lesson id" }); return; }
  await db.delete(courseLessonsTable).where(eq(courseLessonsTable.id, lid));
  res.status(204).end();
});

export default router;
