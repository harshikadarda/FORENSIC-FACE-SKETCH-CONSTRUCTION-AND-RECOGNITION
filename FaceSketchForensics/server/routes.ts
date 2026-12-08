import type { Express} from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupReplitAuth } from "./replitAuth";
import { setupLocalStrategy, hashPassword } from "./auth";
import { getSharedSession } from "./session";
import { upload, memoryUpload, getFileUrl } from "./upload";
import express from "express";
import path from "path";
import passport from "passport";
import {
  insertDatasetImageSchema,
  insertSketchSchema,
  signupSchema,
  loginSchema,
  updateProfileSchema,
  type User,
} from "@shared/schema";
import { detectFacesInImage, detectFacesInBuffer } from "./faceDetection";

// Helper function to get user ID from either auth system
function getUserId(req: any): string | undefined {
  // Try Replit Auth first (has claims.sub)
  if (req.user?.claims?.sub) {
    return req.user.claims.sub;
  }
  // Fall back to traditional auth (has id directly)
  if (req.user?.id) {
    return req.user.id;
  }
  return undefined;
}

// Combined authentication middleware that accepts either auth method
const isAuthenticated: express.RequestHandler = (req, res, next) => {
  const userId = getUserId(req);
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up shared session middleware (only once!)
  app.set("trust proxy", 1);
  app.use(getSharedSession());
  app.use(passport.initialize());
  app.use(passport.session());

  // Set up serializers for both auth types
  passport.serializeUser((user: Express.User, cb) => {
    // Handle both types of users
    if ((user as any).claims) {
      // Replit Auth user - just store the whole session
      cb(null, user);
    } else {
      // Local auth user - store just the ID
      cb(null, (user as User).id);
    }
  });

  passport.deserializeUser(async (data: any, cb) => {
    if (typeof data === 'object' && data.claims) {
      // Replit Auth session - return as-is
      cb(null, data);
    } else {
      // Local auth - fetch user from database
      try {
        const user = await storage.getUser(data as string);
        cb(null, user);
      } catch (error) {
        cb(error);
      }
    }
  });

  // Set up both auth strategies
  setupLocalStrategy();
  await setupReplitAuth(app);

  // Serve uploaded files
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const validation = signupSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid data", 
          errors: validation.error.issues 
        });
      }

      const { email, password, firstName, lastName } = validation.data;

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await hashPassword(password);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        firstName,
        lastName,
      });

      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Failed to login after signup" });
        }
        
        // Set persistent session for new signups (30 days)
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
        
        const { password: _, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
      });
    } catch (error) {
      console.error("Error signing up:", error);
      res.status(500).json({ message: "Failed to sign up" });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    const validation = loginSchema.safeParse(req.body);
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid data", 
        errors: validation.error.issues 
      });
    }

    const rememberMe = req.body.rememberMe !== false; // Default to true

    passport.authenticate("local", (err: any, user: User | false, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Authentication error" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid credentials" });
      }
      
      req.login(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Login failed" });
        }
        
        // Set session duration based on rememberMe
        if (rememberMe) {
          // 30 days persistent login
          req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
        } else {
          // Session cookie - expires when browser closes
          req.session.cookie.maxAge = undefined;
        }
        
        const { password: _, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
      });
    })(req, res, next);
  });

  app.get("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.redirect("/");
    });
  });

  app.get("/api/auth/user", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      if (!userId) {
        return res.status(401).json({ message: "User ID not found in session" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const { password: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Profile update endpoint
  app.put("/api/profile", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req);
      
      if (!userId) {
        return res.status(401).json({ message: "User ID not found in session" });
      }

      const validation = updateProfileSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ 
          message: "Invalid data", 
          errors: validation.error.issues 
        });
      }

      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Trim and normalize the data
      const updateData: { firstName?: string; lastName?: string; username?: string; email?: string } = {};
      if (validation.data.firstName !== undefined) {
        updateData.firstName = validation.data.firstName.trim();
      }
      if (validation.data.lastName !== undefined) {
        updateData.lastName = validation.data.lastName.trim();
      }
      if (validation.data.username !== undefined) {
        updateData.username = validation.data.username.trim().toLowerCase();
      }
      if (validation.data.email !== undefined) {
        updateData.email = validation.data.email.trim().toLowerCase();
      }

      // Check if there are any actual changes
      const hasChanges = Object.keys(updateData).some(key => {
        const k = key as keyof typeof updateData;
        return updateData[k] !== (currentUser[k] || '');
      });

      if (!hasChanges) {
        const { password: _, ...userWithoutPassword } = currentUser;
        return res.json(userWithoutPassword);
      }

      // Check if user is using Replit Auth (OAuth) - email cannot be changed
      if (updateData.email && currentUser.authProvider !== 'local') {
        return res.status(400).json({ 
          message: "Email cannot be changed for accounts using social login" 
        });
      }

      // Check if new email is already taken by another user
      if (updateData.email && updateData.email !== currentUser.email) {
        const existingUser = await storage.getUserByEmail(updateData.email);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: "Email already in use" });
        }
      }

      // Check if new username is already taken
      if (updateData.username && updateData.username !== currentUser.username) {
        const existingUser = await storage.getUserByUsername(updateData.username);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ message: "Username already taken" });
        }
      }

      const updatedUser = await storage.updateUser(userId, updateData);
      const { password: _, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Import sample datasets from GitHub
  app.post("/api/dataset/import-samples", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const { default: importDatasets } = await import('./import-datasets');
      const result = await importDatasets(storage, userId);
      
      if (!result.success) {
        return res.status(500).json({ 
          message: `Import completed with errors. Imported: ${result.imported}, Failed: ${result.failed}`,
          details: result 
        });
      }
      
      if (result.imported === 0 && result.skipped > 0) {
        return res.json({ 
          message: "All samples were already imported",
          details: result 
        });
      }
      
      res.json({ 
        message: `Successfully imported ${result.imported} samples`,
        details: result 
      });
    } catch (error) {
      console.error("Error importing sample datasets:", error);
      res.status(500).json({ message: "Failed to import sample datasets" });
    }
  });

  // Dataset images routes
  app.post(
    "/api/dataset/upload",
    isAuthenticated,
    upload.single("image"),
    async (req, res) => {
      try {
        const userId = getUserId(req)!;
        const { name, category } = req.body;
        const file = req.file;

        if (!file) {
          return res.status(400).json({ message: "No file uploaded" });
        }

        // Face detection validation
        const filePath = path.join(process.cwd(), 'uploads', file.filename);
        const hasFace = await detectFacesInImage(filePath);
        
        if (!hasFace) {
          // Delete the uploaded file since it doesn't contain a face
          const fs = await import('fs');
          fs.unlinkSync(filePath);
          return res.status(400).json({ 
            message: "No human face detected in the image. Please upload an image containing a face." 
          });
        }

        const validation = insertDatasetImageSchema.safeParse({
          userId,
          name,
          category,
          imageUrl: getFileUrl(req, file.filename),
        });

        if (!validation.success) {
          return res.status(400).json({ 
            message: "Invalid data", 
            errors: validation.error.issues 
          });
        }

        const datasetImage = await storage.createDatasetImage(validation.data);
        res.json(datasetImage);
      } catch (error) {
        console.error("Error uploading dataset image:", error);
        res.status(500).json({ message: "Failed to upload image" });
      }
    }
  );

  app.get("/api/dataset", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const { category } = req.query;

      const images = category
        ? await storage.getDatasetImagesByCategory(userId, category as string)
        : await storage.getDatasetImagesByUser(userId);

      res.json(images);
    } catch (error) {
      console.error("Error fetching dataset images:", error);
      res.status(500).json({ message: "Failed to fetch images" });
    }
  });

  app.delete("/api/dataset/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const { id } = req.params;

      await storage.deleteDatasetImage(id, userId);
      res.json({ message: "Image deleted successfully" });
    } catch (error) {
      console.error("Error deleting dataset image:", error);
      res.status(500).json({ message: "Failed to delete image" });
    }
  });

  // Sketch routes
  app.post("/api/sketches", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const validation = insertSketchSchema.safeParse({ ...req.body, userId });

      if (!validation.success) {
        return res.status(400).json({ message: "Invalid sketch data" });
      }

      const sketch = await storage.createSketch(validation.data);
      res.json(sketch);
    } catch (error) {
      console.error("Error creating sketch:", error);
      res.status(500).json({ message: "Failed to create sketch" });
    }
  });

  app.get("/api/sketches", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const sketches = await storage.getSketchesByUser(userId);
      res.json(sketches);
    } catch (error) {
      console.error("Error fetching sketches:", error);
      res.status(500).json({ message: "Failed to fetch sketches" });
    }
  });

  app.get("/api/sketches/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const sketch = await storage.getSketch(id);

      if (!sketch) {
        return res.status(404).json({ message: "Sketch not found" });
      }

      res.json(sketch);
    } catch (error) {
      console.error("Error fetching sketch:", error);
      res.status(500).json({ message: "Failed to fetch sketch" });
    }
  });

  app.put("/api/sketches/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const { id } = req.params;

      const sketch = await storage.updateSketch(id, userId, req.body);
      res.json(sketch);
    } catch (error) {
      console.error("Error updating sketch:", error);
      res.status(500).json({ message: "Failed to update sketch" });
    }
  });

  app.delete("/api/sketches/:id", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const { id } = req.params;

      await storage.deleteSketch(id, userId);
      res.json({ message: "Sketch deleted successfully" });
    } catch (error) {
      console.error("Error deleting sketch:", error);
      res.status(500).json({ message: "Failed to delete sketch" });
    }
  });

  app.get("/api/sketches/download/all", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!;
      const sketches = await storage.getSketchesByUser(userId);

      if (sketches.length === 0) {
        return res.status(404).json({ message: "No sketches found to download" });
      }

      const JSZip = (await import('jszip')).default;
      const { renderSketch } = await import('./sketch-renderer');

      const zip = new JSZip();
      
      for (const sketch of sketches) {
        try {
          const imageBuffer = await renderSketch(sketch.features as any);
          const safeName = sketch.name.replace(/[^a-zA-Z0-9-_]/g, '_');
          zip.file(`${safeName}_${sketch.id.substring(0, 8)}.png`, imageBuffer);
        } catch (err) {
          console.warn(`Failed to render sketch ${sketch.id}:`, err);
        }
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      
      res.set({
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="sketches_${Date.now()}.zip"`,
      });
      res.send(zipBuffer);
    } catch (error) {
      console.error("Error downloading sketches:", error);
      res.status(500).json({ message: "Failed to download sketches" });
    }
  });

  // Recognition routes
  app.post("/api/recognition/process", isAuthenticated, async (req: any, res) => {
    try {
      const { sketchId, features } = req.body;
      
      if (!sketchId && !features) {
        return res.status(400).json({ message: "Either sketchId or features required" });
      }

      const { renderSketch } = await import('./sketch-renderer');
      const { preprocessImage } = await import('./image-preprocessing');

      let sketchFeatures;
      if (sketchId) {
        const sketch = await storage.getSketch(sketchId);
        if (!sketch) {
          return res.status(404).json({ message: "Sketch not found" });
        }
        sketchFeatures = sketch.features as any;
      } else {
        sketchFeatures = features;
      }

      // Render sketch to image
      const imageBuffer = await renderSketch(sketchFeatures);
      
      // Preprocess and extract features
      const imageFeatures = await preprocessImage(imageBuffer);

      // Store embedding if it's a saved sketch
      if (sketchId) {
        await storage.createSketchEmbedding({
          sketchId,
          perceptualHash: imageFeatures.perceptualHash,
          histogram: imageFeatures.histogram,
          edgeData: imageFeatures.edgeData,
        });
        await storage.updateSketchProcessedTime(sketchId);
      }

      res.json({ 
        success: true, 
        features: imageFeatures,
        sketchId 
      });
    } catch (error) {
      console.error("Error processing sketch:", error);
      res.status(500).json({ message: "Failed to process sketch" });
    }
  });

  app.post("/api/recognition/search", isAuthenticated, async (req, res) => {
    try {
      const userId = getUserId(req)!; // Non-null assertion safe after isAuthenticated middleware
      const { sketchId, features } = req.body;

      if (!sketchId && !features) {
        return res.status(400).json({ message: "Either sketchId or features required" });
      }

      const { calculateSimilarityScore } = await import('./image-preprocessing');
      const { renderSketch } = await import('./sketch-renderer');
      const { preprocessImage } = await import('./image-preprocessing');

      // Get or generate source features
      let sourceFeatures;
      if (sketchId) {
        const embedding = await storage.getSketchEmbedding(sketchId);
        if (embedding) {
          sourceFeatures = {
            perceptualHash: embedding.perceptualHash,
            histogram: embedding.histogram as number[],
            edgeData: embedding.edgeData as any,
          };
        }
      }

      if (!sourceFeatures && features) {
        sourceFeatures = features;
      }

      if (!sourceFeatures) {
        return res.status(400).json({ message: "No features available for comparison" });
      }

      // Auto-process unprocessed sketches for the user
      const userSketches = await storage.getSketchesByUser(userId);
      for (const sketch of userSketches) {
        // Skip if already processed or if it's the query sketch
        if (sketch.id === sketchId) continue;
        
        const existingEmbedding = await storage.getSketchEmbedding(sketch.id);
        if (!existingEmbedding) {
          try {
            // Process this sketch
            const imageBuffer = await renderSketch(sketch.features as any);
            const imageFeatures = await preprocessImage(imageBuffer);
            await storage.createSketchEmbedding({
              sketchId: sketch.id,
              perceptualHash: imageFeatures.perceptualHash,
              histogram: imageFeatures.histogram,
              edgeData: imageFeatures.edgeData,
            });
            await storage.updateSketchProcessedTime(sketch.id);
          } catch (err) {
            console.warn(`Failed to auto-process sketch ${sketch.id}:`, err);
          }
        }
      }

      // Get all embeddings (now includes auto-processed sketches)
      const allEmbeddings = await storage.getAllSketchEmbeddings();
      
      // Calculate similarity scores
      const results = [];
      for (const embedding of allEmbeddings) {
        // Skip self-comparison
        if (sketchId && embedding.sketchId === sketchId) continue;

        const targetFeatures = {
          perceptualHash: embedding.perceptualHash,
          histogram: embedding.histogram as number[],
          edgeData: embedding.edgeData as any,
        };

        const similarityScore = calculateSimilarityScore(sourceFeatures, targetFeatures);
        
        // Get sketch details
        const sketch = await storage.getSketch(embedding.sketchId);
        if (sketch && sketch.userId === userId) {
          results.push({
            sketch,
            similarityScore,
            embedding,
          });
        }
      }

      // Sort by similarity score (highest first)
      results.sort((a, b) => b.similarityScore - a.similarityScore);

      // Return top 10 matches
      res.json({ 
        results: results.slice(0, 10),
        total: results.length 
      });
    } catch (error) {
      console.error("Error searching sketches:", error);
      res.status(500).json({ message: "Failed to search sketches" });
    }
  });

  // Photo upload comparison - compare uploaded photo against all saved sketches
  app.post("/api/recognition/compare-photo", isAuthenticated, memoryUpload.single('photo'), async (req: any, res) => {
    try {
      const userId = getUserId(req)!;
      
      if (!req.file) {
        return res.status(400).json({ message: "No photo uploaded" });
      }

      // Face detection validation
      const photoBuffer = req.file.buffer;
      const hasFace = await detectFacesInBuffer(photoBuffer);
      
      if (!hasFace) {
        return res.status(400).json({ 
          message: "No human face detected in the photo. Please upload a photo containing a face." 
        });
      }

      const { preprocessImage, calculateSimilarityScore } = await import('./image-preprocessing');
      const { renderSketch } = await import('./sketch-renderer');

      // Process the uploaded photo
      const photoFeatures = await preprocessImage(photoBuffer);

      // Get all user's sketches
      const userSketches = await storage.getSketchesByUser(userId);
      
      if (userSketches.length === 0) {
        return res.json({ 
          results: [], 
          total: 0,
          message: "No sketches found to compare against" 
        });
      }

      // Process each sketch and compare
      const results = [];
      for (const sketch of userSketches) {
        try {
          // Check for existing embedding first
          let sketchFeatures;
          const existingEmbedding = await storage.getSketchEmbedding(sketch.id);
          
          if (existingEmbedding) {
            sketchFeatures = {
              perceptualHash: existingEmbedding.perceptualHash,
              histogram: existingEmbedding.histogram as number[],
              edgeData: existingEmbedding.edgeData as any,
            };
          } else {
            // Process sketch if no embedding exists
            const imageBuffer = await renderSketch(sketch.features as any);
            sketchFeatures = await preprocessImage(imageBuffer);
            
            // Store for future use
            await storage.createSketchEmbedding({
              sketchId: sketch.id,
              perceptualHash: sketchFeatures.perceptualHash,
              histogram: sketchFeatures.histogram,
              edgeData: sketchFeatures.edgeData,
            });
            await storage.updateSketchProcessedTime(sketch.id);
          }

          // Calculate similarity
          const similarityScore = calculateSimilarityScore(photoFeatures, sketchFeatures);
          
          results.push({
            sketch,
            similarityScore,
          });
        } catch (err) {
          console.warn(`Failed to process sketch ${sketch.id}:`, err);
        }
      }

      // Sort by similarity (highest first)
      results.sort((a, b) => b.similarityScore - a.similarityScore);

      res.json({ 
        results: results.slice(0, 10),
        total: results.length,
        photoProcessed: true
      });
    } catch (error) {
      console.error("Error comparing photo:", error);
      res.status(500).json({ message: "Failed to compare photo with sketches" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
