import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, doubtsTable, doubtMessagesTable } from "@workspace/db";

const router: IRouter = Router();

/* ─── GET /api/doubts/stats ─── */
router.get("/doubts/stats", async (_req, res): Promise<void> => {
  const all = await db.select().from(doubtsTable).orderBy(desc(doubtsTable.createdAt));
  const total = all.length;
  const resolved = all.filter(d => d.status === "answered").length;
  const escalated = all.filter(d => d.status === "escalated").length;
  const open = all.filter(d => d.status === "open").length;
  const resolutionRate = total > 0 ? Math.round((resolved / total) * 100 * 10) / 10 : 0;

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date();
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const dayStart = new Date(d); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59, 999);
    const dayRows = all.filter(r => {
      const t = new Date(r.createdAt);
      return t >= dayStart && t <= dayEnd;
    });
    const q = dayRows.length;
    const s = dayRows.filter(r => r.status === "answered").length;
    const e = dayRows.filter(r => r.status === "escalated").length;
    return { day: days[d.getDay()], queries: q, success: s, escalated: e };
  });

  res.json({ total, resolved, escalated, open, resolutionRate, chartData });
});

/* ─── GET /api/doubts ─── */
router.get("/doubts", async (_req, res): Promise<void> => {
  const rows = await db.select().from(doubtsTable).orderBy(desc(doubtsTable.createdAt));
  res.json(rows.map((r) => ({ ...r, id: String(r.id) })));
});

router.get("/doubts/course/:courseId", async (req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(doubtsTable)
    .where(eq(doubtsTable.courseId, req.params.courseId))
    .orderBy(desc(doubtsTable.createdAt));
  res.json(rows.map((r) => ({ ...r, id: String(r.id) })));
});

router.post("/doubts", async (req, res): Promise<void> => {
  const { userId, userName, courseId, courseTitle, title, initialMessage } = req.body;
  if (!userId || !userName || !courseId || !title) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const [doubt] = await db
    .insert(doubtsTable)
    .values({ userId, userName, courseId, courseTitle: courseTitle ?? "", title })
    .returning();

  if (initialMessage) {
    await db.insert(doubtMessagesTable).values({
      doubtId: doubt.id,
      senderName: userName,
      senderType: "student",
      message: initialMessage,
    });
  }
  res.status(201).json({ ...doubt, id: String(doubt.id) });
});

router.get("/doubts/:id/messages", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const msgs = await db
    .select()
    .from(doubtMessagesTable)
    .where(eq(doubtMessagesTable.doubtId, id))
    .orderBy(doubtMessagesTable.createdAt);
  res.json(msgs.map((m) => ({ ...m, id: String(m.id), doubtId: String(m.doubtId) })));
});

router.post("/doubts/:id/messages", async (req, res): Promise<void> => {
  const doubtId = Number(req.params.id);
  if (isNaN(doubtId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { senderName, senderType, message } = req.body;
  if (!senderName || !message) { res.status(400).json({ error: "Missing fields" }); return; }
  const [msg] = await db
    .insert(doubtMessagesTable)
    .values({ doubtId, senderName, senderType: senderType ?? "student", message })
    .returning();

  if (senderType !== "student") {
    await db.update(doubtsTable).set({ status: "answered" }).where(eq(doubtsTable.id, doubtId));
  }
  res.status(201).json({ ...msg, id: String(msg.id), doubtId: String(msg.doubtId) });
});

router.patch("/doubts/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { status } = req.body;
  if (!status) { res.status(400).json({ error: "Missing status" }); return; }
  const [row] = await db.update(doubtsTable).set({ status }).where(eq(doubtsTable.id, id)).returning();
  res.json({ ...row, id: String(row.id) });
});

export default router;
