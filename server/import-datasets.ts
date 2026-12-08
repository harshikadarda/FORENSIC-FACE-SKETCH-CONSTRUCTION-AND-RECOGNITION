import https from 'https';
import fs from 'fs';
import path from 'path';
import type { IStorage } from './storage';

const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/imakashsahu/Third-Eye-Final-Year-Project/main/Face%20Sketch%20Elements';

interface DatasetConfig {
  githubFolder: string;
  appCategory: string;
  files: string[];
}

const DATASETS: DatasetConfig[] = [
  {
    githubFolder: 'eyes',
    appCategory: 'eyes',
    files: ['01.png', '02.png', '03.png', '04.png', '05.png', '06.png', '07.png', '08.png', '09.png', '10.png', '11.png', '12.png', 'Group 29.png', 'Group 30.png', 'Group 31.png', 'Group 32.png', 'Group 33.png', 'Group 34.png', 'Group 35.png']
  },
  {
    githubFolder: 'nose',
    appCategory: 'nose',
    files: ['01.png', '02.png', '03.png', '04.png', '05.png', '06.png', '07.png', '08.png', '09.png', '10.png']
  },
  {
    githubFolder: 'lips',
    appCategory: 'mouth',
    files: ['01.png', '02.png', '03.png', '04.png', '05.png', '06.png', '07.png', '08.png']
  },
  {
    githubFolder: 'head',
    appCategory: 'face',
    files: ['01.png', '02.png', '03.png', '04.png', '05.png', '06.png', '07.png', '08.png']
  },
  {
    githubFolder: 'hair',
    appCategory: 'hair',
    files: ['01.png', '02.png', '03.png', '04.png', '05.png', '06.png', '07.png', '08.png', '09.png', '10.png']
  },
  {
    githubFolder: 'mustach',
    appCategory: 'mustache',
    files: ['01.png', '02.png', '03.png', '04.png', '05.png', '06.png', '07.png', '08.png', '09.png', '10.png', '11.png', '12.png', 'Group 77.png', 'Group 78.png', 'Group 79.png', 'Group 80.png', 'Group 81.png', 'Group 82.png', 'Group 83.png', 'Group 84.png', 'Group 85.png', 'Group 86.png', 'Group 87.png', 'Group 88.png']
  }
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
        file.on('error', (err) => {
          file.close();
          fs.unlink(filepath, () => {});
          reject(err);
        });
      } else if (response.statusCode === 302 || response.statusCode === 301) {
        if (response.headers.location) {
          file.close();
          https.get(response.headers.location, (redirectResponse) => {
            const redirectFile = fs.createWriteStream(filepath);
            redirectResponse.pipe(redirectFile);
            redirectFile.on('finish', () => {
              redirectFile.close();
              resolve();
            });
            redirectFile.on('error', (err) => {
              redirectFile.close();
              fs.unlink(filepath, () => {});
              reject(err);
            });
          }).on('error', (err) => {
            fs.unlink(filepath, () => {});
            reject(err);
          });
        } else {
          file.close();
          fs.unlink(filepath, () => {});
          reject(new Error('Redirect without location'));
        }
      } else {
        file.close();
        fs.unlink(filepath, () => {});
        reject(new Error(`HTTP ${response.statusCode}`));
      }
    }).on('error', (err) => {
      file.close();
      fs.unlink(filepath, () => {});
      reject(err);
    });
  });
}

interface ImportResult {
  success: boolean;
  imported: number;
  skipped: number;
  failed: number;
  errors: string[];
}

export default async function importDatasets(storage: IStorage, userId: string): Promise<ImportResult> {
  const uploadsDir = path.join(process.cwd(), 'uploads');
  
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const result: ImportResult = {
    success: true,
    imported: 0,
    skipped: 0,
    failed: 0,
    errors: []
  };

  console.log(`Importing facial features for user ${userId}...`);

  for (const dataset of DATASETS) {
    for (const filename of dataset.files) {
      const name = `${dataset.appCategory}-${filename.replace(/\.(png|jpg|jpeg)$/i, '')}`;
      let filepath: string | null = null;
      
      try {
        // Check if this feature already exists for this user (idempotency)
        const existing = await storage.findDatasetImage(userId, name, dataset.appCategory);

        if (existing) {
          console.log(`⊘ Skipped ${filename} (already exists)`);
          result.skipped++;
          continue;
        }

        const url = `${GITHUB_RAW_BASE}/${dataset.githubFolder}/${encodeURIComponent(filename)}`;
        const localFilename = `dataset-${Date.now()}-${Math.random().toString(36).substr(2, 9)}.png`;
        filepath = path.join(uploadsDir, localFilename);
        
        console.log(`Downloading ${dataset.githubFolder}/${filename}...`);
        await downloadFile(url, filepath);
        
        await storage.createDatasetImage({
          userId,
          name,
          category: dataset.appCategory,
          imageUrl: `/uploads/${localFilename}`,
        });
        
        filepath = null; // Clear reference after successful insert
        result.imported++;
        console.log(`✓ Imported ${filename} as ${dataset.appCategory}`);
      } catch (error) {
        // Clean up file if it was downloaded but database insert failed
        if (filepath && fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
        
        result.failed++;
        const errorMsg = `${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        result.errors.push(errorMsg);
        console.error(`✗ Failed ${errorMsg}`);
      }
    }
  }

  // Mark overall success as false if we have any failures
  if (result.failed > 0) {
    result.success = false;
  }

  console.log(`Import complete! Imported: ${result.imported}, Skipped: ${result.skipped}, Failed: ${result.failed}`);
  
  return result;
}
