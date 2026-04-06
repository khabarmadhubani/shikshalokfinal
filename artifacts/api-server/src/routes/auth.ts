import { Router, type IRouter } from "express";
import { eq, or } from "drizzle-orm";
import { db, usersTable, educatorsTable, settingsTable } from "@workspace/db";
import * as crypto from "crypto";

const router: IRouter = Router();

function hashPassword(plain: string): string {
  return crypto.createHash("sha256").update(plain + "edu_salt_2024").digest("hex");
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const { name, lastName, email, mobile, password, address, city, state, pincode, role: rawRole, qualification } = req.body as Record<string, string>;
  const role = rawRole === "educator" || rawRole === "teacher" ? "educator" : "student";

  if (!name || !lastName || !email || !mobile || !password) {
    res.status(400).json({ error: "Name, last name, email, mobile, and password are required." });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  const mobileRegex = /^[6-9]\d{9}$/;
  if (!mobileRegex.test(mobile.replace(/[\s\-+]/g, ""))) {
    res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters." });
    return;
  }

  if (role === "educator" && !qualification?.trim()) {
    res.status(400).json({ error: "Qualification is required for educators." });
    return;
  }

  const cleanEmail = email.toLowerCase().trim();
  const cleanMobile = mobile.replace(/[\s\-+]/g, "");

  const [existingStudent] = await db.select().from(usersTable).where(
    or(eq(usersTable.email, cleanEmail), eq(usersTable.mobile, cleanMobile))
  );
  const [existingEducator] = await db.select().from(educatorsTable).where(
    or(eq(educatorsTable.email, cleanEmail), eq(educatorsTable.mobile, cleanMobile))
  );

  const [settings] = await db.select({
    requireEmailOtp: settingsTable.requireEmailOtp,
    requireMobileOtp: settingsTable.requireMobileOtp,
  }).from(settingsTable).limit(1);

  const requireEmailOtp = settings?.requireEmailOtp ?? false;
  const requireMobileOtp = settings?.requireMobileOtp ?? false;

  function isPendingVerification(u: { emailVerified: boolean | null; mobileVerified: boolean | null }): boolean {
    if (requireEmailOtp && !u.emailVerified) return true;
    if (requireMobileOtp && !u.mobileVerified) return true;
    return false;
  }

  if (existingStudent) {
    if (isPendingVerification(existingStudent)) {
      await db.delete(usersTable).where(eq(usersTable.id, existingStudent.id));
    } else {
      const conflict = existingStudent.email === cleanEmail ? "email" : "mobile number";
      res.status(409).json({ error: `An account with this ${conflict} already exists. Please sign in.` });
      return;
    }
  }

  if (existingEducator) {
    if (isPendingVerification(existingEducator)) {
      await db.delete(educatorsTable).where(eq(educatorsTable.id, existingEducator.id));
    } else {
      const conflict = existingEducator.email === cleanEmail ? "email" : "mobile number";
      res.status(409).json({ error: `An account with this ${conflict} already exists. Please sign in.` });
      return;
    }
  }
  const passwordHash = hashPassword(password);

  if (role === "educator") {
    const [educator] = await db.insert(educatorsTable).values({
      name: name.trim(),
      lastName: lastName.trim(),
      email: cleanEmail,
      mobile: cleanMobile,
      passwordHash,
      qualification: qualification!.trim(),
      address: address?.trim() ?? "",
      city: city?.trim() ?? "",
      state: state?.trim() ?? "",
      pincode: pincode?.trim() ?? "",
      role: "educator",
      status: "active",
      emailVerified: !requireEmailOtp,
      mobileVerified: !requireMobileOtp,
    }).returning();

    res.status(201).json({
      id: String(educator.id),
      name: educator.name,
      lastName: educator.lastName,
      email: educator.email,
      mobile: educator.mobile,
      role: educator.role,
      xp: educator.xp,
      level: educator.level,
      streakDays: educator.streakDays,
      requireEmailOtp,
      requireMobileOtp,
    });
    return;
  }

  const studentSessionToken = crypto.randomUUID();

  const [user] = await db.insert(usersTable).values({
    name: name.trim(),
    lastName: lastName.trim(),
    email: cleanEmail,
    mobile: cleanMobile,
    passwordHash,
    qualification: "",
    address: address?.trim() ?? "",
    city: city?.trim() ?? "",
    state: state?.trim() ?? "",
    pincode: pincode?.trim() ?? "",
    role: "student",
    status: "active",
    emailVerified: !requireEmailOtp,
    mobileVerified: !requireMobileOtp,
    activeSessionToken: studentSessionToken,
  }).returning();

  res.status(201).json({
    id: String(user.id),
    name: user.name,
    lastName: user.lastName,
    email: user.email,
    mobile: user.mobile,
    role: user.role,
    xp: user.xp,
    level: user.level,
    streakDays: user.streakDays,
    requireEmailOtp,
    requireMobileOtp,
    sessionToken: studentSessionToken,
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as Record<string, string>;

  if (!email || !password) {
    res.status(400).json({ error: "Email and password are required." });
    return;
  }

  const cleanEmail = email.toLowerCase().trim();

  const [student] = await db.select().from(usersTable).where(eq(usersTable.email, cleanEmail));
  const [educatorRecord] = await db.select().from(educatorsTable).where(eq(educatorsTable.email, cleanEmail));

  const user = student ?? educatorRecord;

  if (!user) {
    res.status(401).json({ error: "No account found with this email address." });
    return;
  }

  if (user.status === "suspended") {
    res.status(403).json({ error: "Your account has been suspended. Please contact support." });
    return;
  }

  const expectedHash = hashPassword(password);
  if (user.passwordHash !== expectedHash && user.passwordHash !== password) {
    res.status(401).json({ error: "Incorrect password. Please try again." });
    return;
  }

  // Resolve the educatorsTable ID for educator users.
  // If the user was in usersTable with role "educator" but has no educatorsTable record,
  // auto-create one so the educator panel can track followersCount etc.
  let resolvedEducatorId: string | null = educatorRecord ? String(educatorRecord.id) : null;

  const isEducatorRole = user.role === "educator" || user.role === "teacher";
  if (isEducatorRole && !educatorRecord) {
    try {
      const [created] = await db.insert(educatorsTable).values({
        name: user.name,
        lastName: (user as Record<string, unknown>).lastName as string ?? "",
        email: user.email,
        mobile: (user as Record<string, unknown>).mobile as string ?? "",
        passwordHash: user.passwordHash,
        role: "educator",
        qualification: (user as Record<string, unknown>).qualification as string ?? "",
        subject: (user as Record<string, unknown>).subject as string ?? "",
        bio: (user as Record<string, unknown>).bio as string ?? "",
        experience: (user as Record<string, unknown>).experience as string ?? "",
        xp: user.xp ?? 0,
        level: user.level ?? 1,
        streakDays: user.streakDays ?? 0,
        avatar: user.avatar ?? null,
      }).returning({ id: educatorsTable.id });
      if (created) resolvedEducatorId = String(created.id);
    } catch {
      // If creation fails (e.g. duplicate), try to fetch again
      const [found] = await db.select({ id: educatorsTable.id }).from(educatorsTable).where(eq(educatorsTable.email, cleanEmail));
      if (found) resolvedEducatorId = String(found.id);
    }
  }

  const u = user as Record<string, unknown>;

  const [loginSettings] = await db.select({
    requireEmailOtp: settingsTable.requireEmailOtp,
    requireMobileOtp: settingsTable.requireMobileOtp,
  }).from(settingsTable).limit(1);

  const requireEmailOtp = loginSettings?.requireEmailOtp ?? false;
  const requireMobileOtp = loginSettings?.requireMobileOtp ?? false;
  const emailVerified = Boolean(u.emailVerified);
  const mobileVerified = Boolean(u.mobileVerified);

  const otpPending = (requireEmailOtp && !emailVerified) || (requireMobileOtp && !mobileVerified);

  let sessionToken: string | null = null;
  if (user.role === "student" && !otpPending) {
    sessionToken = crypto.randomUUID();
    await db.update(usersTable)
      .set({ activeSessionToken: sessionToken })
      .where(eq(usersTable.id, user.id));
  }

  res.json({
    id: String(user.id),
    educatorId: resolvedEducatorId,
    name: user.name,
    lastName: (u.lastName as string | null) ?? "",
    email: user.email,
    mobile: (u.mobile as string | null) ?? "",
    address: (u.address as string | null) ?? "",
    role: user.role,
    qualification: (u.qualification as string | null) ?? "",
    subject: (u.subject as string | null) ?? "",
    bio: (u.bio as string | null) ?? "",
    experience: (u.experience as string | null) ?? "",
    xp: user.xp,
    level: user.level,
    streakDays: user.streakDays,
    avatar: user.avatar ?? undefined,
    sessionToken,
    requireEmailOtp,
    requireMobileOtp,
    emailVerified,
    mobileVerified,
    otpPending,
  });
});

router.post("/auth/complete-login", async (req, res): Promise<void> => {
  const { userId } = req.body as Record<string, string>;
  if (!userId) {
    res.status(400).json({ error: "userId is required." });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, Number(userId)));
  if (!user) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  const [loginSettings] = await db.select({
    requireEmailOtp: settingsTable.requireEmailOtp,
    requireMobileOtp: settingsTable.requireMobileOtp,
  }).from(settingsTable).limit(1);

  const requireEmailOtp = loginSettings?.requireEmailOtp ?? false;
  const requireMobileOtp = loginSettings?.requireMobileOtp ?? false;

  if (requireEmailOtp && !user.emailVerified) {
    res.status(403).json({ error: "Email verification is required before completing login." });
    return;
  }
  if (requireMobileOtp && !user.mobileVerified) {
    res.status(403).json({ error: "Mobile verification is required before completing login." });
    return;
  }

  const sessionToken = crypto.randomUUID();
  await db.update(usersTable).set({ activeSessionToken: sessionToken }).where(eq(usersTable.id, user.id));

  const u = user as Record<string, unknown>;
  res.json({
    id: String(user.id),
    name: user.name,
    lastName: (u.lastName as string | null) ?? "",
    email: user.email,
    mobile: (u.mobile as string | null) ?? "",
    role: user.role,
    xp: user.xp,
    level: user.level,
    streakDays: user.streakDays,
    avatar: user.avatar ?? undefined,
    sessionToken,
  });
});

router.get("/auth/validate-session", async (req, res): Promise<void> => {
  const { userId, token } = req.query as Record<string, string>;
  if (!userId || !token) {
    res.json({ valid: false });
    return;
  }
  const idNum = Number(userId);
  if (isNaN(idNum)) { res.json({ valid: false }); return; }

  const [student] = await db
    .select({ activeSessionToken: usersTable.activeSessionToken, role: usersTable.role })
    .from(usersTable)
    .where(eq(usersTable.id, idNum));

  if (!student) {
    res.json({ valid: false });
    return;
  }
  if (student.role !== "student") {
    res.json({ valid: true });
    return;
  }
  res.json({ valid: student.activeSessionToken === token });
});

router.post("/auth/change-password", async (req, res): Promise<void> => {
  const { email, currentPassword, newPassword } = req.body as Record<string, string>;
  if (!email || !currentPassword || !newPassword) {
    res.status(400).json({ error: "email, currentPassword, and newPassword are required." });
    return;
  }
  if (newPassword.length < 6) {
    res.status(400).json({ error: "New password must be at least 6 characters." });
    return;
  }
  const cleanEmail = email.toLowerCase().trim();
  const [student] = await db.select().from(usersTable).where(eq(usersTable.email, cleanEmail));
  const [educator] = await db.select().from(educatorsTable).where(eq(educatorsTable.email, cleanEmail));
  const user = student ?? educator;
  if (!user) { res.status(404).json({ error: "Account not found." }); return; }
  const currentHash = hashPassword(currentPassword);
  if (user.passwordHash !== currentHash && user.passwordHash !== currentPassword) {
    res.status(401).json({ error: "Current password is incorrect." });
    return;
  }
  const newHash = hashPassword(newPassword);
  if (student) {
    await db.update(usersTable).set({ passwordHash: newHash }).where(eq(usersTable.email, cleanEmail));
  } else {
    await db.update(educatorsTable).set({ passwordHash: newHash }).where(eq(educatorsTable.email, cleanEmail));
  }
  res.json({ success: true });
});

export default router;
