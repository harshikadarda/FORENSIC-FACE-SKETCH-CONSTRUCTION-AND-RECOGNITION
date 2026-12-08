import sharp from "sharp";
import path from "path";
import fs from "fs/promises";

interface PlacedFeature {
  id: string;
  featureId: string;
  name: string;
  imageUrl: string;
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

/**
 * Renders a sketch from placed features JSON to a PNG image buffer
 * @param features Array of placed features with positions, scales, and rotations
 * @param canvasSize Size of the canvas (default 800x800)
 * @returns PNG buffer of the rendered sketch
 */
export async function renderSketch(
  features: PlacedFeature[],
  canvasSize: number = 800
): Promise<Buffer> {
  try {
    // Create a blank canvas
    const canvas = sharp({
      create: {
        width: canvasSize,
        height: canvasSize,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    });

    // If no features, return blank canvas
    if (features.length === 0) {
      return await canvas.png().toBuffer();
    }

    // Process each feature and prepare composites
    const composites = [];
    
    for (const feature of features) {
      try {
        // Convert URL to local file path
        // URLs are like "/uploads/filename.png"
        // Remove leading slash to prevent path.join from treating it as absolute
        const relativePath = feature.imageUrl.startsWith('/') ? feature.imageUrl.substring(1) : feature.imageUrl;
        const imagePath = path.join(process.cwd(), relativePath);
        
        // Check if file exists
        try {
          await fs.access(imagePath);
        } catch (err) {
          console.warn(`Image not found: ${imagePath}, skipping feature ${feature.id}`);
          continue;
        }

        // Load and process the feature image
        let featureImage = sharp(imagePath);
        
        // Get original dimensions
        const metadata = await featureImage.metadata();
        if (!metadata.width || !metadata.height) {
          console.warn(`Invalid image metadata for ${imagePath}, skipping`);
          continue;
        }

        // Apply scale transformation (max 200px as in frontend)
        const maxDimension = 200;
        const scaleFactor = feature.scale || 1;
        const targetWidth = Math.min(metadata.width * scaleFactor, maxDimension * scaleFactor);
        const targetHeight = Math.min(metadata.height * scaleFactor, maxDimension * scaleFactor);

        // Resize the image
        featureImage = featureImage.resize(
          Math.round(targetWidth),
          Math.round(targetHeight),
          { fit: 'contain' }
        );

        // Apply rotation
        if (feature.rotation) {
          featureImage = featureImage.rotate(feature.rotation, { background: { r: 255, g: 255, b: 255, alpha: 0 } });
        }

        // Get processed image buffer and metadata
        const processedBuffer = await featureImage.toBuffer();
        const processedMetadata = await sharp(processedBuffer).metadata();

        if (!processedMetadata.width || !processedMetadata.height) {
          console.warn(`Invalid processed metadata, skipping feature ${feature.id}`);
          continue;
        }

        // Calculate position (centered at x,y like in frontend)
        const left = Math.round(feature.x - processedMetadata.width / 2);
        const top = Math.round(feature.y - processedMetadata.height / 2);

        composites.push({
          input: processedBuffer,
          left: Math.max(0, Math.min(canvasSize - processedMetadata.width, left)),
          top: Math.max(0, Math.min(canvasSize - processedMetadata.height, top)),
        });
      } catch (err) {
        console.error(`Error processing feature ${feature.id}:`, err);
        continue;
      }
    }

    // Composite all features onto the canvas
    if (composites.length > 0) {
      canvas.composite(composites);
    }

    // Return the final PNG buffer
    return await canvas.png().toBuffer();
  } catch (error) {
    console.error("Error rendering sketch:", error);
    throw new Error("Failed to render sketch");
  }
}
