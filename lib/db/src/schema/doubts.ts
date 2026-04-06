import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const doubtsTable = pgTable("doubts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  userName: text("user_name").notNull(),
  courseId: text("course_id").notNull(),
  courseTitle: text("course_title").notNull().default(""),
  title: text("title").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const doubtMessagesTable = pgTable("doubt_messages", {
  id: serial("id").primaryKey(),
  doubtId: integer("doubt_id").notNull(),
  senderName: text("sender_name").notNull(),
  senderType: text("sender_type").notNull().default("student"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Doubt = typeof doubtsTable.$inferSelect;
export type InsertDoubt = typeof doubtsTable.$inferInsert;
export type DoubtMessage = typeof doubtMessagesTable.$inferSelect;
export type InsertDoubtMessage = typeof doubtMessagesTable.$inferInsert;
