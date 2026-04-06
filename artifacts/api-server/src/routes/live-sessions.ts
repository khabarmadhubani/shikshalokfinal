import { Router, type IRouter } from "express";
import { desc, eq, and, inArray, ne } from "drizzle-orm";
import { db, liveSessionsTable, liveChatMessagesTable, liveSessionPaymentsTable, notificationsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/live-sessions", async (req, res): Promise<void> => {
  const { status, educatorId, limit } = req.query;
  const conditions = [];

  if (status && typeof status === "string") {
    const statuses = status.split(",").map(s => s.trim()).filter(Boolean);
    if (statuses.length === 1) {
      conditions.push(eq(liveSessionsTable.status, statuses[0]));
    } else if (statuses.length > 1) {
      conditions.push(inArray(liveSessionsTable.status, statuses));
    }
  } else if (!status) {
    // Default: exclude ended sessions so only live + scheduled are returned
    conditions.push(ne(liveSessionsTable.status, "ended"));
  }

  if (educatorId && typeof educatorId === "string") {
    conditions.push(eq(liveSessionsTable.educatorId, Number(educatorId)));
  }

  const rows = conditions.length > 0
    ? await db.select().from(liveSessionsTable).where(and(...conditions)).orderBy(desc(liveSessionsTable.scheduledAt)).limit(Number(limit) || 50)
    : await db.select().from(liveSessionsTable).orderBy(desc(liveSessionsTable.scheduledAt)).limit(Number(limit) || 50);
  res.json(rows.map(r => ({ ...r, id: String(r.id) })));
});

router.get("/live-sessions/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.select().from(liveSessionsTable).where(eq(liveSessionsTable.id, id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...row, id: String(row.id) });
});

router.post("/live-sessions", async (req, res): Promise<void> => {
  const { title, description, thumbnail, educatorId, educatorName, subject, scheduledAt, streamUrl, chatEnabled, isPaid, price } = req.body;
  if (!title) { res.status(400).json({ error: "title required" }); return; }
  const [row] = await db.insert(liveSessionsTable).values({
    title,
    description: description ?? "",
    thumbnail: thumbnail ?? "",
    educatorId: educatorId ? Number(educatorId) : 0,
    educatorName: educatorName ?? "",
    subject: subject ?? "",
    scheduledAt: scheduledAt ? new Date(scheduledAt) : undefined,
    streamUrl: streamUrl ?? "",
    chatEnabled: chatEnabled !== false,
    isPaid: isPaid === true,
    price: isPaid === true ? (Number(price) || 0) : 0,
    status: "scheduled",
  }).returning();
  const scheduleText = scheduledAt
    ? ` scheduled for ${new Date(scheduledAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}`
    : "";
  db.insert(notificationsTable).values({
    title: "New Live Session Scheduled",
    body: `"${title}"${educatorName ? ` by ${educatorName}` : ""}${scheduleText}. Join now!`,
    type: "announcement",
    targetRole: "student",
    sentBy: "system",
    link: `/live/${row.id}`,
  }).catch(() => {});
  res.status(201).json({ ...row, id: String(row.id) });
});

router.patch("/live-sessions/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { title, description, thumbnail, educatorName, subject, scheduledAt, streamUrl, chatEnabled, isPaid, price, status, viewerCount } = req.body;
  const patch: Record<string, unknown> = {};
  if (title !== undefined) patch.title = title;
  if (description !== undefined) patch.description = description;
  if (thumbnail !== undefined) patch.thumbnail = thumbnail;
  if (educatorName !== undefined) patch.educatorName = educatorName;
  if (subject !== undefined) patch.subject = subject;
  if (scheduledAt !== undefined) patch.scheduledAt = scheduledAt ? new Date(scheduledAt) : null;
  if (streamUrl !== undefined) patch.streamUrl = streamUrl;
  if (chatEnabled !== undefined) patch.chatEnabled = chatEnabled;
  if (isPaid !== undefined) patch.isPaid = isPaid === true;
  if (isPaid !== undefined || price !== undefined) patch.price = isPaid === true ? (Number(price) || 0) : 0;
  if (status !== undefined) patch.status = status;
  if (viewerCount !== undefined) patch.viewerCount = Number(viewerCount);
  const [row] = await db.update(liveSessionsTable).set(patch).where(eq(liveSessionsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...row, id: String(row.id) });
});

