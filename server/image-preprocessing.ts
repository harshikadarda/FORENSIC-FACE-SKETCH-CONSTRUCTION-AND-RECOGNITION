import sharp from "sharp";
import imghash from "imghash";
import { tmpdir } from "os";
import { join } from "path";
import { writeFile, unlink } from "fs/promises";

export interface ImageFeatures {
  perceptualHash: string;
  histogram: number[];
  edgeData?: {
    edgeCount: number;
    edgePercentage: number;
  };
}

/**
 * Preprocess an image buffer and extract features for similarity matching
 * @param imageBuffer PNG buffer of the sketch
 * @returns Extracted image features
 */
export async function preprocessImage(imageBuffer: Buffer): Promise<ImageFeatures> {
  let tempFilePath: string | null = null;
  
  try {
    // Normalize image to standard size (512x512) for consistent comparison
    const normalizedSize = 512;
    const normalizedImage = await sharp(imageBuffer)
      .resize(normalizedSize, normalizedSize, { fit: 'fill' })
      .greyscale()
      .toBuffer();

    // Save to temp file for perceptual hashing (imghash requires file path)
    tempFilePath = join(tmpdir(), `sketch-${Date.now()}-${Math.random()}.png`);
    await writeFile(tempFilePath, normalizedImage);

    // Generate perceptual hash
    const perceptualHash = await imghash.hash(tempFilePath, 16); // 16-bit hash

    // Generate histogram from grayscale image using stats
    const stats = await sharp(normalizedImage).stats();
    
    // Extract mean values from each channel as a simple histogram representation
    const histogramData = stats.channels.map((channel: { mean: number }) => channel.mean);

    // Optional: Edge detection for structural comparison
    let edgeData;
    try {
      const edges = await sharp(normalizedImage)
        .convolve({
          width: 3,
          height: 3,
          kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1], // Laplacian edge detection
        })
        .toBuffer();

      const { channels } = await sharp(edges).stats();
      const meanValue = channels[0]?.mean || 0;
      
      edgeData = {
        edgeCount: Math.round(meanValue * 100),
        edgePercentage: meanValue / 255,
      };
    } catch (err) {
      console.warn("Edge detection failed:", err);
    }

    return {
      perceptualHash,
      histogram: histogramData,
      edgeData,
    };
  } catch (error) {
    console.error("Error preprocessing image:", error);
    throw new Error("Failed to preprocess image");
  } finally {
    // Clean up temp file
    if (tempFilePath) {
      try {
        await unlink(tempFilePath);
      } catch (err) {
        // Ignore cleanup errors
      }
    }
  }
}

/**
 * Calculate Hamming distance between two perceptual hashes
 * @param hash1 First perceptual hash
 * @param hash2 Second perceptual hash
 * @returns Hamming distance (0 = identical, higher = more different)
 */
export function calculateHashDistance(hash1: string, hash2: string): number {
  if (hash1.length !== hash2.length) {
    return Infinity;
  }

  let distance = 0;
  for (let i = 0; i < hash1.length; i++) {
    if (hash1[i] !== hash2[i]) {
      distance++;
    }
  }
  return distance;
}

/**
 * Calculate histogram similarity using chi-squared distance
 * @param hist1 First histogram
 * @param hist2 Second histogram
 * @returns Similarity score (0-1, where 1 is identical)
 */
export function calculateHistogramSimilarity(hist1: number[], hist2: number[]): number {
  if (hist1.length !== hist2.length) {
    return 0;
  }

  let chiSquared = 0;
  for (let i = 0; i < hist1.length; i++) {
    const sum = hist1[i] + hist2[i];
    if (sum > 0) {
      const diff = hist1[i] - hist2[i];
      chiSquared += (diff * diff) / sum;
    }
  }

  // Normalize to 0-1 similarity score (inverse of distance)
  // Using exponential decay: e^(-distance/scaling_factor)
  const similarity = Math.exp(-chiSquared / 100);
  return similarity;
}

/**
 * Calculate overall similarity score between two images
 * Combines perceptual hash distance and histogram similarity
 * @param features1 First image features
 * @param features2 Second image features
 * @returns Similarity score (0-100, where 100 is identical)
 */
export function calculateSimilarityScore(
  features1: ImageFeatures,
  features2: ImageFeatures
): number {
  // Perceptual hash similarity (weight: 60%)
  const hashDistance = calculateHashDistance(features1.perceptualHash, features2.perceptualHash);
  const maxHashDistance = features1.perceptualHash.length * 4; // Assume max 4 bits diff per char in hex
  const hashSimilarity = 1 - (hashDistance / maxHashDistance);

  // Histogram similarity (weight: 40%)
  const histogramSimilarity = calculateHistogramSimilarity(
    features1.histogram,
    features2.histogram
  );

  // Weighted combination
  const combinedSimilarity = (hashSimilarity * 0.6) + (histogramSimilarity * 0.4);

  // Convert to 0-100 scale
  return Math.round(combinedSimilarity * 100);
}
