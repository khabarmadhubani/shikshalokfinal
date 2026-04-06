import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const certificatesTable = pgTable("certificates", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  studentName: text("student_name").notNull().default(""),
  studentEmail: text("student_email").notNull().default(""),
  courseId: integer("course_id").notNull(),
  courseTitle: text("course_title").notNull().default(""),
  issuedBy: text("issued_by").notNull().default(""),
  templateStyle: text("template_style").notNull().default("classic"),
  logoUrl: text("logo_url").default(""),
  status: text("status").notNull().default("issued"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Certificate = typeof certificatesTable.$inferSelect;
