import { Router, type IRouter, type Request, type Response } from "express";
import { eq, ilike } from "drizzle-orm";
import { db, enrollmentsTable, coursesTable, educatorsTable } from "@workspace/db";

const router: IRouter = Router();

/* ─── POST /api/enrollments ─── */
/* Called after successful payment to record enrollment and update course stats */
router.post("/enrollments", async (req: Request, res: Response): Promise<void> => {
  const {
    studentName,
    studentEmail,
    userId,
    courseId,
    courseTitle,
    paidAmount,
    paymentId,
    paymentMethod,
  } = req.body as {
    studentName?: string;
    studentEmail?: string;
    userId?: number;
    courseId: number;
    courseTitle?: string;
    paidAmount?: number;
    paymentId?: string;
    paymentMethod?: string;
  };

  if (!courseId) {
    res.status(400).json({ error: "courseId is required" });
    return;
  }

  const existing = await db
    .select()
    .from(enrollmentsTable)
    .where(
      userId
        ? eq(enrollmentsTable.userId, userId) as ReturnType<typeof eq>
        : eq(enrollmentsTable.studentEmail, studentEmail ?? "")
    )
    .then(rows => rows.find(r => r.courseId === courseId));

  if (existing) {
    res.json({ enrollment: existing, alreadyEnrolled: true });
    return;
  }

  const [course] = await db.select().from(coursesTable).where(eq(coursesTable.id, courseId));

  const [enrollment] = await db.insert(enrollmentsTable).values({
    studentName: studentName ?? "",
    studentEmail: studentEmail ?? "",
    userId: userId ?? null,
    courseId,
    courseTitle: courseTitle ?? course?.title ?? "",
    paidAmount: paidAmount ?? 0,
    paymentId: paymentId ?? "",
    paymentMethod: paymentMethod ?? "free",
    status: "completed",
  }).returning();

  await db
    .update(coursesTable)
    .set({
      studentsCount: (course?.studentsCount ?? 0) + 1,
      revenue: (course?.revenue ?? 0) + (paidAmount ?? 0),
    })
    .where(eq(coursesTable.id, courseId));

  res.status(201).json({ enrollment, alreadyEnrolled: false });
});

/* ─── GET /api/enrollments ─── */
/* Get enrollments for a specific courseId or userId */
router.get("/enrollments", async (req: Request, res: Response): Promise<void> => {
  const { courseId, userId } = req.query as Record<string, string>;

  if (courseId) {
    const rows = await db
      .select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.courseId, Number(courseId)))
      .orderBy(enrollmentsTable.createdAt);
    res.json({ enrollments: rows, total: rows.length });
    return;
  }

  if (userId) {
    const rows = await db
      .select()
      .from(enrollmentsTable)
      .where(eq(enrollmentsTable.userId, Number(userId)))
      .orderBy(enrollmentsTable.createdAt);
    res.json({ enrollments: rows, total: rows.length });
    return;
  }

  // No filter — return all enrollments (admin use)
  const rows = await db
    .select()
    .from(enrollmentsTable)
    .orderBy(enrollmentsTable.createdAt);
  res.json({ enrollments: rows, total: rows.length });
});

/* ─── GET /api/educator/enrollments ─── */
/* Returns all enrollments for courses taught by an educator */
router.get("/educator/enrollments", async (req: Request, res: Response): Promise<void> => {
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
    res.json({ enrollments: [], total: 0, totalRevenue: 0 });
    return;
  }

  const courses = await db
    .select()
    .from(coursesTable)
    .where(ilike(coursesTable.instructor, `%${educator.name}%`));

  if (courses.length === 0) {
    res.json({ enrollments: [], total: 0, totalRevenue: 0 });
    return;
  }

  const courseIds = courses.map(c => c.id);

  const allEnrollments = await db
    .select()
    .from(enrollmentsTable)
    .orderBy(enrollmentsTable.createdAt);

  const enrollments = allEnrollments.filter(e => courseIds.includes(e.courseId));

  const totalRevenue = enrollments.reduce((s, e) => s + e.paidAmount, 0);

  const byDate: Record<string, { count: number; revenue: number }> = {};
  for (const e of enrollments) {
    const day = e.createdAt.toISOString().slice(0, 10);
    if (!byDate[day]) byDate[day] = { count: 0, revenue: 0 };
    byDate[day].count++;
    byDate[day].revenue += e.paidAmount;
  }

  const dailyData = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => ({ date, ...v }));

  res.json({ enrollments, total: enrollments.length, totalRevenue, dailyData, courses });
});

export default router;
