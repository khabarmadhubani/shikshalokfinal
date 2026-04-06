import { Router, type IRouter } from "express";
import { eq, desc, sql, and } from "drizzle-orm";
import {
  db,
  qbankSubjectsTable,
  qbankSubCategoriesTable,
  qbankQuestionsTable,
  qbankQuizzesTable,
  qbankAttemptsTable,
} from "@workspace/db";

const router: IRouter = Router();

const fmtSubject = (s: typeof qbankSubjectsTable.$inferSelect) => ({
  ...s,
  id: String(s.id),
  createdAt: s.createdAt.toISOString(),
  updatedAt: s.updatedAt.toISOString(),
});

const fmtQuestion = (q: typeof qbankQuestionsTable.$inferSelect) => ({
  ...q,
  id: String(q.id),
  subjectId: String(q.subjectId),
  subCategoryId: q.subCategoryId ? String(q.subCategoryId) : null,
  createdAt: q.createdAt.toISOString(),
  updatedAt: q.updatedAt.toISOString(),
});

const fmtQuiz = (q: typeof qbankQuizzesTable.$inferSelect) => ({
  ...q,
  id: String(q.id),
  subjectId: String(q.subjectId),
  createdAt: q.createdAt.toISOString(),
  updatedAt: q.updatedAt.toISOString(),
});

const fmtAttempt = (a: typeof qbankAttemptsTable.$inferSelect) => ({
  ...a,
  id: String(a.id),
  userId: String(a.userId),
  quizId: a.quizId ? String(a.quizId) : null,
  subjectId: String(a.subjectId),
  completedAt: a.completedAt.toISOString(),
});

// ── Subjects ───────────────────────────────────────────────────────────────────

router.get("/qbank/subjects", async (_req, res): Promise<void> => {
  const rows = await db.select().from(qbankSubjectsTable).orderBy(qbankSubjectsTable.name);
  // Compute real live question counts per subject
  const counts = await db
    .select({ subjectId: qbankQuestionsTable.subjectId, count: sql<number>`count(*)::int` })
    .from(qbankQuestionsTable)
    .groupBy(qbankQuestionsTable.subjectId);
  const countMap: Record<number, number> = {};
  for (const c of counts) countMap[c.subjectId] = c.count;
  const subjects = rows.map(s => ({ ...fmtSubject(s), totalQuestions: countMap[s.id] ?? 0 }));
  res.json({ subjects, total: rows.length });
});

router.post("/qbank/subjects", async (req, res): Promise<void> => {
  const { name, icon, description, color } = req.body;
  if (!name) { res.status(400).json({ error: "name is required" }); return; }
  const [row] = await db.insert(qbankSubjectsTable).values({ name, icon: icon || "📚", description, color: color || "#6366f1" }).returning();
  res.status(201).json(fmtSubject(row));
});

router.put("/qbank/subjects/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  const { name, icon, description, color, status } = req.body;
  const [row] = await db.update(qbankSubjectsTable).set({ name, icon, description, color, status }).where(eq(qbankSubjectsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Subject not found" }); return; }
  res.json(fmtSubject(row));
});

router.delete("/qbank/subjects/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  await db.delete(qbankSubjectsTable).where(eq(qbankSubjectsTable.id, id));
  res.json({ success: true });
});

// ── Sub-Categories ─────────────────────────────────────────────────────────────

const fmtSubCat = (s: typeof qbankSubCategoriesTable.$inferSelect) => ({
  ...s,
  id: String(s.id),
  subjectId: String(s.subjectId),
  createdAt: s.createdAt.toISOString(),
  updatedAt: s.updatedAt.toISOString(),
});

router.get("/qbank/sub-categories", async (req, res): Promise<void> => {
  const { subjectId } = req.query as Record<string, string>;
  const rows = await db
    .select({
      sc: qbankSubCategoriesTable,
      questionCount: sql<number>`count(${qbankQuestionsTable.id})::int`,
    })
    .from(qbankSubCategoriesTable)
    .leftJoin(qbankQuestionsTable, eq(qbankQuestionsTable.subCategoryId, qbankSubCategoriesTable.id))
    .where(subjectId ? eq(qbankSubCategoriesTable.subjectId, Number(subjectId)) : undefined)
    .groupBy(qbankSubCategoriesTable.id)
    .orderBy(qbankSubCategoriesTable.name);
  const subCategories = rows.map(r => ({
    ...fmtSubCat(r.sc),
    totalQuestions: r.questionCount,
  }));
  res.json({ subCategories, total: subCategories.length });
});

