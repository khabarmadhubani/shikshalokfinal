import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { educatorsTable } from "./educators";

export const educatorPayoutRequestsTable = pgTable("educator_payout_requests", {
  id: serial("id").primaryKey(),
  educatorId: integer("educator_id").notNull().references(() => educatorsTable.id, { onDelete: "cascade" }),
  educatorName: text("educator_name").notNull().default(""),
  amount: real("amount").notNull().default(0),
  accountHolderName: text("account_holder_name").notNull().default(""),
  bankName: text("bank_name").notNull().default(""),
  accountNumber: text("account_number").notNull().default(""),
  ifscCode: text("ifsc_code").notNull().default(""),
  upiId: text("upi_id").notNull().default(""),
  preferredMethod: text("preferred_method").notNull().default("bank"),
  panNumber: text("pan_number").notNull().default(""),
  mobileNumber: text("mobile_number").notNull().default(""),
  idType: text("id_type").notNull().default(""),
  idDocumentUrl: text("id_document_url").notNull().default(""),
  note: text("note").notNull().default(""),
  status: text("status").notNull().default("pending"),
  adminNote: text("admin_note").notNull().default(""),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export type EducatorPayoutRequest = typeof educatorPayoutRequestsTable.$inferSelect;
