import { Router, type IRouter } from "express";
import { count, sum, sql, desc, gt } from "drizzle-orm";
import { db, enrollmentsTable, coursesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/finance/stats", async (_req, res): Promise<void> => {
  const [{ totalRevenue }] = await db.select({ totalRevenue: sum(enrollmentsTable.paidAmount) }).from(enrollmentsTable);
  const [{ totalTx }] = await db.select({ totalTx: count() }).from(enrollmentsTable);
  const [{ paidTx }] = await db.select({ paidTx: count() }).from(enrollmentsTable).where(gt(enrollmentsTable.paidAmount, 0));

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [{ mrr }] = await db.select({ mrr: sum(enrollmentsTable.paidAmount) }).from(enrollmentsTable)
    .where(sql`${enrollmentsTable.createdAt} >= ${thirtyDaysAgo.toISOString()}`);

  res.json({
    totalRevenue: Number(totalRevenue ?? 0),
    mrr: Number(mrr ?? 0),
    totalTransactions: Number(totalTx),
    paidTransactions: Number(paidTx),
  });
});

router.get("/finance/transactions", async (req, res): Promise<void> => {
  const page = Math.max(1, Number(req.query.page ?? 1));
  const limit = Math.min(50, Number(req.query.limit ?? 20));
  const offset = (page - 1) * limit;

  const rows = await db.select({
    id: enrollmentsTable.id,
    studentName: enrollmentsTable.studentName,
    studentEmail: enrollmentsTable.studentEmail,
    courseTitle: enrollmentsTable.courseTitle,
    paidAmount: enrollmentsTable.paidAmount,
    paymentMethod: enrollmentsTable.paymentMethod,
    status: enrollmentsTable.status,
    createdAt: enrollmentsTable.createdAt,
  })
    .from(enrollmentsTable)
    .orderBy(desc(enrollmentsTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ total }] = await db.select({ total: count() }).from(enrollmentsTable);

  res.json({
    transactions: rows.map(r => ({
      ...r,
      id: String(r.id),
      createdAt: r.createdAt.toISOString(),
    })),
    total: Number(total),
    page,
    limit,
  });
});

router.get("/finance/chart", async (_req, res): Promise<void> => {
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
  twelveMonthsAgo.setDate(1);
  twelveMonthsAgo.setHours(0, 0, 0, 0);

  const rows = await db.select({
    month: sql<string>`TO_CHAR(${enrollmentsTable.createdAt}, 'Mon')`,
    monthNum: sql<number>`EXTRACT(MONTH FROM ${enrollmentsTable.createdAt})::int`,
    yearNum: sql<number>`EXTRACT(YEAR FROM ${enrollmentsTable.createdAt})::int`,
    revenue: sum(enrollmentsTable.paidAmount),
    paid: sum(sql<number>`CASE WHEN ${enrollmentsTable.paidAmount} > 0 THEN ${enrollmentsTable.paidAmount} ELSE 0 END`),
    free: count(),
  })
    .from(enrollmentsTable)
    .where(sql`${enrollmentsTable.createdAt} >= ${twelveMonthsAgo.toISOString()}`)
    .groupBy(
      sql`TO_CHAR(${enrollmentsTable.createdAt}, 'Mon')`,
      sql`EXTRACT(MONTH FROM ${enrollmentsTable.createdAt})`,
      sql`EXTRACT(YEAR FROM ${enrollmentsTable.createdAt})`,
    )
    .orderBy(
      sql`EXTRACT(YEAR FROM ${enrollmentsTable.createdAt})`,
      sql`EXTRACT(MONTH FROM ${enrollmentsTable.createdAt})`,
    );

  res.json({
    monthlyChart: rows.map(r => ({
      month: r.month,
      revenue: Number(r.revenue ?? 0),
      subscriptions: Math.floor(Number(r.paid ?? 0) * 0.6),
      courses: Math.floor(Number(r.paid ?? 0) * 0.4),
    })),
  });
});

router.get("/finance/plans", async (_req, res): Promise<void> => {
  const [{ freeCount }] = await db.select({ freeCount: count() }).from(enrollmentsTable)
    .where(sql`${enrollmentsTable.paidAmount} = 0`);
  const [{ proCount }] = await db.select({ proCount: count() }).from(enrollmentsTable)
    .where(sql`${enrollmentsTable.paidAmount} > 0 AND ${enrollmentsTable.paidAmount} <= 1500`);
  const [{ eliteCount }] = await db.select({ eliteCount: count() }).from(enrollmentsTable)
    .where(sql`${enrollmentsTable.paidAmount} > 1500`);

  const total = Number(freeCount) + Number(proCount) + Number(eliteCount) || 1;

  res.json({
    plans: [
      { name: "Free", count: Number(freeCount), percentage: Math.round((Number(freeCount) / total) * 100) },
      { name: "Pro", count: Number(proCount), percentage: Math.round((Number(proCount) / total) * 100) },
      { name: "Elite", count: Number(eliteCount), percentage: Math.round((Number(eliteCount) / total) * 100) },
    ],
  });
});

export default router;
