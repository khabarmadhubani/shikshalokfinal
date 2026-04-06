import { Router, type IRouter } from "express";
import { eq, sum, count, desc, ilike, inArray } from "drizzle-orm";
import {
  db, educatorsTable, enrollmentsTable, coursesTable, settingsTable,
  educatorPayoutsTable, educatorBankDetailsTable, educatorPayoutRequestsTable,
} from "@workspace/db";

const router: IRouter = Router();

router.get("/payouts/educator-earnings", async (_req, res): Promise<void> => {
  const [settings] = await db.select({ platformCommissionRate: settingsTable.platformCommissionRate }).from(settingsTable).limit(1);
  const globalRate = settings?.platformCommissionRate ?? 20;

  const educators = await db.select().from(educatorsTable).orderBy(educatorsTable.name);

  const results = await Promise.all(educators.map(async (edu) => {
    const effectiveRate = edu.commissionRate !== null && edu.commissionRate !== undefined
      ? edu.commissionRate
      : globalRate;

    const eduCourses = await db.select({ id: coursesTable.id })
      .from(coursesTable)
      .where(eq(coursesTable.instructor, `${edu.name}${edu.lastName ? " " + edu.lastName : ""}`));

    const courseIds = eduCourses.map(c => c.id);

    let totalRevenue = 0;
    let totalEnrollments = 0;

    if (courseIds.length > 0) {
      for (const cid of courseIds) {
        const [rev] = await db.select({ revenue: sum(enrollmentsTable.paidAmount), cnt: count() })
          .from(enrollmentsTable).where(eq(enrollmentsTable.courseId, cid));
        totalRevenue += Number(rev?.revenue ?? 0);
        totalEnrollments += Number(rev?.cnt ?? 0);
      }
    }

    const platformCut = Math.round(totalRevenue * (effectiveRate / 100) * 100) / 100;
    const educatorShare = Math.round((totalRevenue - platformCut) * 100) / 100;

    const payouts = await db.select({ total: sum(educatorPayoutsTable.amount) })
      .from(educatorPayoutsTable)
      .where(eq(educatorPayoutsTable.educatorId, edu.id));

    const totalPaid = Number(payouts[0]?.total ?? 0);
    const outstanding = Math.max(0, Math.round((educatorShare - totalPaid) * 100) / 100);

    return {
      id: String(edu.id),
      name: `${edu.name}${edu.lastName ? " " + edu.lastName : ""}`,
      email: edu.email,
      avatar: edu.avatar ?? null,
      subject: edu.subject,
      commissionRate: effectiveRate,
      hasCustomRate: edu.commissionRate !== null && edu.commissionRate !== undefined,
      totalRevenue,
      platformCut,
      educatorShare,
      totalPaid,
      outstanding,
      totalEnrollments,
      courseCount: courseIds.length,
    };
  }));

  res.json({ educators: results, globalCommissionRate: globalRate });
});

router.put("/payouts/educator-commission/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { commissionRate } = req.body as { commissionRate: number | null };

  const [edu] = await db.update(educatorsTable)
    .set({ commissionRate: commissionRate !== null ? Number(commissionRate) : null })
    .where(eq(educatorsTable.id, id))
    .returning();

  if (!edu) { res.status(404).json({ error: "Educator not found" }); return; }
  res.json({ success: true, commissionRate: edu.commissionRate });
});

router.put("/payouts/global-commission", async (req, res): Promise<void> => {
  const { rate } = req.body as { rate: number };
  const clamped = Math.max(0, Math.min(100, Number(rate)));
  await db.update(settingsTable).set({ platformCommissionRate: clamped });
  res.json({ success: true, rate: clamped });
});

router.post("/payouts/send", async (req, res): Promise<void> => {
  const { educatorId, amount, note } = req.body as { educatorId: number; amount: number; note?: string };
  if (!educatorId || !amount || amount <= 0) {
    res.status(400).json({ error: "educatorId and positive amount required" });
    return;
  }
  const [edu] = await db.select({ name: educatorsTable.name, lastName: educatorsTable.lastName })
    .from(educatorsTable).where(eq(educatorsTable.id, Number(educatorId)));
  if (!edu) { res.status(404).json({ error: "Educator not found" }); return; }

  const [payout] = await db.insert(educatorPayoutsTable).values({
    educatorId: Number(educatorId),
    educatorName: `${edu.name}${edu.lastName ? " " + edu.lastName : ""}`,
    amount: Number(amount),
    note: note ?? "",
    status: "paid",
  }).returning();

  res.status(201).json({ success: true, payout });
});

router.get("/payouts/history", async (req, res): Promise<void> => {
  const educatorId = req.query.educatorId ? Number(req.query.educatorId) : undefined;
  const limit = Math.min(100, Number(req.query.limit ?? 50));

  const rows = educatorId
    ? await db.select().from(educatorPayoutsTable)
        .where(eq(educatorPayoutsTable.educatorId, educatorId))
        .orderBy(desc(educatorPayoutsTable.createdAt)).limit(limit)
    : await db.select().from(educatorPayoutsTable)
        .orderBy(desc(educatorPayoutsTable.createdAt)).limit(limit);

  res.json({ payouts: rows.map(p => ({ ...p, id: String(p.id), createdAt: p.createdAt.toISOString() })) });
});

