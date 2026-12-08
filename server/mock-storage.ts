import { randomUUID } from "crypto";
import type {
  User,
  UpsertUser,
  DatasetImage,
  InsertDatasetImage,
  Sketch,
  InsertSketch,
  SketchEmbedding,
  InsertSketchEmbedding,
} from "@shared/schema";
import type { IStorage } from "./storage";

// In-memory storage for development without database
export class MockStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private datasetImages: Map<string, DatasetImage> = new Map();
  private sketches: Map<string, Sketch> = new Map();
  private sketchEmbeddings: Map<string, SketchEmbedding> = new Map();

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === email);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.username === username);
  }

  async createUser(user: UpsertUser): Promise<User> {
    const newUser: User = {
      id: randomUUID(),
      email: user.email,
      username: user.username || "",
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      password: user.password || null,
      authProvider: null,
      profileImageUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(newUser.id, newUser);
    return newUser;
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    if (user.id) {
      const existing = this.users.get(user.id);
      if (existing) {
        const updated: User = { ...existing, ...user, updatedAt: new Date() } as User;
        this.users.set(user.id, updated);
        return updated;
      }
    }
    return this.createUser(user);
  }

  async updateUser(id: string, data: Partial<UpsertUser>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("User not found");
    const updated: User = { ...user, ...data, updatedAt: new Date() } as User;
    this.users.set(id, updated);
    return updated;
  }

  // Dataset images operations
  async createDatasetImage(data: InsertDatasetImage): Promise<DatasetImage> {
    const image: DatasetImage = {
      id: randomUUID(),
      userId: data.userId,
      name: data.name,
      category: data.category,
      imageUrl: data.imageUrl,
      createdAt: new Date(),
    };
    this.datasetImages.set(image.id, image);
    return image;
  }

  async getDatasetImagesByUser(userId: string): Promise<DatasetImage[]> {
    return Array.from(this.datasetImages.values()).filter(
      (img) => img.userId === userId
    );
  }

  async getDatasetImagesByCategory(
    userId: string,
    category: string
  ): Promise<DatasetImage[]> {
    return Array.from(this.datasetImages.values()).filter(
      (img) => img.userId === userId && img.category === category
    );
  }

  async findDatasetImage(
    userId: string,
    name: string,
    category: string
  ): Promise<DatasetImage | undefined> {
    return Array.from(this.datasetImages.values()).find(
      (img) =>
        img.userId === userId && img.name === name && img.category === category
    );
  }

  async deleteDatasetImage(id: string, userId: string): Promise<void> {
    const image = this.datasetImages.get(id);
    if (image?.userId === userId) {
      this.datasetImages.delete(id);
    }
  }

  // Sketches operations
  async createSketch(data: InsertSketch): Promise<Sketch> {
    const sketch: Sketch = {
      id: randomUUID(),
      userId: data.userId,
      name: data.name,
      features: data.features || {},
      createdAt: new Date(),
      updatedAt: new Date(),
      lastProcessedAt: null,
    };
    this.sketches.set(sketch.id, sketch);
    return sketch;
  }

  async getSketchesByUser(userId: string): Promise<Sketch[]> {
    return Array.from(this.sketches.values())
      .filter((sketch) => sketch.userId === userId)
      .sort(
        (a, b) =>
          (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)
      );
  }

  async getSketch(id: string): Promise<Sketch | undefined> {
    return this.sketches.get(id);
  }

  async updateSketch(
    id: string,
    userId: string,
    data: Partial<InsertSketch>
  ): Promise<Sketch> {
    const sketch = this.sketches.get(id);
    if (!sketch || sketch.userId !== userId)
      throw new Error("Sketch not found");
    const updated: Sketch = { ...sketch, ...data, updatedAt: new Date() } as Sketch;
    this.sketches.set(id, updated);
    return updated;
  }

  async deleteSketch(id: string, userId: string): Promise<void> {
    const sketch = this.sketches.get(id);
    if (sketch?.userId === userId) {
      this.sketches.delete(id);
    }
  }

  async updateSketchProcessedTime(id: string): Promise<void> {
    const sketch = this.sketches.get(id);
    if (sketch) {
      sketch.lastProcessedAt = new Date();
      this.sketches.set(id, sketch);
    }
  }

  // Sketch embeddings operations
  async createSketchEmbedding(
    data: InsertSketchEmbedding
  ): Promise<SketchEmbedding> {
    const embedding: SketchEmbedding = {
      id: randomUUID(),
      sketchId: data.sketchId,
      perceptualHash: data.perceptualHash,
      histogram: data.histogram || {},
      edgeData: data.edgeData || {},
      version: "1.0",
      processedAt: new Date(),
    };
    this.sketchEmbeddings.set(embedding.id, embedding);
    return embedding;
  }

  async getSketchEmbedding(sketchId: string): Promise<SketchEmbedding | undefined> {
    return Array.from(this.sketchEmbeddings.values()).find(
      (e) => e.sketchId === sketchId
    );
  }

  async getAllSketchEmbeddings(): Promise<SketchEmbedding[]> {
    return Array.from(this.sketchEmbeddings.values());
  }

  async deleteSketchEmbedding(sketchId: string): Promise<void> {
    const entries = Array.from(this.sketchEmbeddings.entries());
    for (const [key, embedding] of entries) {
      if (embedding.sketchId === sketchId) {
        this.sketchEmbeddings.delete(key);
      }
    }
  }
}
