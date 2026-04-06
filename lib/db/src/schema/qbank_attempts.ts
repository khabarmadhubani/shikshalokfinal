import { pgTable, text, serial, integer, json, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { qbankQuizzesTable } from "./qbank_quizzes";

export const qbankAttemptsTable = pgTable("qbank_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  quizId: integer("quiz_id").references(() => qbankQuizzesTable.id, { onDelete: "set null" }),
  subjectId: integer("subject_id").notNull(),
  mode: text("mode").notNull().default("practice"),
  answers: json("answers").$type<Record<number, number>>().notNull().default({}),
  score: real("score").notNull().default(0),
  totalQuestions: integer("total_questions").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  timeTaken: integer("time_taken").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQbankAttemptSchema = createInsertSchema(qbankAttemptsTable).omit({ id: true, completedAt: true });
export type InsertQbankAttempt = z.infer<typeof insertQbankAttemptSchema>;
export type QbankAttempt = typeof qbankAttemptsTable.$inferSelect;
