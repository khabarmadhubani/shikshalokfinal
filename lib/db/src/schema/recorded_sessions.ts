import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const recordedSessionsTable = pgTable("recorded_sessions", {
  id: serial("id").primaryKey(),
  liveSessionId: integer("live_session_id").notNull(),
  educatorId: integer("educator_id").notNull().default(0),
  educatorName: text("educator_name").notNull().default(""),
  title: text("title").notNull().default(""),
  videoPath: text("video_path").notNull(),
  duration: integer("duration").notNull().default(0),
  viewCount: integer("view_count").notNull().default(0),
  mimeType: text("mime_type").notNull().default("video/webm"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type RecordedSession = typeof recordedSessionsTable.$inferSelect;
export type InsertRecordedSession = typeof recordedSessionsTable.$inferInsert;
