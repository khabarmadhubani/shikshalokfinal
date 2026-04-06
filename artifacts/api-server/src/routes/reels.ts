import { Router, type IRouter } from "express";
import { eq, sql, and, gte, count } from "drizzle-orm";
import { db, reelsTable } from "@workspace/db";

const router: IRouter = Router();

const formatReel = (r: typeof reelsTable.$inferSelect) => ({
  ...r,
  id: String(r.id),
  createdAt: r.createdAt.toISOString(),
});

router.get("/reels", async (req, res): Promise<void> => {
  const { educatorId, status = "active", limit = 50, page = 1 } = req.query;
  const conditions = [];
  if (status) conditions.push(eq(reelsTable.status, String(status)));
  if (educatorId) conditions.push(eq(reelsTable.educatorId, Number(educatorId)));

  const offset = (Number(page) - 1) * Number(limit);
  const where = conditions.length > 0
    ? conditions.reduce((acc, c) => and(acc, c)!)
    : undefined;

  const rows = await db
    .select()
    .from(reelsTable)
    .where(where)
    .limit(Number(limit))
    .offset(offset)
    .orderBy(sql`${reelsTable.likesCount} DESC, ${reelsTable.createdAt} DESC`);

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(reelsTable)
    .where(where);

  res.json({ reels: rows.map(formatReel), total, page: Number(page), limit: Number(limit) });
});

router.get("/reels/daily-count", async (req, res): Promise<void> => {
  const { educatorId } = req.query;
  if (!educatorId) {
    res.status(400).json({ error: "educatorId required" });
    return;
  }
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [{ value: todayCount }] = await db
    .select({ value: count() })
    .from(reelsTable)
    .where(
      and(
        eq(reelsTable.educatorId, Number(educatorId)),
        gte(reelsTable.createdAt, todayStart)
      )
    );

  res.json({ count: todayCount, remaining: Math.max(0, 10 - todayCount) });
});

router.get("/reels/:id", async (req, res): Promise<void> => {
  const reel = await db
    .select()
    .from(reelsTable)
    .where(eq(reelsTable.id, Number(req.params.id)))
    .limit(1);

  if (!reel.length) {
    res.status(404).json({ error: "Reel not found" });
    return;
  }
  res.json(formatReel(reel[0]));
});

router.post("/reels", async (req, res): Promise<void> => {
  const { title, description, videoUrl, thumbnailUrl, educatorName, educatorId, courseId } = req.body;

  if (!title || !videoUrl || !educatorName) {
    res.status(400).json({ error: "title, videoUrl and educatorName are required" });
    return;
  }

  if (educatorId) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const [{ value: todayCount }] = await db
      .select({ value: count() })
      .from(reelsTable)
      .where(
        and(
          eq(reelsTable.educatorId, Number(educatorId)),
          gte(reelsTable.createdAt, todayStart)
        )
      );
    if (todayCount >= 10) {
      res.status(429).json({ error: "Daily upload limit of 10 reels reached. Try again tomorrow." });
      return;
    }
  }

  const [reel] = await db
    .insert(reelsTable)
    .values({
      title,
      description: description || "",
      videoUrl,
      thumbnailUrl: thumbnailUrl || null,
      educatorName,
      educatorId: educatorId ? Number(educatorId) : null,
      courseId: courseId ? Number(courseId) : null,
    })
    .returning();

  res.status(201).json(formatReel(reel));
});

router.put("/reels/:id", async (req, res): Promise<void> => {
  const { title, description, thumbnailUrl, courseId, status } = req.body;

  const [updated] = await db
    .update(reelsTable)
    .set({
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(thumbnailUrl !== undefined && { thumbnailUrl }),
      ...(courseId !== undefined && { courseId: courseId ? Number(courseId) : null }),
      ...(status !== undefined && { status }),
    })
    .where(eq(reelsTable.id, Number(req.params.id)))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Reel not found" });
    return;
  }
  res.json(formatReel(updated));
});

router.delete("/reels/:id", async (req, res): Promise<void> => {
  const [deleted] = await db
    .delete(reelsTable)
    .where(eq(reelsTable.id, Number(req.params.id)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Reel not found" });
    return;
  }
  res.json({ success: true });
});

router.post("/reels/:id/view", async (req, res): Promise<void> => {
  const [updated] = await db
    .update(reelsTable)
    .set({ viewsCount: sql`${reelsTable.viewsCount} + 1` })
    .where(eq(reelsTable.id, Number(req.params.id)))
    .returning({ viewsCount: reelsTable.viewsCount });

  if (!updated) {
    res.status(404).json({ error: "Reel not found" });
    return;
  }
  res.json({ viewsCount: updated.viewsCount });
});

router.post("/reels/:id/like", async (req, res): Promise<void> => {
  const [updated] = await db
    .update(reelsTable)
    .set({ likesCount: sql`${reelsTable.likesCount} + 1` })
    .where(eq(reelsTable.id, Number(req.params.id)))
    .returning({ likesCount: reelsTable.likesCount });

  if (!updated) {
    res.status(404).json({ error: "Reel not found" });
    return;
  }
  res.json({ likesCount: updated.likesCount });
});

router.post("/reels/:id/unlike", async (req, res): Promise<void> => {
  const [updated] = await db
    .update(reelsTable)
    .set({ likesCount: sql`GREATEST(0, ${reelsTable.likesCount} - 1)` })
    .where(eq(reelsTable.id, Number(req.params.id)))
    .returning({ likesCount: reelsTable.likesCount });

  if (!updated) {
    res.status(404).json({ error: "Reel not found" });
    return;
  }
  res.json({ likesCount: updated.likesCount });
});

export default router;
