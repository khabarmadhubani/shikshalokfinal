import { pgTable, text, serial, integer, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { testsTable } from "./tests";

export const testQuestionsTable = pgTable("test_questions", {
  id: serial("id").primaryKey(),
  testId: integer("test_id").notNull().references(() => testsTable.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  options: json("options").$type<string[]>().notNull().default([]),
  correctIndex: integer("correct_index").notNull().default(0),
  explanation: text("explanation"),
  subject: text("subject"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTestQuestionSchema = createInsertSchema(testQuestionsTable).omit({ id: true, createdAt: true });
export type InsertTestQuestion = z.infer<typeof insertTestQuestionSchema>;
export type TestQuestion = typeof testQuestionsTable.$inferSelect;
