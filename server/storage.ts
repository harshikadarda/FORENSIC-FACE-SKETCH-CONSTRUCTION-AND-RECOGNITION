import {
  users,
  datasetImages,
  sketches,
  sketchEmbeddings,
  type User,
  type UpsertUser,
  type DatasetImage,
  type InsertDatasetImage,
  type Sketch,
  type InsertSketch,
  type SketchEmbedding,
  type InsertSketchEmbedding,
} from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { MockStorage } from "./mock-storage";

// Use mock storage for development without database
export const storage = new MockStorage();

let db: any = null;


export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, data: Partial<UpsertUser>): Promise<User>;

  // Dataset images operations
  createDatasetImage(data: InsertDatasetImage): Promise<DatasetImage>;
  getDatasetImagesByUser(userId: string): Promise<DatasetImage[]>;
  getDatasetImagesByCategory(userId: string, category: string): Promise<DatasetImage[]>;
  findDatasetImage(userId: string, name: string, category: string): Promise<DatasetImage | undefined>;
  deleteDatasetImage(id: string, userId: string): Promise<void>;

  // Sketches operations
  createSketch(data: InsertSketch): Promise<Sketch>;
  getSketchesByUser(userId: string): Promise<Sketch[]>;
  getSketch(id: string): Promise<Sketch | undefined>;
  updateSketch(id: string, userId: string, data: Partial<InsertSketch>): Promise<Sketch>;
  deleteSketch(id: string, userId: string): Promise<void>;
  updateSketchProcessedTime(id: string): Promise<void>;

  // Sketch embeddings operations
  createSketchEmbedding(data: InsertSketchEmbedding): Promise<SketchEmbedding>;
  getSketchEmbedding(sketchId: string): Promise<SketchEmbedding | undefined>;
  getAllSketchEmbeddings(): Promise<SketchEmbedding[]>;
  deleteSketchEmbedding(sketchId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUser = await this.getUserByEmail(userData.email!);

    if (existingUser) {
      const [updated] = await db
        .update(users)
        .set({
          firstName: userData.firstName,
          lastName: userData.lastName,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.email, userData.email!))
        .returning();
      return updated;
    }

    return await this.createUser(userData);
  }

  async updateUser(id: string, data: Partial<UpsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Dataset images
  async createDatasetImage(data: InsertDatasetImage): Promise<DatasetImage> {
    const [image] = await db.insert(datasetImages).values(data).returning();
    return image;
  }

  async getDatasetImagesByUser(userId: string): Promise<DatasetImage[]> {
    return await db
      .select()
      .from(datasetImages)
      .where(eq(datasetImages.userId, userId))
      .orderBy(desc(datasetImages.createdAt));
  }

  async getDatasetImagesByCategory(userId: string, category: string): Promise<DatasetImage[]> {
    return await db
      .select()
      .from(datasetImages)
      .where(and(eq(datasetImages.userId, userId), eq(datasetImages.category, category)))
      .orderBy(desc(datasetImages.createdAt));
  }

  async findDatasetImage(userId: string, name: string, category: string): Promise<DatasetImage | undefined> {
    const [image] = await db
      .select()
      .from(datasetImages)
      .where(and(
        eq(datasetImages.userId, userId),
        eq(datasetImages.name, name),
        eq(datasetImages.category, category)
      ))
      .limit(1);
    return image;
  }

  async deleteDatasetImage(id: string, userId: string): Promise<void> {
    await db
      .delete(datasetImages)
      .where(and(eq(datasetImages.id, id), eq(datasetImages.userId, userId)));
  }

  // Sketches
  async createSketch(data: InsertSketch): Promise<Sketch> {
    const [sketch] = await db.insert(sketches).values(data).returning();
    return sketch;
  }

  async getSketchesByUser(userId: string): Promise<Sketch[]> {
    return await db
      .select()
      .from(sketches)
      .where(eq(sketches.userId, userId))
      .orderBy(desc(sketches.createdAt));
  }

  async getSketch(id: string): Promise<Sketch | undefined> {
    const [sketch] = await db.select().from(sketches).where(eq(sketches.id, id));
    return sketch;
  }

  async updateSketch(id: string, userId: string, data: Partial<InsertSketch>): Promise<Sketch> {
    const [sketch] = await db
      .update(sketches)
      .set({ ...data, updatedAt: new Date() })
      .where(and(eq(sketches.id, id), eq(sketches.userId, userId)))
      .returning();
    return sketch;
  }

  async deleteSketch(id: string, userId: string): Promise<void> {
    await db.delete(sketches).where(and(eq(sketches.id, id), eq(sketches.userId, userId)));
  }

  async updateSketchProcessedTime(id: string): Promise<void> {
    await db
      .update(sketches)
      .set({ lastProcessedAt: new Date() })
      .where(eq(sketches.id, id));
  }

  // Sketch embeddings
  async createSketchEmbedding(data: InsertSketchEmbedding): Promise<SketchEmbedding> {
    // Delete existing embedding if it exists
    await this.deleteSketchEmbedding(data.sketchId);
    
    const [embedding] = await db.insert(sketchEmbeddings).values(data).returning();
    return embedding;
  }

  async getSketchEmbedding(sketchId: string): Promise<SketchEmbedding | undefined> {
    const [embedding] = await db
      .select()
      .from(sketchEmbeddings)
      .where(eq(sketchEmbeddings.sketchId, sketchId));
    return embedding;
  }

  async getAllSketchEmbeddings(): Promise<SketchEmbedding[]> {
    return await db.select().from(sketchEmbeddings);
  }

  async deleteSketchEmbedding(sketchId: string): Promise<void> {
    await db.delete(sketchEmbeddings).where(eq(sketchEmbeddings.sketchId, sketchId));
  }
}

