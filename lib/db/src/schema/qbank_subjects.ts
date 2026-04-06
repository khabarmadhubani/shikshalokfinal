import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const qbankSubjectsTable = pgTable("qbank_subjects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  icon: text("icon").notNull().default("📚"),
  description: text("description"),
  color: text("color").notNull().default("#6366f1"),
  totalQuestions: integer("total_questions").notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertQbankSubjectSchema = createInsertSchema(qbankSubjectsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQbankSubject = z.infer<typeof insertQbankSubjectSchema>;
export type QbankSubject = typeof qbankSubjectsTable.$inferSelect;
