import { pgTable, serial, text, timestamp, varchar, integer } from "drizzle-orm/pg-core";

export const errors = pgTable("errors", {
  id: serial().primaryKey(),
  url: text().notNull(),
  errorType: varchar("error_type", { length: 100 }).notNull(),
  message: text().notNull(),
  severity: varchar("severity", { length: 20 }).notNull().default("medium"),
  status: varchar("status", { length: 20 }).notNull().default("open"),
  stackTrace: text("stack_trace"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

export const fixes = pgTable("fixes", {
  id: serial().primaryKey(),
  errorId: integer("error_id").notNull().references(() => errors.id),
  suggestion: text().notNull(),
  explanation: text().notNull(),
  codeSnippet: text("code_snippet"),
  aiModel: varchar("ai_model", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});
