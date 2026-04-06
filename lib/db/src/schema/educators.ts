import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const educatorsTable = pgTable("educators", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  lastName: text("last_name").notNull().default(""),
  email: text("email").notNull().unique(),
  mobile: text("mobile").notNull().default(""),
  address: text("address").notNull().default(""),
  city: text("city").notNull().default(""),
  state: text("state").notNull().default(""),
  pincode: text("pincode").notNull().default(""),
  qualification: text("qualification").notNull().default(""),
  subject: text("subject").notNull().default(""),
  bio: text("bio").notNull().default(""),
  experience: text("experience").notNull().default(""),
  role: text("role").notNull().default("educator"),
  status: text("status").notNull().default("active"),
  emailVerified: boolean("email_verified").notNull().default(false),
  mobileVerified: boolean("mobile_verified").notNull().default(false),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  streakDays: integer("streak_days").notNull().default(0),
  avatar: text("avatar"),
  passwordHash: text("password_hash").notNull().default(""),
  commissionRate: real("commission_rate"),
  followersCount: integer("followers_count").notNull().default(0),
  hidden: boolean("hidden").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertEducatorSchema = createInsertSchema(educatorsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEducator = z.infer<typeof insertEducatorSchema>;
export type Educator = typeof educatorsTable.$inferSelect;
