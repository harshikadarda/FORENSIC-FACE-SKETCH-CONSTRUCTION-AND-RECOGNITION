import * as faceapi from '@vladmandic/face-api';
import * as tf from '@tensorflow/tfjs-node';
import path from 'path';
import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const canvas = require('canvas');

let modelsLoaded = false;

export async function loadFaceDetectionModels(): Promise<void> {
  if (modelsLoaded) return;

  try {
    const modelsPath = path.join(process.cwd(), 'server', 'models');
    
    faceapi.env.monkeyPatch({ 
      Canvas: canvas.Canvas, 
      Image: canvas.Image, 
      ImageData: canvas.ImageData 
    });
    
    await faceapi.nets.ssdMobilenetv1.loadFromDisk(modelsPath);
    
    modelsLoaded = true;
    console.log('Face detection models loaded successfully');
  } catch (error) {
    console.error('Error loading face detection models:', error);
    throw error;
  }
}

export async function detectFacesInImage(imagePath: string): Promise<boolean> {
  try {
    await loadFaceDetectionModels();
    
    const absolutePath = path.isAbsolute(imagePath) 
      ? imagePath 
      : path.join(process.cwd(), imagePath.replace(/^\//, ''));
    
    if (!fs.existsSync(absolutePath)) {
      console.error('Image file not found:', absolutePath);
      return false;
    }
    
    const img = await canvas.loadImage(absolutePath);
    const canvasElement = canvas.createCanvas(img.width, img.height);
    const ctx = canvasElement.getContext('2d');
    ctx.drawImage(img, 0, 0);
    
    const detections = await faceapi.detectAllFaces(
      canvasElement as any,
      new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 })
    );
    
    console.log(`Detected ${detections.length} face(s) in image`);
    return detections.length > 0;
  } catch (error) {
    console.error('Error detecting faces:', error);
    return false;
  }
}

export async function detectFacesInBuffer(buffer: Buffer): Promise<boolean> {
  try {
    await loadFaceDetectionModels();
    
    const img = await canvas.loadImage(buffer);
    const canvasElement = canvas.createCanvas(img.width, img.height);
    const ctx = canvasElement.getContext('2d');
    ctx.drawImage(img, 0, 0);
    
    const detections = await faceapi.detectAllFaces(
      canvasElement as any,
      new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 })
    );
    
    console.log(`Detected ${detections.length} face(s) in buffer image`);
    return detections.length > 0;
  } catch (error) {
    console.error('Error detecting faces in buffer:', error);
    return false;
  }
}
