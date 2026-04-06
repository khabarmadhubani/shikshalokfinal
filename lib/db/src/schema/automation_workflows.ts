import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const automationWorkflowsTable = pgTable("automation_workflows", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  trigger: text("trigger").notNull(),
  type: text("type").notNull().default("email"),
  status: text("status").notNull().default("active"),
  actions: integer("actions").notNull().default(1),
  runs: integer("runs").notNull().default(0),
  description: text("description").notNull().default(""),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scheduledJobsTable = pgTable("scheduled_jobs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  schedule: text("schedule").notNull(),
  nextRunAt: text("next_run_at").notNull().default(""),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type AutomationWorkflow = typeof automationWorkflowsTable.$inferSelect;
export type InsertAutomationWorkflow = typeof automationWorkflowsTable.$inferInsert;
export type ScheduledJob = typeof scheduledJobsTable.$inferSelect;
export type InsertScheduledJob = typeof scheduledJobsTable.$inferInsert;
