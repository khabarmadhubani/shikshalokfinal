import { pgTable, text, serial, integer, json, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { qbankSubjectsTable } from "./qbank_subjects";
import { qbankSubCategoriesTable } from "./qbank_sub_categories";

export const qbankQuestionsTable = pgTable("qbank_questions", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").notNull().references(() => qbankSubjectsTable.id, { onDelete: "cascade" }),
  subCategoryId: integer("sub_category_id").references(() => qbankSubCategoriesTable.id, { onDelete: "set null" }),
  questionText: text("question_text").notNull(),
  options: json("options").$type<string[]>().notNull().default([]),
  correctIndex: integer("correct_index").notNull().default(0),
  explanation: text("explanation"),
  difficulty: text("difficulty").notNull().default("medium"),
  tags: json("tags").$type<string[]>().notNull().default([]),
  imageUrl: text("image_url"),
  isDaily: boolean("is_daily").notNull().default(false),
  attemptCount: integer("attempt_count").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertQbankQuestionSchema = createInsertSchema(qbankQuestionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQbankQuestion = z.infer<typeof insertQbankQuestionSchema>;
export type QbankQuestion = typeof qbankQuestionsTable.$inferSelect;
