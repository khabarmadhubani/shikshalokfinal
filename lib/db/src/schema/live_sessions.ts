import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";

export const liveSessionsTable = pgTable("live_sessions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  thumbnail: text("thumbnail").notNull().default(""),
  educatorId: integer("educator_id").notNull().default(0),
  educatorName: text("educator_name").notNull().default(""),
  subject: text("subject").notNull().default(""),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  status: text("status").notNull().default("scheduled"),
  streamUrl: text("stream_url").notNull().default(""),
  chatEnabled: boolean("chat_enabled").notNull().default(true),
  isPaid: boolean("is_paid").notNull().default(false),
  price: integer("price").notNull().default(0),
  viewerCount: integer("viewer_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
});

export const liveChatMessagesTable = pgTable("live_chat_messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  userId: text("user_id").notNull().default(""),
  userName: text("user_name").notNull(),
  message: text("message").notNull(),
  isHost: boolean("is_host").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LiveSession = typeof liveSessionsTable.$inferSelect;
export type InsertLiveSession = typeof liveSessionsTable.$inferInsert;
export type LiveChatMessage = typeof liveChatMessagesTable.$inferSelect;
export type InsertLiveChatMessage = typeof liveChatMessagesTable.$inferInsert;
