import { Router, type IRouter } from "express";
import { eq, ilike, sql, count } from "drizzle-orm";
import { db, educatorsTable, coursesTable, notificationsTable } from "@workspace/db";

const router: IRouter = Router();

const formatCourse = (c: typeof coursesTable.$inferSelect) => ({
  ...c,
  id: String(c.id),
  tags: c.tags ?? [],
  createdAt: c.createdAt.toISOString(),
});

router.get("/educator/courses", async (req, res): Promise<void> => {
  const { educatorId } = req.query as Record<string, string>;

  if (!educatorId) {
    res.status(400).json({ error: "educatorId is required" });
    return;
  }

  const [educator] = await db
    .select()
    .from(educatorsTable)
    .where(eq(educatorsTable.id, Number(educatorId)));

  if (!educator) {
    res.json({ courses: [], total: 0 });
    return;
  }

  const fullName = `${educator.name} ${educator.lastName}`.trim();
  const rows = await db
    .select()
    .from(coursesTable)
    .where(ilike(coursesTable.instructor, `%${educator.name}%`))
    .orderBy(coursesTable.createdAt);

  res.json({ courses: rows.map(formatCourse), total: rows.length });
});

router.post("/educator/courses", async (req, res): Promise<void> => {
  const {
    title, category, description, price, isFree, isPremium, status,
    duration, tags, educatorId, instructor, thumbnailUrl, introVideoUrl,
  } = req.body as Record<string, unknown>;

  if (!title || !category) {
    res.status(400).json({ error: "title and category are required" });
    return;
  }

  let instructorName = instructor as string | undefined;
  if (!instructorName && educatorId) {
    const [edu] = await db
      .select()
      .from(educatorsTable)
      .where(eq(educatorsTable.id, Number(educatorId)));
    instructorName = edu ? `${edu.name} ${edu.lastName}`.trim() : "Educator";
  }

  const [course] = await db.insert(coursesTable).values({
    title: String(title),
    category: String(category),
    description: description ? String(description) : "",
    price: typeof price === "number" ? price : Number(price) || 0,
    isFree: isFree === true || isFree === "true",
    isPremium: isPremium === true || isPremium === "true",
    status: String(status ?? "draft"),
    duration: duration ? String(duration) : "0h 0m",
    tags: Array.isArray(tags) ? tags : [],
    instructor: instructorName ?? "Educator",
    rating: 0,
    studentsCount: 0,
    lessonsCount: 0,
    revenue: 0,
    thumbnailUrl: thumbnailUrl ? String(thumbnailUrl) : null,
    introVideoUrl: introVideoUrl ? String(introVideoUrl) : null,
  }).returning();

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

  res.status(201).json(formatCourse(course));
});

router.get("/educator/stats", async (req, res): Promise<void> => {
  const { educatorId } = req.query as Record<string, string>;

  if (!educatorId) {
    res.status(400).json({ error: "educatorId is required" });
    return;
  }

  const [educator] = await db
    .select()
    .from(educatorsTable)
    .where(eq(educatorsTable.id, Number(educatorId)));

  if (!educator) {
    res.json({ totalCourses: 0, totalStudents: 0, totalRevenue: 0, avgRating: 0 });
    return;
  }

  const courses = await db
    .select()
    .from(coursesTable)
    .where(ilike(coursesTable.instructor, `%${educator.name}%`));

  const totalCourses = courses.length;
  const totalStudents = courses.reduce((s, c) => s + c.studentsCount, 0);
  const totalRevenue = courses.reduce((s, c) => s + c.revenue, 0);
  const ratedCourses = courses.filter(c => c.rating > 0);
  const avgRating = ratedCourses.length > 0
    ? ratedCourses.reduce((s, c) => s + c.rating, 0) / ratedCourses.length
    : 0;

  res.json({ totalCourses, totalStudents, totalRevenue, avgRating });
});

export default router;
