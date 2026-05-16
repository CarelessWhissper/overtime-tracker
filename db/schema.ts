import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const otEntries = sqliteTable("ot_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  hoursMinutes: integer("hours_minutes").notNull(),
  description: text("description").notNull(),
  projectTag: text("project_tag"),
  createdAt: integer("created_at")
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at")
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  submittedAt: integer("submitted_at"),
});

export type OtEntry = typeof otEntries.$inferSelect;
export type NewOtEntry = typeof otEntries.$inferInsert;
