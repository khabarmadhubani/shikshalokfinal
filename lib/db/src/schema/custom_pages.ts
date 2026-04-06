import { pgTable, text, serial, boolean, timestamp } from "drizzle-orm/pg-core";

export const customPagesTable = pgTable("custom_pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  content: text("content"),
  imageUrl: text("image_url"),
  isPublished: boolean("is_published").notNull().default(true),
  showInNav: boolean("show_in_nav").notNull().default(false),
  navLabel: text("nav_label"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomPage = typeof customPagesTable.$inferSelect;
export type InsertCustomPage = typeof customPagesTable.$inferInsert;
