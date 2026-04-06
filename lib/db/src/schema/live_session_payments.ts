import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const liveSessionPaymentsTable = pgTable("live_session_payments", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  userId: integer("user_id").notNull(),
  studentName: text("student_name").notNull().default(""),
  studentEmail: text("student_email").notNull().default(""),
  paidAmount: integer("paid_amount").notNull().default(0),
  paymentMethod: text("payment_method").notNull().default("online"),
  paymentRef: text("payment_ref").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LiveSessionPayment = typeof liveSessionPaymentsTable.$inferSelect;
export type InsertLiveSessionPayment = typeof liveSessionPaymentsTable.$inferInsert;
