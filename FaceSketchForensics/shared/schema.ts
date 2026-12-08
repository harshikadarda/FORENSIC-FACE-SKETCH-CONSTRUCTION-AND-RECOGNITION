import { sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  username: varchar("username").unique(),
  profileImageUrl: varchar("profile_image_url"),
  authProvider: varchar("auth_provider").default("local"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Dataset images table - stores facial feature reference images
export const datasetImages = pgTable("dataset_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name").notNull(),
  category: varchar("category").notNull(), // eyes, nose, mouth, face, etc.
  imageUrl: text("image_url").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Sketches table - stores user-created face sketches
export const sketches = pgTable("sketches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name").notNull(),
  features: jsonb("features").notNull(), // Array of placed features with positions
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  lastProcessedAt: timestamp("last_processed_at"), // When embeddings were last generated
});

// Sketch embeddings table - stores preprocessed feature vectors for similarity matching
export const sketchEmbeddings = pgTable("sketch_embeddings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sketchId: varchar("sketch_id").notNull().references(() => sketches.id, { onDelete: "cascade" }),
  perceptualHash: text("perceptual_hash").notNull(), // pHash for quick similarity check
  histogram: jsonb("histogram").notNull(), // Color/grayscale histogram
  edgeData: jsonb("edge_data"), // Edge detection data
  processedAt: timestamp("processed_at").defaultNow(),
  version: varchar("version").notNull().default("1.0"), // For tracking preprocessing version
});

// Export types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertDatasetImage = typeof datasetImages.$inferInsert;
export type DatasetImage = typeof datasetImages.$inferSelect;

export type InsertSketch = typeof sketches.$inferInsert;
export type Sketch = typeof sketches.$inferSelect;

export type InsertSketchEmbedding = typeof sketchEmbeddings.$inferInsert;
export type SketchEmbedding = typeof sketchEmbeddings.$inferSelect;

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;

export const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
});

export type SignupData = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional(),
});

export type LoginData = z.infer<typeof loginSchema>;

export const updateProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required").optional(),
  lastName: z.string().min(1, "Last name is required").optional(),
  username: z.string().min(3, "Username must be at least 3 characters").max(30, "Username must be at most 30 characters").regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers, and underscores").optional(),
  email: z.string().email("Invalid email address").optional(),
});

export type UpdateProfileData = z.infer<typeof updateProfileSchema>;

export const insertDatasetImageSchema = createInsertSchema(datasetImages).omit({
  id: true,
  createdAt: true,
});

export const insertSketchSchema = createInsertSchema(sketches).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastProcessedAt: true,
});

export const insertSketchEmbeddingSchema = createInsertSchema(sketchEmbeddings).omit({
  id: true,
  processedAt: true,
});