router.post("/qbank/sub-categories", async (req, res): Promise<void> => {
  const { subjectId, name, icon, description, color } = req.body;
  if (!subjectId || !name) { res.status(400).json({ error: "subjectId and name are required" }); return; }
  const [row] = await db.insert(qbankSubCategoriesTable).values({
    subjectId: Number(subjectId), name, icon: icon || "📁", description, color: color || "#6366f1",
  }).returning();
  res.status(201).json(fmtSubCat(row));
});

router.put("/qbank/sub-categories/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  const { name, icon, description, color, status } = req.body;
  const [row] = await db.update(qbankSubCategoriesTable).set({ name, icon, description, color, status })
    .where(eq(qbankSubCategoriesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Sub-category not found" }); return; }
  res.json(fmtSubCat(row));
});

router.delete("/qbank/sub-categories/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  await db.delete(qbankSubCategoriesTable).where(eq(qbankSubCategoriesTable.id, id));
  res.json({ success: true });
});

// ── Questions ──────────────────────────────────────────────────────────────────

router.get("/qbank/questions", async (req, res): Promise<void> => {
  const { subjectId, subCategoryId, difficulty, page = "1", limit = "50" } = req.query as Record<string, string>;
  const conditions = [];
  if (subjectId)    conditions.push(eq(qbankQuestionsTable.subjectId, Number(subjectId)));
  if (subCategoryId) conditions.push(eq(qbankQuestionsTable.subCategoryId, Number(subCategoryId)));
  if (difficulty)   conditions.push(eq(qbankQuestionsTable.difficulty, difficulty));
  const offset = (Number(page) - 1) * Number(limit);
  const rows = await db.select().from(qbankQuestionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(qbankQuestionsTable.createdAt))
    .limit(Number(limit)).offset(offset);
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(qbankQuestionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);
  res.json({ questions: rows.map(fmtQuestion), total });
});

router.post("/qbank/questions", async (req, res): Promise<void> => {
  const { subjectId, subCategoryId, questionText, options, correctIndex, explanation, difficulty, tags, isDaily, imageUrl } = req.body;
  if (!subjectId || !questionText || !options) {
    res.status(400).json({ error: "subjectId, questionText, options are required" }); return;
  }
  const [row] = await db.insert(qbankQuestionsTable).values({
    subjectId: Number(subjectId),
    subCategoryId: subCategoryId ? Number(subCategoryId) : null,
    questionText, options, correctIndex: Number(correctIndex) || 0,
    explanation, difficulty: difficulty || "medium", tags: tags || [],
    isDaily: Boolean(isDaily), imageUrl: imageUrl || null,
  }).returning();
  await db.update(qbankSubjectsTable).set({ totalQuestions: sql`${qbankSubjectsTable.totalQuestions} + 1` }).where(eq(qbankSubjectsTable.id, Number(subjectId)));
  res.status(201).json(fmtQuestion(row));
});

router.post("/qbank/questions/bulk", async (req, res): Promise<void> => {
  const { questions } = req.body;
  if (!Array.isArray(questions) || questions.length === 0) {
    res.status(400).json({ error: "questions array is required" }); return;
  }
  const rows = await db.insert(qbankQuestionsTable).values(
    questions.map((q: typeof qbankQuestionsTable.$inferInsert) => ({
      subjectId: Number(q.subjectId), questionText: q.questionText, options: q.options,
      correctIndex: Number(q.correctIndex) || 0, explanation: q.explanation,
      difficulty: q.difficulty || "medium", tags: q.tags || [],
    }))
  ).returning();
  const subjectGroups = rows.reduce((acc: Record<number, number>, r) => {
    acc[r.subjectId] = (acc[r.subjectId] || 0) + 1; return acc;
  }, {});
  for (const [sid, cnt] of Object.entries(subjectGroups)) {
    await db.update(qbankSubjectsTable).set({ totalQuestions: sql`${qbankSubjectsTable.totalQuestions} + ${cnt}` }).where(eq(qbankSubjectsTable.id, Number(sid)));
  }
  res.status(201).json({ questions: rows.map(fmtQuestion), count: rows.length });
});

