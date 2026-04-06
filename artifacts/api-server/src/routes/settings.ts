import { Router, type IRouter } from "express";
import { db, settingsTable, notificationsTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import {
  GetSettingsResponse,
  UpdateSettingsBody,
  UpdateSettingsResponse,
  BroadcastNotificationBody,
  BroadcastNotificationResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getOrCreateSettings() {
  const existing = await db.select().from(settingsTable).limit(1);
  if (existing.length > 0) return existing[0];
  const [created] = await db.insert(settingsTable).values({}).returning();
  return created;
}

function stripNulls(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, v === null ? undefined : v])
  );
}

router.get("/settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  res.json(GetSettingsResponse.parse(stripNulls(settings as Record<string, unknown>)));
});

router.put("/settings", async (req, res): Promise<void> => {
  const body = UpdateSettingsBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const existing = await getOrCreateSettings();
  const [updated] = await db.update(settingsTable).set(body.data).where(eq(settingsTable.id, existing.id)).returning();
  res.json(UpdateSettingsResponse.parse(stripNulls(updated as Record<string, unknown>)));
});

router.get("/ai-settings", async (_req, res): Promise<void> => {
  const settings = await getOrCreateSettings();
  let features: Record<string, boolean> = {};
  try { features = JSON.parse(settings.aiFeatures ?? "{}"); } catch { /* ignore */ }
  res.json({
    aiModel: settings.aiModel,
    aiTemperature: settings.aiTemperature,
    aiMaxTokens: settings.aiMaxTokens,
    aiFeatures: features,
  });
});

router.patch("/ai-settings", async (req, res): Promise<void> => {
  const { aiModel, aiTemperature, aiMaxTokens, aiFeatures } = req.body;
  const settings = await getOrCreateSettings();
  const update: Record<string, unknown> = {};
  if (aiModel !== undefined) update.aiModel = aiModel;
  if (aiTemperature !== undefined) update.aiTemperature = aiTemperature;
  if (aiMaxTokens !== undefined) update.aiMaxTokens = aiMaxTokens;
  if (aiFeatures !== undefined) update.aiFeatures = JSON.stringify(aiFeatures);
  const [updated] = await db.update(settingsTable).set(update).where(eq(settingsTable.id, settings.id)).returning();
  let features: Record<string, boolean> = {};
  try { features = JSON.parse(updated.aiFeatures ?? "{}"); } catch { /* ignore */ }
  res.json({
    aiModel: updated.aiModel,
    aiTemperature: updated.aiTemperature,
    aiMaxTokens: updated.aiMaxTokens,
    aiFeatures: features,
  });
});

router.get("/notifications", async (req, res): Promise<void> => {
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const rows = await db
    .select()
    .from(notificationsTable)
    .orderBy(desc(notificationsTable.createdAt))
    .limit(limit);
  res.json(rows);
});

router.post("/notifications/broadcast", async (req, res): Promise<void> => {
  const body = BroadcastNotificationBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const { title, message, type, targetRole } = body.data;
  await db.insert(notificationsTable).values({
    title,
    body: message,
    type: type ?? "info",
    targetRole: targetRole ?? "student",
    sentBy: "admin",
  });
  res.json(BroadcastNotificationResponse.parse({ success: true, message: `Notification sent to all ${body.data.targetRole}s` }));
});

export default router;
