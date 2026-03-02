import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("client"),
  trainerId: varchar("trainer_id"),
  sessionType: integer("session_type").default(2),
  createdAt: timestamp("created_at").defaultNow(),
});

export const availability = pgTable("availability", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  trainerId: varchar("trainer_id").notNull().references(() => users.id),
  dayOfWeek: integer("day_of_week").notNull(),
  startHour: integer("start_hour").notNull(),
  endHour: integer("end_hour").notNull(),
  maxClients: integer("max_clients").notNull().default(4),
  isActive: boolean("is_active").notNull().default(true),
});

export const sessions = pgTable("sessions", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  trainerId: varchar("trainer_id").notNull().references(() => users.id),
  clientId: varchar("client_id").notNull().references(() => users.id),
  date: timestamp("date").notNull(),
  startHour: integer("start_hour").notNull(),
  status: text("status").notNull().default("pending"), // pending, approved, rejected, cancelled
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  name: true,
  email: true,
  password: true,
  role: true,
  trainerId: true,
  sessionType: true,
});

export const insertAvailabilitySchema = createInsertSchema(availability).pick({
  trainerId: true,
  dayOfWeek: true,
  startHour: true,
  endHour: true,
  maxClients: true,
});

export const insertSessionSchema = createInsertSchema(sessions).pick({
  trainerId: true,
  clientId: true,
  date: true,
  startHour: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Availability = typeof availability.$inferSelect;
export type InsertAvailability = z.infer<typeof insertAvailabilitySchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