router.put("/qbank/questions/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  const { subCategoryId, questionText, options, correctIndex, explanation, difficulty, tags, isDaily, imageUrl } = req.body;
  const [row] = await db.update(qbankQuestionsTable).set({
    subCategoryId: subCategoryId ? Number(subCategoryId) : null,
    questionText, options, correctIndex, explanation, difficulty, tags, isDaily,
    imageUrl: imageUrl !== undefined ? (imageUrl || null) : undefined,
  }).where(eq(qbankQuestionsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Question not found" }); return; }
  res.json(fmtQuestion(row));
});

router.delete("/qbank/questions/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  const [q] = await db.select().from(qbankQuestionsTable).where(eq(qbankQuestionsTable.id, id));
  if (q) {
    await db.delete(qbankQuestionsTable).where(eq(qbankQuestionsTable.id, id));
    await db.update(qbankSubjectsTable).set({ totalQuestions: sql`greatest(0, ${qbankSubjectsTable.totalQuestions} - 1)` }).where(eq(qbankSubjectsTable.id, q.subjectId));
  }
  res.json({ success: true });
});

// ── Quizzes ────────────────────────────────────────────────────────────────────

router.get("/qbank/quizzes", async (req, res): Promise<void> => {
  const { subjectId } = req.query as Record<string, string>;
  const rows = await db.select().from(qbankQuizzesTable)
    .where(subjectId ? eq(qbankQuizzesTable.subjectId, Number(subjectId)) : undefined)
    .orderBy(desc(qbankQuizzesTable.createdAt));
  res.json({ quizzes: rows.map(fmtQuiz), total: rows.length });
});

router.post("/qbank/quizzes", async (req, res): Promise<void> => {
  const { subjectId, title, questionIds, questionCount, timer, difficulty } = req.body;
  if (!subjectId || !title) { res.status(400).json({ error: "subjectId and title are required" }); return; }
  let finalQuestionIds = questionIds || [];
  if (!finalQuestionIds.length && subjectId) {
    const qs = await db.select({ id: qbankQuestionsTable.id }).from(qbankQuestionsTable)
      .where(eq(qbankQuestionsTable.subjectId, Number(subjectId)))
      .limit(Number(questionCount) || 10);
    finalQuestionIds = qs.map((q) => q.id);
  }
  const [row] = await db.insert(qbankQuizzesTable).values({
    subjectId: Number(subjectId), title, questionIds: finalQuestionIds,
    questionCount: finalQuestionIds.length || Number(questionCount) || 10,
    timer: Number(timer) || 30, difficulty: difficulty || "mixed",
  }).returning();
  res.status(201).json(fmtQuiz(row));
});

router.put("/qbank/quizzes/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  const { title, questionIds, questionCount, timer, difficulty, status } = req.body;
  const [row] = await db.update(qbankQuizzesTable).set({ title, questionIds, questionCount, timer, difficulty, status }).where(eq(qbankQuizzesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Quiz not found" }); return; }
  res.json(fmtQuiz(row));
});

router.delete("/qbank/quizzes/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "invalid id" }); return; }
  await db.delete(qbankQuizzesTable).where(eq(qbankQuizzesTable.id, id));
  res.json({ success: true });
});

// ── Quiz start: fetch questions ────────────────────────────────────────────────

router.post("/qbank/quiz/start", async (req, res): Promise<void> => {
  const { quizId, subjectId, count = 10 } = req.body;
  let questions: typeof qbankQuestionsTable.$inferSelect[] = [];
  if (quizId) {
    const [quiz] = await db.select().from(qbankQuizzesTable).where(eq(qbankQuizzesTable.id, Number(quizId)));
    if (!quiz) { res.status(404).json({ error: "Quiz not found" }); return; }
    if (quiz.questionIds.length > 0) {
      const rows = await db.select().from(qbankQuestionsTable)
        .where(sql`${qbankQuestionsTable.id} = ANY(${sql.raw(`ARRAY[${quiz.questionIds.join(",")}]::int[]`)})`)
        .limit(100);
      questions = rows;
    } else {
      // No specific questions linked — pull random questions from the quiz's subject
      questions = await db.select().from(qbankQuestionsTable)
        .where(eq(qbankQuestionsTable.subjectId, quiz.subjectId))
        .orderBy(sql`random()`)
        .limit(quiz.questionCount || 10);
    }
    await db.update(qbankQuizzesTable).set({ attemptCount: sql`${qbankQuizzesTable.attemptCount} + 1` }).where(eq(qbankQuizzesTable.id, Number(quizId)));
  } else if (subjectId) {
    questions = await db.select().from(qbankQuestionsTable)
      .where(eq(qbankQuestionsTable.subjectId, Number(subjectId)))
      .orderBy(sql`random()`).limit(Number(count));
  }
  res.json({ questions: questions.map(fmtQuestion) });
});

