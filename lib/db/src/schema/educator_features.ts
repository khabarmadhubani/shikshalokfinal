import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const educatorFeaturesTable = pgTable("educator_features", {
  id: serial("id").primaryKey(),
  educatorId: integer("educator_id").notNull().unique(),
  features: text("features").notNull().default("{}"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type EducatorFeatureRow = typeof educatorFeaturesTable.$inferSelect;
