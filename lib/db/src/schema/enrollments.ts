import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { coursesTable } from "./courses";

export const enrollmentsTable = pgTable("enrollments", {
  id: serial("id").primaryKey(),
  studentName: text("student_name").notNull().default(""),
  studentEmail: text("student_email").notNull().default(""),
  userId: integer("user_id"),
  courseId: integer("course_id").notNull().references(() => coursesTable.id, { onDelete: "cascade" }),
  courseTitle: text("course_title").notNull().default(""),
  paidAmount: real("paid_amount").notNull().default(0),
  paymentId: text("payment_id").notNull().default(""),
  paymentMethod: text("payment_method").notNull().default("free"),
  status: text("status").notNull().default("completed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Enrollment = typeof enrollmentsTable.$inferSelect;
