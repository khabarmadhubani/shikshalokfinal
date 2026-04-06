import { Router, type IRouter } from "express";
import { ilike, or, eq, count, sql, ne } from "drizzle-orm";
import { db, educatorsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/educators", async (req, res): Promise<void> => {
  const { search, page = 1, limit = 20, status, hidden } = req.query as Record<string, string>;
  const conditions = [];

  if (search) conditions.push(or(ilike(educatorsTable.name, `%${search}%`), ilike(educatorsTable.email, `%${search}%`), ilike(educatorsTable.qualification, `%${search}%`)));
  if (status) conditions.push(eq(educatorsTable.status, status));
  if (hidden === "false") conditions.push(eq(educatorsTable.hidden, false));
  if (hidden === "true") conditions.push(eq(educatorsTable.hidden, true));

  const offset = (Number(page) - 1) * Number(limit);
  const where = conditions.length > 0 ? sql`${conditions.reduce((acc, c) => sql`${acc} AND ${c}`)}` : undefined;

  const rows = await db.select().from(educatorsTable).where(where).limit(Number(limit)).offset(offset).orderBy(educatorsTable.createdAt);
  const [{ value: total }] = await db.select({ value: count() }).from(educatorsTable).where(where);

  const educators = rows.map(e => ({ ...e, id: String(e.id), createdAt: e.createdAt.toISOString() }));
  res.json({ educators, total, page: Number(page), limit: Number(limit) });
});

router.get("/educators/by-name/:name", async (req, res): Promise<void> => {
  const [educator] = await db.select().from(educatorsTable).where(eq(educatorsTable.name, req.params.name));
  if (!educator) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ ...educator, id: String(educator.id), createdAt: educator.createdAt.toISOString() });
});

router.post("/educators/follow", async (req, res): Promise<void> => {
  const { name } = req.body as { name: string };
  if (!name) { res.status(400).json({ error: "name required" }); return; }
  const [updated] = await db
    .update(educatorsTable)
    .set({ followersCount: sql`${educatorsTable.followersCount} + 1` })
    .where(eq(educatorsTable.name, name))
    .returning({ followersCount: educatorsTable.followersCount, name: educatorsTable.name });
  if (!updated) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ followersCount: updated.followersCount });
});

router.post("/educators/unfollow", async (req, res): Promise<void> => {
  const { name } = req.body as { name: string };
  if (!name) { res.status(400).json({ error: "name required" }); return; }
  const [updated] = await db
    .update(educatorsTable)
    .set({ followersCount: sql`GREATEST(0, ${educatorsTable.followersCount} - 1)` })
    .where(eq(educatorsTable.name, name))
    .returning({ followersCount: educatorsTable.followersCount, name: educatorsTable.name });
  if (!updated) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ followersCount: updated.followersCount });
});

router.get("/educators/:id", async (req, res): Promise<void> => {
  const [educator] = await db.select().from(educatorsTable).where(eq(educatorsTable.id, Number(req.params.id)));
  if (!educator) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ ...educator, id: String(educator.id), createdAt: educator.createdAt.toISOString() });
});

router.put("/educators/:id", async (req, res): Promise<void> => {
  const { name, lastName, email, mobile, qualification, subject, bio, experience, address, city, state, pincode, status, avatar } = req.body as Record<string, string>;
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (lastName !== undefined) updateData.lastName = lastName;
  if (email !== undefined) updateData.email = email;
  if (mobile !== undefined) updateData.mobile = mobile;
  if (qualification !== undefined) updateData.qualification = qualification;
  if (subject !== undefined) updateData.subject = subject;
  if (bio !== undefined) updateData.bio = bio;
  if (experience !== undefined) updateData.experience = experience;
  if (address !== undefined) updateData.address = address;
  if (city !== undefined) updateData.city = city;
  if (state !== undefined) updateData.state = state;
  if (pincode !== undefined) updateData.pincode = pincode;
  if (status !== undefined) updateData.status = status;
  if (avatar !== undefined) updateData.avatar = avatar;

  const [educator] = await db.update(educatorsTable).set(updateData).where(eq(educatorsTable.id, Number(req.params.id))).returning();
  if (!educator) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ ...educator, id: String(educator.id), createdAt: educator.createdAt.toISOString() });
});

router.patch("/educators/:id/visibility", async (req, res): Promise<void> => {
  const { hidden } = req.body as { hidden: boolean };
  if (typeof hidden !== "boolean") { res.status(400).json({ error: "hidden (boolean) required" }); return; }
  const [educator] = await db.update(educatorsTable).set({ hidden }).where(eq(educatorsTable.id, Number(req.params.id))).returning();
  if (!educator) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ id: String(educator.id), hidden: educator.hidden });
});

router.patch("/educators/bulk-visibility", async (req, res): Promise<void> => {
  const { hidden } = req.body as { hidden: boolean };
  if (typeof hidden !== "boolean") { res.status(400).json({ error: "hidden (boolean) required" }); return; }
  await db.update(educatorsTable).set({ hidden });
  res.json({ success: true, hidden });
});

router.put("/educators/:id/change-password", async (req, res): Promise<void> => {
  const { password } = req.body as { password: string };
  if (!password || password.length < 6) { res.status(400).json({ error: "Password must be at least 6 characters" }); return; }
  await db.update(educatorsTable).set({ passwordHash: password } as Record<string, unknown>).where(eq(educatorsTable.id, Number(req.params.id)));
  res.json({ success: true });
});

router.delete("/educators/:id", async (req, res): Promise<void> => {
  await db.delete(educatorsTable).where(eq(educatorsTable.id, Number(req.params.id)));
  res.json({ success: true, message: "Educator deleted" });
});

export default router;
