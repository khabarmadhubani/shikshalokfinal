import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const coursesTable = pgTable("courses", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  instructor: text("instructor").notNull(),
  category: text("category").notNull(),
  status: text("status").notNull().default("draft"),
  rating: real("rating").notNull().default(0),
  studentsCount: integer("students_count").notNull().default(0),
  lessonsCount: integer("lessons_count").notNull().default(0),
  duration: text("duration").notNull().default("0h 0m"),
  price: real("price").notNull().default(0),
  discountedPrice: real("discounted_price"),
  isFree: boolean("is_free").notNull().default(false),
  isPremium: boolean("is_premium").notNull().default(false),
  tags: text("tags").array().notNull().default([]),
  description: text("description").notNull().default(""),
  revenue: real("revenue").notNull().default(0),
  thumbnailUrl: text("thumbnail_url"),
  introVideoUrl: text("intro_video_url"),
  reelsViewCount: integer("reels_view_count").notNull().default(0),
  likesCount: integer("likes_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof coursesTable.$inferSelect;
