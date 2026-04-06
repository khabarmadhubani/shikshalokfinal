import { Router, type IRouter } from "express";
import { ilike, eq, sql, count } from "drizzle-orm";
import { db, coursesTable, notificationsTable } from "@workspace/db";
import {
  ListCoursesQueryParams,
  ListCoursesResponse,
  CreateCourseBody,
  GetCourseParams,
  GetCourseResponse,
  UpdateCourseParams,
  UpdateCourseBody,
  UpdateCourseResponse,
  DeleteCourseParams,
  DeleteCourseResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const formatCourse = (c: typeof coursesTable.$inferSelect) => ({
  ...c,
  id: String(c.id),
  tags: c.tags ?? [],
  createdAt: c.createdAt.toISOString(),
});

router.get("/courses", async (req, res): Promise<void> => {
  const query = ListCoursesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { category, status, search, page = 1, limit = 20 } = query.data;
  const conditions = [];
  if (category) conditions.push(eq(coursesTable.category, category));
  if (status) conditions.push(eq(coursesTable.status, status));
  if (search) conditions.push(ilike(coursesTable.title, `%${search}%`));

  const offset = (Number(page) - 1) * Number(limit);
  const where = conditions.length > 0 ? sql`${conditions.reduce((acc, c) => sql`${acc} AND ${c}`)}` : undefined;
  const rows = await db.select().from(coursesTable).where(where).limit(Number(limit)).offset(offset).orderBy(coursesTable.createdAt);
  const [{ value: total }] = await db.select({ value: count() }).from(coursesTable).where(where);

  res.json(ListCoursesResponse.parse({ courses: rows.map(formatCourse), total, page: Number(page), limit: Number(limit) }));
});

router.post("/courses", async (req, res): Promise<void> => {
  const parsed = CreateCourseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [course] = await db.insert(coursesTable).values({ ...parsed.data, status: "draft" }).returning();
  if (course.status === "published") {
    db.insert(notificationsTable).values({
      title: "New Course Available",
      body: `"${course.title}" is now available${course.instructor ? ` by ${course.instructor}` : ""}. Check it out!`,
      type: "announcement",
      targetRole: "student",
      sentBy: "system",
      link: `/courses/${course.id}`,
    }).catch(() => {});
  }
  res.status(201).json(GetCourseResponse.parse(formatCourse(course)));
});

router.get("/courses/:id", async (req, res): Promise<void> => {
  const params = GetCourseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, Number(params.data.id)));
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  res.json(GetCourseResponse.parse(formatCourse(course)));
});

router.put("/courses/:id", async (req, res): Promise<void> => {
  const params = UpdateCourseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateCourseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [prev] = await db.select({ status: coursesTable.status }).from(coursesTable).where(eq(coursesTable.id, Number(params.data.id)));
  const [course] = await db.update(coursesTable).set(body.data).where(eq(coursesTable.id, Number(params.data.id))).returning();
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }
  if (body.data.status === "published" && prev?.status !== "published") {
    db.insert(notificationsTable).values({
      title: "New Course Available",
      body: `"${course.title}" is now available${course.instructor ? ` by ${course.instructor}` : ""}. Check it out!`,
      type: "announcement",
      targetRole: "student",
      sentBy: "system",
      link: `/courses/${course.id}`,
    }).catch(() => {});
  }
  res.json(UpdateCourseResponse.parse(formatCourse(course)));
});

router.delete("/courses/:id", async (req, res): Promise<void> => {
  const params = DeleteCourseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(coursesTable).where(eq(coursesTable.id, Number(params.data.id)));
  res.json(DeleteCourseResponse.parse({ success: true, message: "Course deleted" }));
});

router.post("/courses/:id/reel-view", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid course id" }); return; }
  const [updated] = await db
    .update(coursesTable)
    .set({ reelsViewCount: sql`${coursesTable.reelsViewCount} + 1` })
    .where(eq(coursesTable.id, id))
    .returning({ reelsViewCount: coursesTable.reelsViewCount });
  if (!updated) { res.status(404).json({ error: "Course not found" }); return; }
  res.json({ reelsViewCount: updated.reelsViewCount });
});

router.post("/courses/:id/like", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid course id" }); return; }
  const [updated] = await db
    .update(coursesTable)
    .set({ likesCount: sql`${coursesTable.likesCount} + 1` })
    .where(eq(coursesTable.id, id))
    .returning({ likesCount: coursesTable.likesCount });
  if (!updated) { res.status(404).json({ error: "Course not found" }); return; }
  res.json({ likesCount: updated.likesCount });
});

router.post("/courses/:id/unlike", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid course id" }); return; }
  const [updated] = await db
    .update(coursesTable)
    .set({ likesCount: sql`GREATEST(0, ${coursesTable.likesCount} - 1)` })
    .where(eq(coursesTable.id, id))
    .returning({ likesCount: coursesTable.likesCount });
  if (!updated) { res.status(404).json({ error: "Course not found" }); return; }
  res.json({ likesCount: updated.likesCount });
});

router.patch("/courses/:id/intro-video", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid course id" }); return; }
  const { introVideoUrl } = req.body as { introVideoUrl: string | null };
  const [updated] = await db
    .update(coursesTable)
    .set({ introVideoUrl: introVideoUrl ?? null })
    .where(eq(coursesTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Course not found" }); return; }
  res.json({ ...updated, id: String(updated.id) });
});

export default router;
