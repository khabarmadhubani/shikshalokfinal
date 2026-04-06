import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const testsTable = pgTable("tests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  questionCount: integer("question_count").notNull().default(0),
  duration: integer("duration").notNull().default(60),
  difficulty: text("difficulty").notNull().default("medium"),
  negativeMarking: boolean("negative_marking").notNull().default(false),
  maxScore: real("max_score").notNull().default(100),
  attemptedBy: integer("attempted_by").notNull().default(0),
  avgScore: real("avg_score").notNull().default(0),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertTestSchema = createInsertSchema(testsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertTest = z.infer<typeof insertTestSchema>;
export type MockTest = typeof testsTable.$inferSelect;
