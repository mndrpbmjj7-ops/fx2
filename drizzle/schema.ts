import { boolean, decimal, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const fxLots = mysqlTable("fxLots", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  transactionDate: varchar("transactionDate", { length: 10 }).notNull(),
  usdSent: decimal("usdSent", { precision: 14, scale: 2 }).notNull(),
  feeUsd: decimal("feeUsd", { precision: 14, scale: 2 }).notNull().default("0"),
  audReceived: decimal("audReceived", { precision: 14, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const rateAlerts = mysqlTable("rateAlerts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  targetRate: decimal("targetRate", { precision: 6, scale: 4 }).notNull(),
  direction: mysqlEnum("direction", ["above", "below"]).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  lastObservedRate: decimal("lastObservedRate", { precision: 6, scale: 4 }),
  triggeredAt: timestamp("triggeredAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FxLot = typeof fxLots.$inferSelect;
export type InsertFxLot = typeof fxLots.$inferInsert;
export type RateAlert = typeof rateAlerts.$inferSelect;
