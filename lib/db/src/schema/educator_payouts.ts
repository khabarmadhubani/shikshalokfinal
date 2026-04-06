import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { educatorsTable } from "./educators";

export const educatorPayoutsTable = pgTable("educator_payouts", {
  id: serial("id").primaryKey(),
  educatorId: integer("educator_id").notNull().references(() => educatorsTable.id, { onDelete: "cascade" }),
  educatorName: text("educator_name").notNull().default(""),
  amount: real("amount").notNull().default(0),
  note: text("note").notNull().default(""),
  status: text("status").notNull().default("paid"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EducatorPayout = typeof educatorPayoutsTable.$inferSelect;
