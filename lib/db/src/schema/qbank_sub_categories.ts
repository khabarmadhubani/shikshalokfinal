import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { qbankSubjectsTable } from "./qbank_subjects";

export const qbankSubCategoriesTable = pgTable("qbank_sub_categories", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").notNull().references(() => qbankSubjectsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  icon: text("icon").notNull().default("📁"),
  description: text("description"),
  color: text("color").notNull().default("#6366f1"),
  totalQuestions: integer("total_questions").notNull().default(0),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertQbankSubCategorySchema = createInsertSchema(qbankSubCategoriesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQbankSubCategory = z.infer<typeof insertQbankSubCategorySchema>;
export type QbankSubCategory = typeof qbankSubCategoriesTable.$inferSelect;
