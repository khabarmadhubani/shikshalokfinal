import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const reelsTable = pgTable("reels", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").default(""),
  videoUrl: text("video_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  educatorName: text("educator_name").notNull(),
  educatorId: integer("educator_id"),
  courseId: integer("course_id"),
  viewsCount: integer("views_count").default(0).notNull(),
  likesCount: integer("likes_count").default(0).notNull(),
  status: text("status").default("active").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Reel = typeof reelsTable.$inferSelect;
export type InsertReel = typeof reelsTable.$inferInsert;