router.patch("/live-sessions/:id/go-live", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.update(liveSessionsTable).set({ status: "live" }).where(eq(liveSessionsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  db.insert(notificationsTable).values({
    title: `Live Now: ${row.title}`,
    body: `${row.educatorName ? `${row.educatorName} is` : "A session is"} live right now! Join "${row.title}" before it ends.`,
    type: "announcement",
    targetRole: "student",
    sentBy: "system",
    link: `/live/${row.id}`,
  }).catch(() => {});
  res.json({ ...row, id: String(row.id) });
});

router.patch("/live-sessions/:id/end", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.update(liveSessionsTable).set({ status: "ended", endedAt: new Date() }).where(eq(liveSessionsTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...row, id: String(row.id) });
});

router.delete("/live-sessions/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(liveChatMessagesTable).where(eq(liveChatMessagesTable.sessionId, id));
  await db.delete(liveSessionsTable).where(eq(liveSessionsTable.id, id));
  res.json({ ok: true });
});

router.get("/live-sessions/:id/chat", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const msgs = await db.select().from(liveChatMessagesTable)
    .where(eq(liveChatMessagesTable.sessionId, id))
    .orderBy(liveChatMessagesTable.createdAt)
    .limit(200);
  res.json(msgs.map(m => ({ ...m, id: String(m.id), sessionId: String(m.sessionId) })));
});

router.post("/live-sessions/:id/chat", async (req, res): Promise<void> => {
  const sessionId = Number(req.params.id);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { userId, userName, message, isHost } = req.body;
  if (!userName || !message) { res.status(400).json({ error: "userName and message required" }); return; }
  const [msg] = await db.insert(liveChatMessagesTable).values({
    sessionId,
    userId: userId ?? "",
    userName,
    message,
    isHost: isHost === true,
  }).returning();
  res.status(201).json({ ...msg, id: String(msg.id), sessionId: String(msg.sessionId) });
});

/* ─── GET /live-sessions/:id/payment-status?userId=... ─── */
router.get("/live-sessions/:id/payment-status", async (req, res): Promise<void> => {
  const sessionId = Number(req.params.id);
  const userId = Number(req.query.userId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid session id" }); return; }

  const [session] = await db.select().from(liveSessionsTable).where(eq(liveSessionsTable.id, sessionId));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  if (!session.isPaid || session.price <= 0) {
    res.json({ sessionIsPaid: false, price: 0, hasPaid: true, title: session.title });
    return;
  }

  if (!userId || isNaN(userId)) {
    res.json({ sessionIsPaid: true, price: session.price, hasPaid: false, title: session.title });
    return;
  }

  const [payment] = await db.select().from(liveSessionPaymentsTable)
    .where(and(eq(liveSessionPaymentsTable.sessionId, sessionId), eq(liveSessionPaymentsTable.userId, userId)));

  res.json({ sessionIsPaid: true, price: session.price, hasPaid: !!payment, title: session.title });
});

/* ─── POST /live-sessions/:id/record-payment ─── */
router.post("/live-sessions/:id/record-payment", async (req, res): Promise<void> => {
  const sessionId = Number(req.params.id);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid session id" }); return; }

  const { userId, studentName, studentEmail, paidAmount, paymentMethod, paymentRef } = req.body as {
    userId: number; studentName: string; studentEmail: string;
    paidAmount: number; paymentMethod: string; paymentRef: string;
  };

  if (!userId) { res.status(400).json({ error: "userId required" }); return; }

  const existing = await db.select().from(liveSessionPaymentsTable)
    .where(and(eq(liveSessionPaymentsTable.sessionId, sessionId), eq(liveSessionPaymentsTable.userId, Number(userId))));
  if (existing.length > 0) {
    res.json({ ok: true, alreadyPaid: true });
    return;
  }

  await db.insert(liveSessionPaymentsTable).values({
    sessionId,
    userId: Number(userId),
    studentName: studentName ?? "",
    studentEmail: studentEmail ?? "",
    paidAmount: Number(paidAmount) || 0,
    paymentMethod: paymentMethod ?? "online",
    paymentRef: paymentRef ?? "",
  });

  res.status(201).json({ ok: true });
});

export default router;
