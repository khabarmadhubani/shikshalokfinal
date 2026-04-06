import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { educatorsTable } from "./educators";

export const educatorBankDetailsTable = pgTable("educator_bank_details", {
  id: serial("id").primaryKey(),
  educatorId: integer("educator_id").notNull().unique().references(() => educatorsTable.id, { onDelete: "cascade" }),
  accountHolderName: text("account_holder_name").notNull().default(""),
  bankName: text("bank_name").notNull().default(""),
  accountNumber: text("account_number").notNull().default(""),
  ifscCode: text("ifsc_code").notNull().default(""),
  upiId: text("upi_id").notNull().default(""),
  preferredMethod: text("preferred_method").notNull().default("bank"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type EducatorBankDetails = typeof educatorBankDetailsTable.$inferSelect;