// ── Attempts ───────────────────────────────────────────────────────────────────

router.post("/qbank/attempts", async (req, res): Promise<void> => {
  const { userId, quizId, subjectId, mode, answers, totalQuestions, correctCount, timeTaken } = req.body;
  if (!userId || !subjectId) { res.status(400).json({ error: "userId and subjectId are required" }); return; }
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const [row] = await db.insert(qbankAttemptsTable).values({
    userId: Number(userId), quizId: quizId ? Number(quizId) : null, subjectId: Number(subjectId),
    mode: mode || "practice", answers: answers || {}, score, totalQuestions: Number(totalQuestions) || 0,
    correctCount: Number(correctCount) || 0, timeTaken: Number(timeTaken) || 0,
  }).returning();
  if (answers) {
    for (const [qidStr, ans] of Object.entries(answers as Record<string, number>)) {
      const qid = Number(qidStr);
      const [q] = await db.select().from(qbankQuestionsTable).where(eq(qbankQuestionsTable.id, qid));
      if (q) {
        await db.update(qbankQuestionsTable).set({
          attemptCount: sql`${qbankQuestionsTable.attemptCount} + 1`,
          correctCount: ans === q.correctIndex ? sql`${qbankQuestionsTable.correctCount} + 1` : qbankQuestionsTable.correctCount,
        }).where(eq(qbankQuestionsTable.id, qid));
      }
    }
  }
  res.status(201).json(fmtAttempt(row));
});

router.get("/qbank/attempts", async (req, res): Promise<void> => {
  const { userId, subjectId, limit = "20" } = req.query as Record<string, string>;
  const conditions = [];
  if (userId) conditions.push(eq(qbankAttemptsTable.userId, Number(userId)));
  if (subjectId) conditions.push(eq(qbankAttemptsTable.subjectId, Number(subjectId)));
  const rows = await db.select().from(qbankAttemptsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(qbankAttemptsTable.completedAt)).limit(Number(limit));
  res.json({ attempts: rows.map(fmtAttempt), total: rows.length });
});

// ── Analytics ──────────────────────────────────────────────────────────────────

router.get("/qbank/analytics", async (_req, res): Promise<void> => {
  const [{ totalSubjects }] = await db.select({ totalSubjects: sql<number>`count(*)::int` }).from(qbankSubjectsTable);
  const [{ totalQuestions }] = await db.select({ totalQuestions: sql<number>`count(*)::int` }).from(qbankQuestionsTable);
  const [{ totalAttempts }] = await db.select({ totalAttempts: sql<number>`count(*)::int` }).from(qbankAttemptsTable);
  const [{ avgScore }] = await db.select({ avgScore: sql<number>`coalesce(avg(score)::numeric(5,2), 0)` }).from(qbankAttemptsTable);
  const subjects = await db.select({
    id: qbankSubjectsTable.id, name: qbankSubjectsTable.name,
    totalQuestions: qbankSubjectsTable.totalQuestions,
    attempts: sql<number>`count(${qbankAttemptsTable.id})::int`,
    avgScore: sql<number>`coalesce(avg(${qbankAttemptsTable.score})::numeric(5,2), 0)`,
  }).from(qbankSubjectsTable)
    .leftJoin(qbankAttemptsTable, eq(qbankAttemptsTable.subjectId, qbankSubjectsTable.id))
    .groupBy(qbankSubjectsTable.id, qbankSubjectsTable.name, qbankSubjectsTable.totalQuestions)
    .orderBy(sql`count(${qbankAttemptsTable.id}) desc`);
  const hardestQuestions = await db.select({
    id: qbankQuestionsTable.id,
    questionText: qbankQuestionsTable.questionText,
    attemptCount: qbankQuestionsTable.attemptCount,
    correctCount: qbankQuestionsTable.correctCount,
    accuracy: sql<number>`case when ${qbankQuestionsTable.attemptCount} > 0 then round(${qbankQuestionsTable.correctCount}::numeric / ${qbankQuestionsTable.attemptCount} * 100, 1) else 0 end`,
  }).from(qbankQuestionsTable).where(sql`${qbankQuestionsTable.attemptCount} > 0`).orderBy(sql`accuracy asc`).limit(5);
  res.json({ totalSubjects, totalQuestions, totalAttempts, avgScore: Number(avgScore), subjectStats: subjects.map((s) => ({ ...s, id: String(s.id) })), hardestQuestions: hardestQuestions.map((q) => ({ ...q, id: String(q.id) })) });
});

export default router;
