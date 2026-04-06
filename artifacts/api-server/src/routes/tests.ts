import { Router, type IRouter } from "express";
import { eq, count } from "drizzle-orm";
import { db, testsTable } from "@workspace/db";
import {
  ListTestsResponse,
  CreateTestBody,
  UpdateTestParams,
  UpdateTestBody,
  UpdateTestResponse,
  DeleteTestParams,
  DeleteTestResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const formatTest = (t: typeof testsTable.$inferSelect) => ({
  ...t,
  id: String(t.id),
  createdAt: t.createdAt.toISOString(),
});

router.get("/tests", async (_req, res): Promise<void> => {
  const rows = await db.select().from(testsTable).orderBy(testsTable.createdAt);
  const [{ value: total }] = await db.select({ value: count() }).from(testsTable);
  res.json(ListTestsResponse.parse({ tests: rows.map(formatTest), total }));
});

router.post("/tests", async (req, res): Promise<void> => {
  const parsed = CreateTestBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [test] = await db.insert(testsTable).values({ ...parsed.data, status: "draft" }).returning();
  res.status(201).json(formatTest(test));
});

router.put("/tests/:id", async (req, res): Promise<void> => {
  const params = UpdateTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateTestBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [test] = await db.update(testsTable).set(body.data).where(eq(testsTable.id, Number(params.data.id))).returning();
  if (!test) {
    res.status(404).json({ error: "Test not found" });
    return;
  }
  res.json(UpdateTestResponse.parse(formatTest(test)));
});

router.delete("/tests/:id", async (req, res): Promise<void> => {
  const params = DeleteTestParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(testsTable).where(eq(testsTable.id, Number(params.data.id)));
  res.json(DeleteTestResponse.parse({ success: true, message: "Test deleted" }));
});

export default router;
