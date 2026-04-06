import { pgTable, text, serial, integer, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { qbankSubjectsTable } from "./qbank_subjects";

export const qbankQuizzesTable = pgTable("qbank_quizzes", {
  id: serial("id").primaryKey(),
  subjectId: integer("subject_id").notNull().references(() => qbankSubjectsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  questionIds: json("question_ids").$type<number[]>().notNull().default([]),
  questionCount: integer("question_count").notNull().default(10),
  timer: integer("timer").notNull().default(30),
  difficulty: text("difficulty").notNull().default("mixed"),
  status: text("status").notNull().default("active"),
  attemptCount: integer("attempt_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertQbankQuizSchema = createInsertSchema(qbankQuizzesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQbankQuiz = z.infer<typeof insertQbankQuizSchema>;
export type QbankQuiz = typeof qbankQuizzesTable.$inferSelect;
