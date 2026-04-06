import { Router, type IRouter, type Request, type Response } from "express";
import { desc, eq } from "drizzle-orm";
import { db, automationWorkflowsTable, scheduledJobsTable } from "@workspace/db";

const router: IRouter = Router();

/* ─── GET /api/automation-workflows ─── */
router.get("/automation-workflows", async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.select().from(automationWorkflowsTable).orderBy(desc(automationWorkflowsTable.createdAt));
  res.json({ workflows: rows });
});

/* ─── POST /api/automation-workflows ─── */
router.post("/automation-workflows", async (req: Request, res: Response): Promise<void> => {
  const { name, trigger, type, actions, description, status } = req.body;
  if (!name || !trigger) { res.status(400).json({ error: "name and trigger are required" }); return; }
  const [row] = await db.insert(automationWorkflowsTable).values({
    name,
    trigger,
    type: type ?? "email",
    actions: actions ?? 1,
    description: description ?? "",
    status: status ?? "active",
  }).returning();
  res.status(201).json(row);
});

/* ─── PATCH /api/automation-workflows/:id ─── */
router.patch("/automation-workflows/:id", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { name, trigger, type, actions, description, status } = req.body;
  const update: Partial<typeof automationWorkflowsTable.$inferInsert> = {};
  if (name !== undefined) update.name = name;
  if (trigger !== undefined) update.trigger = trigger;
  if (type !== undefined) update.type = type;
  if (actions !== undefined) update.actions = actions;
  if (description !== undefined) update.description = description;
  if (status !== undefined) update.status = status;
  const [row] = await db.update(automationWorkflowsTable).set(update).where(eq(automationWorkflowsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

/* ─── DELETE /api/automation-workflows/:id ─── */
router.delete("/automation-workflows/:id", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(automationWorkflowsTable).where(eq(automationWorkflowsTable.id, id));
  res.json({ success: true });
});

/* ─── GET /api/scheduled-jobs ─── */
router.get("/scheduled-jobs", async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.select().from(scheduledJobsTable).orderBy(scheduledJobsTable.createdAt);
  res.json({ jobs: rows });
});

/* ─── POST /api/scheduled-jobs ─── */
router.post("/scheduled-jobs", async (req: Request, res: Response): Promise<void> => {
  const { name, schedule, nextRunAt, status } = req.body;
  if (!name || !schedule) { res.status(400).json({ error: "name and schedule are required" }); return; }
  const [row] = await db.insert(scheduledJobsTable).values({
    name,
    schedule,
    nextRunAt: nextRunAt ?? "",
    status: status ?? "active",
  }).returning();
  res.status(201).json(row);
});

/* ─── PATCH /api/scheduled-jobs/:id ─── */
router.patch("/scheduled-jobs/:id", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { name, schedule, nextRunAt, status } = req.body;
  const update: Partial<typeof scheduledJobsTable.$inferInsert> = {};
  if (name !== undefined) update.name = name;
  if (schedule !== undefined) update.schedule = schedule;
  if (nextRunAt !== undefined) update.nextRunAt = nextRunAt;
  if (status !== undefined) update.status = status;
  const [row] = await db.update(scheduledJobsTable).set(update).where(eq(scheduledJobsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

/* ─── DELETE /api/scheduled-jobs/:id ─── */
router.delete("/scheduled-jobs/:id", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(scheduledJobsTable).where(eq(scheduledJobsTable.id, id));
  res.json({ success: true });
});

export default router;
