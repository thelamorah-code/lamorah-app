import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const UPLOADS_DIR = path.join(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const storageService = {
  getUploadDir(): string {
    return UPLOADS_DIR;
  },

  getPublicUrl(filename: string): string {
    return `/uploads/${filename}`;
  },

  async copyFile(sourcePath: string, destFilename: string): Promise<string> {
    const destPath = path.join(UPLOADS_DIR, destFilename);
    fs.copyFileSync(sourcePath, destPath);
    return `/uploads/${destFilename}`;
  },

  async deleteFile(filePath: string): Promise<void> {
    try {
      const fullPath = filePath.startsWith('/uploads/')
        ? path.join(UPLOADS_DIR, path.basename(filePath))
        : filePath;
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    } catch (err) {
      console.error('storageService.deleteFile error:', err);
    }
  },

  getAbsolutePath(publicUrl: string): string {
    const filename = path.basename(publicUrl);
    return path.join(UPLOADS_DIR, filename);
  },
};