/* ─── WALLET: summary ─── */
router.get("/wallet/summary", async (req, res): Promise<void> => {
  const educatorId = Number(req.query.educatorId);
  if (!educatorId) { res.status(400).json({ error: "educatorId required" }); return; }

  const [settings] = await db.select({ platformCommissionRate: settingsTable.platformCommissionRate }).from(settingsTable).limit(1);
  const globalRate = settings?.platformCommissionRate ?? 20;

  const [educator] = await db.select().from(educatorsTable).where(eq(educatorsTable.id, educatorId));
  if (!educator) { res.status(404).json({ error: "Educator not found" }); return; }

  const effectiveRate = educator.commissionRate ?? globalRate;
  const fullName = `${educator.name}${educator.lastName ? " " + educator.lastName : ""}`;

  const eduCourses = await db.select({ id: coursesTable.id }).from(coursesTable).where(ilike(coursesTable.instructor, `%${educator.name}%`));
  const courseIds = eduCourses.map(c => c.id);

  let totalRevenue = 0;
  let totalEnrollments = 0;
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  let thisMonthRevenue = 0;
  let lastMonthRevenue = 0;

  if (courseIds.length > 0) {
    const [rev] = await db.select({ revenue: sum(enrollmentsTable.paidAmount), cnt: count() })
      .from(enrollmentsTable).where(inArray(enrollmentsTable.courseId, courseIds));
    totalRevenue += Number(rev?.revenue ?? 0);
    totalEnrollments += Number(rev?.cnt ?? 0);

    const allEnrollments = await db.select({ paidAmount: enrollmentsTable.paidAmount, createdAt: enrollmentsTable.createdAt })
      .from(enrollmentsTable).where(inArray(enrollmentsTable.courseId, courseIds));
    for (const e of allEnrollments) {
      const d = new Date(e.createdAt);
      if (d >= thisMonthStart) thisMonthRevenue += Number(e.paidAmount ?? 0);
      else if (d >= lastMonthStart && d < thisMonthStart) lastMonthRevenue += Number(e.paidAmount ?? 0);
    }
  }

  const platformCut = Math.round(totalRevenue * (effectiveRate / 100) * 100) / 100;
  const educatorShare = Math.round((totalRevenue - platformCut) * 100) / 100;
  const thisMonthNet = Math.round((thisMonthRevenue * (1 - effectiveRate / 100)) * 100) / 100;
  const lastMonthNet = Math.round((lastMonthRevenue * (1 - effectiveRate / 100)) * 100) / 100;

  const [paidRow] = await db.select({ total: sum(educatorPayoutsTable.amount) })
    .from(educatorPayoutsTable).where(eq(educatorPayoutsTable.educatorId, educatorId));
  const totalPaid = Math.round(Number(paidRow?.total ?? 0) * 100) / 100;
  const walletBalance = Math.max(0, Math.round((educatorShare - totalPaid) * 100) / 100);

  const [lastPayout] = await db.select().from(educatorPayoutsTable)
    .where(eq(educatorPayoutsTable.educatorId, educatorId))
    .orderBy(desc(educatorPayoutsTable.createdAt)).limit(1);

  const [lastRequest] = await db.select().from(educatorPayoutRequestsTable)
    .where(eq(educatorPayoutRequestsTable.educatorId, educatorId))
    .orderBy(desc(educatorPayoutRequestsTable.requestedAt)).limit(1);

  res.json({
    educatorName: fullName,
    walletBalance,
    totalGrossRevenue: totalRevenue,
    platformCut,
    commissionRate: effectiveRate,
    educatorShare,
    totalPaid,
    totalEnrollments,
    courseCount: courseIds.length,
    thisMonthRevenue,
    thisMonthNet,
    lastMonthRevenue,
    lastMonthNet,
    lastPayout: lastPayout ? { amount: lastPayout.amount, date: lastPayout.createdAt.toISOString(), note: lastPayout.note } : null,
    lastRequest: lastRequest ? { id: String(lastRequest.id), amount: lastRequest.amount, status: lastRequest.status, requestedAt: lastRequest.requestedAt.toISOString() } : null,
  });
});

/* ─── WALLET: bank details ─── */
router.get("/wallet/bank-details", async (req, res): Promise<void> => {
  const educatorId = Number(req.query.educatorId);
  if (!educatorId) { res.status(400).json({ error: "educatorId required" }); return; }
  const [details] = await db.select().from(educatorBankDetailsTable).where(eq(educatorBankDetailsTable.educatorId, educatorId));
  res.json(details ?? null);
});

