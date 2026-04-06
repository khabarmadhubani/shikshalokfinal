// Export your models here. Add one export per file
// export * from "./posts";
//
// Each model/table should ideally be split into different files.
// Each model/table should define a Drizzle table, insert schema, and types:
//
//   import { pgTable, text, serial } from "drizzle-orm/pg-core";
//   import { createInsertSchema } from "drizzle-zod";
//   import { z } from "zod/v4";
//
//   export const postsTable = pgTable("posts", {
//     id: serial("id").primaryKey(),
//     title: text("title").notNull(),
//   });
//
//   export const insertPostSchema = createInsertSchema(postsTable).omit({ id: true });
//   export type InsertPost = z.infer<typeof insertPostSchema>;
//   export type Post = typeof postsTable.$inferSelect;

export * from "./users";
export * from "./educators";
export * from "./courses";
export * from "./tests";
export * from "./settings";
export * from "./test_questions";
export * from "./course_lessons";
export * from "./otps";
export * from "./educator_features";
export * from "./enrollments";
export * from "./educator_payouts";
export * from "./reels";
export * from "./certificates";
export * from "./feedback";
export * from "./doubts";
export * from "./live_sessions";
export * from "./recorded_sessions";
export * from "./qbank_subjects";
export * from "./qbank_sub_categories";
export * from "./qbank_questions";
export * from "./qbank_quizzes";
export * from "./qbank_attempts";
export * from "./educator_bank_details";
export * from "./educator_payout_requests";
export * from "./live_session_payments";
export * from "./notifications";
export * from "./custom_pages";
export * from "./automation_workflows";