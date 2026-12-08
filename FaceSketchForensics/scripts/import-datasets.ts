import https from 'https';
import fs from 'fs';
import path from 'path';
import { db } from '../server/db';
import { datasetImages } from '../shared/schema';

// Category mapping from GitHub to our app
const CATEGORY_MAP: Record<string, string> = {
  'eyes': 'eyes',
  'nose': 'nose',
  'lips': 'mouth',
  'head': 'face',
  'hair': 'hair',
  'eyebrows': 'eyes', // Combined with eyes
  'mustach': 'hair',  // Combined with hair
  'more': 'face',     // Additional face features
};

const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/imakashsahu/Third-Eye-Final-Year-Project/main/Face%20Sketch%20Elements';

interface DatasetItem {
  category: string;
  filename: string;
  url: string;
}

// Dataset files to import (add more as needed)
const DATASET_FILES: DatasetItem[] = [
  // Eyes
  ...Array.from({ length: 12 }, (_, i) => ({
    category: 'eyes',
    filename: `${String(i + 1).padStart(2, '0')}.png`,
    url: `${GITHUB_RAW_BASE}/eyes/${String(i + 1).padStart(2, '0')}.png`
  })),
  ...Array.from({ length: 12 }, (_, i) => ({
    category: 'eyes',
    filename: `Group ${29 + i}.png`,
    url: `${GITHUB_RAW_BASE}/eyes/Group%20${29 + i}.png`
  })),
  
  // Nose - assuming similar structure
  ...Array.from({ length: 12 }, (_, i) => ({
    category: 'nose',
    filename: `nose-${String(i + 1).padStart(2, '0')}.png`,
    url: `${GITHUB_RAW_BASE}/nose/${String(i + 1).padStart(2, '0')}.png`
  })),
  
  // Lips/Mouth
  ...Array.from({ length: 12 }, (_, i) => ({
    category: 'lips',
    filename: `lips-${String(i + 1).padStart(2, '0')}.png`,
    url: `${GITHUB_RAW_BASE}/lips/${String(i + 1).padStart(2, '0')}.png`
  })),
  
  // Head/Face
  ...Array.from({ length: 8 }, (_, i) => ({
    category: 'head',
    filename: `head-${String(i + 1).padStart(2, '0')}.png`,
    url: `${GITHUB_RAW_BASE}/head/${String(i + 1).padStart(2, '0')}.png`
  })),
  
  // Hair
  ...Array.from({ length: 10 }, (_, i) => ({
    category: 'hair',
    filename: `hair-${String(i + 1).padStart(2, '0')}.png`,
    url: `${GITHUB_RAW_BASE}/hair/${String(i + 1).padStart(2, '0')}.png`
  })),
];

async function downloadFile(url: string, filepath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      } else if (response.statusCode === 302 || response.statusCode === 301) {
        // Follow redirect
        if (response.headers.location) {
          https.get(response.headers.location, (redirectResponse) => {
            redirectResponse.pipe(file);
            file.on('finish', () => {
              file.close();
              resolve();
            });
          }).on('error', reject);
        }
      } else {
        reject(new Error(`Failed to download: ${response.statusCode}`));
      }
    }).on('error', (err) => {
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
}

async function importDatasets(userId: string) {
  const uploadsDir = path.join(process.cwd(), 'uploads');
  
  // Ensure uploads directory exists
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  console.log(`Importing ${DATASET_FILES.length} facial features...`);

  let successCount = 0;
  let errorCount = 0;

  for (const item of DATASET_FILES) {
    try {
      const filename = `dataset-${Date.now()}-${item.filename}`;
      const filepath = path.join(uploadsDir, filename);
      
      console.log(`Downloading ${item.category}/${item.filename}...`);
      await downloadFile(item.url, filepath);
      
      // Map category
      const appCategory = CATEGORY_MAP[item.category] || item.category;
      
      // Insert into database
      await db.insert(datasetImages).values({
        userId,
        name: item.filename.replace(/\.(png|jpg|jpeg)$/i, ''),
        category: appCategory,
        imageUrl: `/uploads/${filename}`,
      });
      
      successCount++;
      console.log(`✓ Imported ${item.filename} as ${appCategory}`);
    } catch (error) {
      errorCount++;
      console.error(`✗ Failed to import ${item.filename}:`, error instanceof Error ? error.message : 'Unknown error');
    }
  }

  console.log(`\nImport complete!`);
  console.log(`✓ Success: ${successCount}`);
  console.log(`✗ Errors: ${errorCount}`);
}

// Get user ID from command line args
const userId = process.argv[2];

if (!userId) {
  console.error('Usage: tsx scripts/import-datasets.ts <USER_ID>');
  console.error('Example: tsx scripts/import-datasets.ts your-user-id-here');
  process.exit(1);
}

importDatasets(userId)
  .then(() => {
    console.log('Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Import failed:', error);
    process.exit(1);
  });