router.post("/wallet/bank-details", async (req, res): Promise<void> => {
  const { educatorId, accountHolderName, bankName, accountNumber, ifscCode, upiId, preferredMethod } = req.body as Record<string, string>;
  if (!educatorId) { res.status(400).json({ error: "educatorId required" }); return; }
  const id = Number(educatorId);

  const [existing] = await db.select({ id: educatorBankDetailsTable.id }).from(educatorBankDetailsTable).where(eq(educatorBankDetailsTable.educatorId, id));
  if (existing) {
    const [updated] = await db.update(educatorBankDetailsTable).set({
      accountHolderName: accountHolderName ?? "",
      bankName: bankName ?? "",
      accountNumber: accountNumber ?? "",
      ifscCode: ifscCode ?? "",
      upiId: upiId ?? "",
      preferredMethod: preferredMethod ?? "bank",
      updatedAt: new Date(),
    }).where(eq(educatorBankDetailsTable.educatorId, id)).returning();
    res.json(updated);
  } else {
    const [created] = await db.insert(educatorBankDetailsTable).values({
      educatorId: id,
      accountHolderName: accountHolderName ?? "",
      bankName: bankName ?? "",
      accountNumber: accountNumber ?? "",
      ifscCode: ifscCode ?? "",
      upiId: upiId ?? "",
      preferredMethod: preferredMethod ?? "bank",
    }).returning();
    res.status(201).json(created);
  }
});

/* ─── WALLET: payout requests ─── */
router.post("/wallet/request-payout", async (req, res): Promise<void> => {
  const { educatorId, amount, note, accountHolderName, accountNumber, ifscCode, panNumber, mobileNumber, idType, idDocumentUrl } = req.body as {
    educatorId: number; amount?: number; note?: string;
    accountHolderName: string; accountNumber: string; ifscCode: string;
    panNumber: string; mobileNumber: string; idType: string; idDocumentUrl?: string;
  };
  if (!educatorId) {
    res.status(400).json({ error: "educatorId required" }); return;
  }
  if (!accountHolderName || !accountNumber || !ifscCode || !panNumber || !mobileNumber || !idType) {
    res.status(400).json({ error: "Full Name, Account Number, IFSC Code, PAN Number, Mobile Number, and ID Type are required" }); return;
  }
  const [educator] = await db.select().from(educatorsTable).where(eq(educatorsTable.id, Number(educatorId)));
  if (!educator) { res.status(404).json({ error: "Educator not found" }); return; }

  const [request] = await db.insert(educatorPayoutRequestsTable).values({
    educatorId: Number(educatorId),
    educatorName: `${educator.name}${educator.lastName ? " " + educator.lastName : ""}`,
    amount: amount ? Number(amount) : 0,
    accountHolderName: accountHolderName.trim(),
    bankName: "",
    accountNumber: accountNumber.trim(),
    ifscCode: ifscCode.trim().toUpperCase(),
    upiId: "",
    preferredMethod: "bank",
    panNumber: panNumber.trim().toUpperCase(),
    mobileNumber: mobileNumber.trim(),
    idType: idType.trim(),
    idDocumentUrl: idDocumentUrl ?? "",
    note: note ?? "",
    status: "pending",
  }).returning();

  res.status(201).json({ success: true, request: { ...request, id: String(request.id), requestedAt: request.requestedAt.toISOString() } });
});

router.get("/wallet/payout-requests", async (req, res): Promise<void> => {
  const educatorId = Number(req.query.educatorId);
  if (!educatorId) { res.status(400).json({ error: "educatorId required" }); return; }
  const rows = await db.select().from(educatorPayoutRequestsTable)
    .where(eq(educatorPayoutRequestsTable.educatorId, educatorId))
    .orderBy(desc(educatorPayoutRequestsTable.requestedAt)).limit(20);
  res.json({ requests: rows.map(r => ({ ...r, id: String(r.id), requestedAt: r.requestedAt.toISOString(), resolvedAt: r.resolvedAt?.toISOString() ?? null })) });
});

/* ─── ADMIN: payout requests ─── */
router.get("/admin/payout-requests", async (_req, res): Promise<void> => {
  const rows = await db.select().from(educatorPayoutRequestsTable).orderBy(desc(educatorPayoutRequestsTable.requestedAt)).limit(100);
  res.json({ requests: rows.map(r => ({ ...r, id: String(r.id), requestedAt: r.requestedAt.toISOString(), resolvedAt: r.resolvedAt?.toISOString() ?? null })) });
});

router.put("/admin/payout-requests/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const { status, adminNote } = req.body as { status: "approved" | "rejected"; adminNote?: string };
  if (!status || !["approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "status must be approved or rejected" }); return;
  }
  const [updated] = await db.update(educatorPayoutRequestsTable).set({
    status,
    adminNote: adminNote ?? "",
    resolvedAt: new Date(),
  }).where(eq(educatorPayoutRequestsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Request not found" }); return; }

  if (status === "approved") {
    await db.insert(educatorPayoutsTable).values({
      educatorId: updated.educatorId,
      educatorName: updated.educatorName,
      amount: updated.amount,
      note: `Payout request #${id}${adminNote ? ": " + adminNote : ""}`,
      status: "paid",
    });
  }

  res.json({ success: true, request: { ...updated, id: String(updated.id), requestedAt: updated.requestedAt.toISOString(), resolvedAt: updated.resolvedAt?.toISOString() ?? null } });
});

export default router;
