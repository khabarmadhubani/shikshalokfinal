import { Router, type IRouter } from "express";
import { ilike, or, eq, ne, and, count, sql, desc, gte, sum } from "drizzle-orm";
import { db, usersTable, qbankAttemptsTable } from "@workspace/db";
import {
  ListUsersQueryParams,
  ListUsersResponse,
  CreateUserBody,
  GetUserParams,
  GetUserResponse,
  UpdateUserParams,
  UpdateUserBody,
  UpdateUserResponse,
  DeleteUserParams,
  DeleteUserResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function toUserPayload(u: Record<string, unknown>) {
  return { ...u, id: String(u.id), createdAt: (u.createdAt as Date).toISOString(), avatar: (u.avatar as string | null) ?? undefined };
}

router.get("/users", async (req, res): Promise<void> => {
  const query = ListUsersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { role, search, page = 1, limit = 20 } = query.data;

  let baseQuery = db.select().from(usersTable);
  const conditions = [];

  if (role) conditions.push(eq(usersTable.role, role));
  if (search) conditions.push(or(ilike(usersTable.name, `%${search}%`), ilike(usersTable.email, `%${search}%`)));

  const offset = (Number(page) - 1) * Number(limit);
  const rows = await db.select().from(usersTable)
    .where(conditions.length > 0 ? sql`${conditions.reduce((acc, c) => sql`${acc} AND ${c}`)}` : undefined)
    .limit(Number(limit))
    .offset(offset)
    .orderBy(usersTable.createdAt);

  const [{ value: total }] = await db.select({ value: count() }).from(usersTable)
    .where(conditions.length > 0 ? sql`${conditions.reduce((acc, c) => sql`${acc} AND ${c}`)}` : undefined);

  const users = rows.map(u => ({
    ...u,
    id: String(u.id),
    createdAt: u.createdAt.toISOString(),
    avatar: u.avatar ?? undefined,
  }));

  res.json(ListUsersResponse.parse({ users, total, page: Number(page), limit: Number(limit) }));
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [user] = await db.insert(usersTable).values({
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    passwordHash: parsed.data.password,
  }).returning();
  res.status(201).json(GetUserResponse.parse(toUserPayload(user as unknown as Record<string, unknown>)));
});

router.get("/users/leaderboard", async (req, res): Promise<void> => {
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const period = (req.query.period as string) || "alltime";

  if (period === "weekly" || period === "monthly") {
    const days = period === "weekly" ? 7 : 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select({
        id: usersTable.id,
        name: usersTable.name,
        xp: sql<number>`coalesce(sum(${qbankAttemptsTable.correctCount}), 0)::int`,
        streakDays: usersTable.streakDays,
        avatar: usersTable.avatar,
        level: usersTable.level,
        attempts: sql<number>`count(${qbankAttemptsTable.id})::int`,
      })
      .from(usersTable)
      .leftJoin(
        qbankAttemptsTable,
        sql`${qbankAttemptsTable.userId} = ${usersTable.id} AND ${qbankAttemptsTable.completedAt} >= ${since.toISOString()}`
      )
      .where(and(eq(usersTable.role, "student"), ne(usersTable.passwordHash, "hash")))
      .groupBy(usersTable.id, usersTable.name, usersTable.streakDays, usersTable.avatar, usersTable.level)
      .orderBy(desc(sql`coalesce(sum(${qbankAttemptsTable.correctCount}), 0)`))
      .limit(limit);

    const users = rows
      .filter(u => (u.attempts as number) > 0)
      .map((u, i) => ({ ...u, id: String(u.id), rank: i + 1 }));
    res.json({ users });
    return;
  }

  // alltime — order by total XP, exclude seeded fake users (passwordHash = 'hash')
  const rows = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      xp: usersTable.xp,
      streakDays: usersTable.streakDays,
      avatar: usersTable.avatar,
      level: usersTable.level,
    })
    .from(usersTable)
    .where(and(eq(usersTable.role, "student"), ne(usersTable.passwordHash, "hash")))
    .orderBy(desc(usersTable.xp))
    .limit(limit);

  const users = rows.map((u, i) => ({ ...u, id: String(u.id), rank: i + 1 }));
  res.json({ users });
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const params = GetUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, Number(params.data.id)));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const payload = toUserPayload(user as unknown as Record<string, unknown>);
  res.json(payload);
});

router.put("/users/:id", async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateUserBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [user] = await db.update(usersTable).set(body.data).where(eq(usersTable.id, Number(params.data.id))).returning();
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(UpdateUserResponse.parse(toUserPayload(user as unknown as Record<string, unknown>)));
});

router.put("/users/:id/change-password", async (req, res): Promise<void> => {
  const { password } = req.body as { password: string };
  if (!password || password.length < 6) { res.status(400).json({ error: "Password must be at least 6 characters" }); return; }
  await db.update(usersTable).set({ passwordHash: password }).where(eq(usersTable.id, Number(req.params.id)));
  res.json({ success: true });
});

router.delete("/users/:id", async (req, res): Promise<void> => {
  const params = DeleteUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(usersTable).where(eq(usersTable.id, Number(params.data.id)));
  res.json(DeleteUserResponse.parse({ success: true, message: "User deleted" }));
});

export default router;
