import { Router, type IRouter } from "express";
import { eq, asc } from "drizzle-orm";
import { db, testQuestionsTable, testsTable } from "@workspace/db";

const router: IRouter = Router();

const formatQ = (q: typeof testQuestionsTable.$inferSelect) => ({
  ...q,
  id: String(q.id),
  testId: String(q.testId),
  createdAt: q.createdAt.toISOString(),
});

router.get("/tests/:id/questions", async (req, res): Promise<void> => {
  const testId = parseInt(req.params.id);
  if (isNaN(testId)) { res.status(400).json({ error: "Invalid test id" }); return; }
  const rows = await db
    .select()
    .from(testQuestionsTable)
    .where(eq(testQuestionsTable.testId, testId))
    .orderBy(asc(testQuestionsTable.orderIndex), asc(testQuestionsTable.id));
  res.json({ questions: rows.map(formatQ) });
});

router.post("/tests/:id/questions", async (req, res): Promise<void> => {
  const testId = parseInt(req.params.id);
  if (isNaN(testId)) { res.status(400).json({ error: "Invalid test id" }); return; }

  const test = await db.select().from(testsTable).where(eq(testsTable.id, testId)).limit(1);
  if (!test.length) { res.status(404).json({ error: "Test not found" }); return; }

  const { text, options, correctIndex, explanation, subject, orderIndex } = req.body as Record<string, unknown>;
  if (!text || !Array.isArray(options) || options.length < 2 || typeof correctIndex !== "number") {
    res.status(400).json({ error: "Missing required fields: text, options (array), correctIndex (number)" });
    return;
  }

  const existing = await db.select().from(testQuestionsTable).where(eq(testQuestionsTable.testId, testId));
  const order = typeof orderIndex === "number" ? orderIndex : existing.length;

  const [q] = await db.insert(testQuestionsTable).values({
    testId,
    text: String(text),
    options: options as string[],
    correctIndex: correctIndex as number,
    explanation: explanation ? String(explanation) : undefined,
    subject: subject ? String(subject) : undefined,
    orderIndex: order,
  }).returning();

  res.status(201).json(formatQ(q));
});

router.delete("/tests/:id/questions/:qid", async (req, res): Promise<void> => {
  const qid = parseInt(req.params.qid);
  if (isNaN(qid)) { res.status(400).json({ error: "Invalid question id" }); return; }
  await db.delete(testQuestionsTable).where(eq(testQuestionsTable.id, qid));
  res.status(204).end();
});

export default router;
