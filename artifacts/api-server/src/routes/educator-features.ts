import { Router, type IRouter } from "express";
import { db, settingsTable, educatorFeaturesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const DEFAULT_FEATURES = {
  canCreateCourses: true,
  canEditCourses: true,
  canDeleteCourses: true,
  canManageLessons: true,
  canViewStudents: true,
  canViewEarnings: true,
  canEditProfile: true,
  canChangePassword: true,
  canUploadReels: true,
  canReceiveFeedback: true,
  canReceiveDoubts: true,
  canIssueCertificates: true,
  canAccessLiveSessions: true,
  canAccessQBank: true,
};

const FEATURE_KEYS = Object.keys(DEFAULT_FEATURES) as Array<keyof typeof DEFAULT_FEATURES>;

async function getGlobalSettings() {
  const [existing] = await db.select().from(settingsTable).limit(1);
  if (!existing) {
    const [created] = await db.insert(settingsTable).values({}).returning();
    return created;
  }
  return existing;
}

async function getGlobalFeatures(): Promise<typeof DEFAULT_FEATURES> {
  const settings = await getGlobalSettings();
  try {
    const raw = (settings as Record<string, unknown>).educatorPanelFeatures;
    if (typeof raw === "string" && raw) {
      return { ...DEFAULT_FEATURES, ...JSON.parse(raw) };
    }
  } catch {
    /* ignore */
  }
  return { ...DEFAULT_FEATURES };
}

function parseFeatures(body: Record<string, unknown>, base: Record<string, boolean>): Record<string, boolean> {
  const result = { ...base };
  for (const key of FEATURE_KEYS) {
    if (typeof body[key] === "boolean") {
      result[key] = body[key] as boolean;
    }
  }
  return result;
}

router.get("/educator-features", async (req, res): Promise<void> => {
  const educatorId = req.query.educatorId ? Number(req.query.educatorId) : null;

  const global = await getGlobalFeatures();

  if (!educatorId) {
    res.json({ features: global, scope: "global" });
    return;
  }

  const [row] = await db
    .select()
    .from(educatorFeaturesTable)
    .where(eq(educatorFeaturesTable.educatorId, educatorId))
    .limit(1);

  if (!row || !row.features || row.features === "{}") {
    res.json({ features: global, scope: "global", hasOverride: false });
    return;
  }

  let perEducator: Record<string, boolean> = {};
  try {
    perEducator = JSON.parse(row.features);
  } catch {
    perEducator = {};
  }

  const merged = { ...global, ...perEducator };
  res.json({ features: merged, scope: "educator", hasOverride: true, overrides: perEducator });
});

router.put("/educator-features", async (req, res): Promise<void> => {
  const educatorId = req.query.educatorId ? Number(req.query.educatorId) : null;
  const body = req.body as Record<string, unknown>;

  if (!educatorId) {
    const global = await getGlobalFeatures();
    const updated = parseFeatures(body, global as Record<string, boolean>);
    const settings = await getGlobalSettings();
    await db
      .update(settingsTable)
      .set({ educatorPanelFeatures: JSON.stringify(updated) } as Record<string, unknown>)
      .where(eq(settingsTable.id, settings.id));
    res.json({ features: updated, scope: "global" });
    return;
  }

  const global = await getGlobalFeatures();
  const overrides = parseFeatures(body, global as Record<string, boolean>);

  const [existing] = await db
    .select()
    .from(educatorFeaturesTable)
    .where(eq(educatorFeaturesTable.educatorId, educatorId))
    .limit(1);

  if (existing) {
    await db
      .update(educatorFeaturesTable)
      .set({ features: JSON.stringify(overrides) })
      .where(eq(educatorFeaturesTable.educatorId, educatorId));
  } else {
    await db.insert(educatorFeaturesTable).values({
      educatorId,
      features: JSON.stringify(overrides),
    });
  }

  res.json({ features: overrides, scope: "educator" });
});

router.delete("/educator-features/reset", async (req, res): Promise<void> => {
  const educatorId = req.query.educatorId ? Number(req.query.educatorId) : null;
  if (!educatorId) {
    res.status(400).json({ error: "educatorId required" });
    return;
  }
  await db
    .delete(educatorFeaturesTable)
    .where(eq(educatorFeaturesTable.educatorId, educatorId));
  const global = await getGlobalFeatures();
  res.json({ features: global, scope: "global", hasOverride: false });
});

export default router;
