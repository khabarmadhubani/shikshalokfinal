import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, certificatesTable } from "@workspace/db";

const router: IRouter = Router();

const fmt = (c: typeof certificatesTable.$inferSelect) => ({
  ...c,
  id: String(c.id),
  createdAt: c.createdAt.toISOString(),
});

// GET /api/certificates — list all or filter by studentId / courseId
router.get("/certificates", async (req, res): Promise<void> => {
  const { studentId, courseId } = req.query as Record<string, string>;
  let rows = await db.select().from(certificatesTable).orderBy(desc(certificatesTable.createdAt));
  if (studentId) rows = rows.filter((r) => r.studentId === Number(studentId));
  if (courseId) rows = rows.filter((r) => r.courseId === Number(courseId));
  res.json({ certificates: rows.map(fmt), total: rows.length });
});

// GET /api/certificates/:id — get single certificate
router.get("/certificates/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [cert] = await db.select().from(certificatesTable).where(eq(certificatesTable.id, id));
  if (!cert) { res.status(404).json({ error: "Not found" }); return; }
  res.json(fmt(cert));
});

// POST /api/certificates — issue a certificate
router.post("/certificates", async (req, res): Promise<void> => {
  const { studentId, studentName, studentEmail, courseId, courseTitle, issuedBy, templateStyle, logoUrl } =
    req.body as Record<string, unknown>;
  if (!studentId || !courseId || !issuedBy) {
    res.status(400).json({ error: "Missing required fields: studentId, courseId, issuedBy" });
    return;
  }
  // Check if already issued
  const existing = await db
    .select()
    .from(certificatesTable)
    .where(eq(certificatesTable.studentId, Number(studentId)));
  const alreadyIssued = existing.find((c) => c.courseId === Number(courseId));
  if (alreadyIssued) {
    res.status(409).json({ error: "Certificate already issued for this student and course", certificate: fmt(alreadyIssued) });
    return;
  }
  const [cert] = await db.insert(certificatesTable).values({
    studentId: Number(studentId),
    studentName: String(studentName ?? ""),
    studentEmail: String(studentEmail ?? ""),
    courseId: Number(courseId),
    courseTitle: String(courseTitle ?? ""),
    issuedBy: String(issuedBy),
    templateStyle: String(templateStyle ?? "classic"),
    logoUrl: String(logoUrl ?? ""),
    status: "issued",
  }).returning();
  res.status(201).json(fmt(cert));
});

// DELETE /api/certificates/:id — revoke
router.delete("/certificates/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(certificatesTable).where(eq(certificatesTable.id, id));
  res.status(204).end();
});

export default router;
