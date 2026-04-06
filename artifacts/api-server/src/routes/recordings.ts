import { Router, type IRouter, type Request, type Response } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, recordedSessionsTable, liveSessionsTable } from "@workspace/db";
import { ObjectStorageService } from "../lib/objectStorage";

const router: IRouter = Router();
const storage = new ObjectStorageService();

router.post("/recordings/upload-url", async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, size, contentType } = req.body;
    if (!name || !size || !contentType) {
      res.status(400).json({ error: "name, size, contentType required" });
      return;
    }
    const uploadURL = await storage.getObjectEntityUploadURL();
    const objectPath = storage.normalizeObjectEntityPath(uploadURL);
    res.json({ uploadURL, objectPath });
  } catch (err) {
    console.error("Upload URL error:", err);
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

router.post("/recordings", async (req: Request, res: Response): Promise<void> => {
  const { liveSessionId, educatorId, educatorName, title, videoPath, duration, mimeType } = req.body;
  if (!liveSessionId || !videoPath) {
    res.status(400).json({ error: "liveSessionId and videoPath required" });
    return;
  }
  const [row] = await db.insert(recordedSessionsTable).values({
    liveSessionId: Number(liveSessionId),
    educatorId: educatorId ? Number(educatorId) : 0,
    educatorName: educatorName ?? "",
    title: title ?? "",
    videoPath,
    duration: duration ? Number(duration) : 0,
    mimeType: mimeType ?? "video/webm",
  }).returning();
  res.status(201).json({ ...row, id: String(row.id) });
});

router.get("/recordings", async (req: Request, res: Response): Promise<void> => {
  const { educatorId, liveSessionId, limit } = req.query;
  const maxLimit = limit ? Math.min(Number(limit), 500) : 500;
  const conditions = [];
  if (educatorId && typeof educatorId === "string") {
    conditions.push(eq(recordedSessionsTable.educatorId, Number(educatorId)));
  }
  if (liveSessionId && typeof liveSessionId === "string") {
    conditions.push(eq(recordedSessionsTable.liveSessionId, Number(liveSessionId)));
  }
  const rows = await db
    .select({
      id: recordedSessionsTable.id,
      liveSessionId: recordedSessionsTable.liveSessionId,
      educatorId: recordedSessionsTable.educatorId,
      educatorName: recordedSessionsTable.educatorName,
      title: recordedSessionsTable.title,
      videoPath: recordedSessionsTable.videoPath,
      duration: recordedSessionsTable.duration,
      viewCount: recordedSessionsTable.viewCount,
      mimeType: recordedSessionsTable.mimeType,
      createdAt: recordedSessionsTable.createdAt,
      thumbnail: liveSessionsTable.thumbnail,
    })
    .from(recordedSessionsTable)
    .leftJoin(liveSessionsTable, eq(recordedSessionsTable.liveSessionId, liveSessionsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(recordedSessionsTable.createdAt))
    .limit(maxLimit);
  res.json(rows.map(r => ({ ...r, id: String(r.id), liveSessionId: String(r.liveSessionId), thumbnail: r.thumbnail || "" })));
});

router.get("/recordings/session/:sessionId", async (req: Request, res: Response): Promise<void> => {
  const sessionId = Number(req.params.sessionId);
  if (isNaN(sessionId)) { res.status(400).json({ error: "Invalid sessionId" }); return; }
  const [row] = await db.select().from(recordedSessionsTable)
    .where(eq(recordedSessionsTable.liveSessionId, sessionId));
  if (!row) { res.status(404).json({ error: "No recording found" }); return; }
  res.json({ ...row, id: String(row.id), liveSessionId: String(row.liveSessionId) });
});

router.get("/recordings/:id", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.select().from(recordedSessionsTable).where(eq(recordedSessionsTable.id, id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  await db.update(recordedSessionsTable).set({ viewCount: row.viewCount + 1 }).where(eq(recordedSessionsTable.id, id));
  res.json({ ...row, id: String(row.id), liveSessionId: String(row.liveSessionId) });
});

router.delete("/recordings/:id", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.select().from(recordedSessionsTable).where(eq(recordedSessionsTable.id, id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  try {
    const file = await storage.getObjectEntityFile(row.videoPath);
    await file.delete();
  } catch {}
  await db.delete(recordedSessionsTable).where(eq(recordedSessionsTable.id, id));
  res.json({ ok: true });
});

router.get("/recordings/:id/stream", async (req: Request, res: Response): Promise<void> => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.select().from(recordedSessionsTable).where(eq(recordedSessionsTable.id, id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  try {
    const file = await storage.getObjectEntityFile(row.videoPath);
    const [metadata] = await file.getMetadata();
    const fileSize = Number(metadata.size) || 0;
    const contentType = (metadata.contentType as string) || row.mimeType || "video/webm";
    const rangeHeader = req.headers.range;

    res.setHeader("Content-Type", contentType);
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "public, max-age=3600");

    if (rangeHeader && fileSize > 0) {
      const parts = rangeHeader.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
      res.setHeader("Content-Length", String(chunkSize));
      file.createReadStream({ start, end }).pipe(res);
    } else {
      if (fileSize > 0) res.setHeader("Content-Length", String(fileSize));
      file.createReadStream().pipe(res);
    }
  } catch (err) {
    console.error("Stream error:", err);
    res.status(500).json({ error: "Could not stream recording" });
  }
});

export default router;
