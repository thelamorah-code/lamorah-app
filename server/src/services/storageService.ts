import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { v2 as cloudinary } from 'cloudinary';

const UPLOADS_DIR = path.join(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ─────────────────────────────────────────────────────────────────
//  Cloudinary config — enabled when all 3 secrets are present
// ─────────────────────────────────────────────────────────────────
const CLOUDINARY_ENABLED =
  !!(process.env.CLOUDINARY_CLOUD_NAME &&
     process.env.CLOUDINARY_API_KEY &&
     process.env.CLOUDINARY_API_SECRET);

if (CLOUDINARY_ENABLED) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
    api_key:    process.env.CLOUDINARY_API_KEY!,
    api_secret: process.env.CLOUDINARY_API_SECRET!,
    secure:     true,
  });
  console.log('[storage] Cloudinary enabled ✓');
} else {
  console.log('[storage] Cloudinary NOT configured — using local storage only');
}

// ─────────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────────

function isCloudinaryUrl(url: string): boolean {
  return url.startsWith('https://res.cloudinary.com');
}

function localPathFromPublicUrl(publicUrl: string): string {
  const filename = path.basename(publicUrl);
  return path.join(UPLOADS_DIR, filename);
}

// ─────────────────────────────────────────────────────────────────
//  storageService
// ─────────────────────────────────────────────────────────────────

export const storageService = {
  isCloudinaryEnabled(): boolean {
    return CLOUDINARY_ENABLED;
  },

  getUploadDir(): string {
    return UPLOADS_DIR;
  },

  getPublicUrl(filename: string): string {
    return `/uploads/${filename}`;
  },

  getAbsolutePath(publicUrl: string): string {
    if (isCloudinaryUrl(publicUrl)) return publicUrl;
    return localPathFromPublicUrl(publicUrl);
  },

  // ── Upload a local file to Cloudinary (original images) ──────────
  async uploadToCloud(
    localFilePath: string,
    folder: 'originals' | 'ai_enhanced' = 'originals',
  ): Promise<string> {
    if (!CLOUDINARY_ENABLED) {
      const filename = path.basename(localFilePath);
      return `/uploads/${filename}`;
    }

    const result = await cloudinary.uploader.upload(localFilePath, {
      folder:    `thelamorah/${folder}`,
      resource_type: 'image',
      // Never delete originals
      invalidate: false,
    });

    return result.secure_url;
  },

  // ── Upload a raw Buffer to Cloudinary (for AI-generated images) ──
  async uploadBufferToCloud(
    buffer: Buffer,
    originalFilename: string,
    folder: 'originals' | 'ai_enhanced' = 'ai_enhanced',
  ): Promise<string> {
    if (!CLOUDINARY_ENABLED) {
      const ext  = path.extname(originalFilename) || '.jpg';
      const name = `ai_${uuidv4()}${ext}`;
      const dest = path.join(UPLOADS_DIR, name);
      fs.writeFileSync(dest, buffer);
      return `/uploads/${name}`;
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder:        `thelamorah/${folder}`,
          resource_type: 'image',
          public_id:     `ai_${uuidv4()}`,
        },
        (err, result) => {
          if (err || !result) return reject(err ?? new Error('Cloudinary upload failed'));
          resolve(result.secure_url);
        },
      );
      uploadStream.end(buffer);
    });
  },

  // ── Copy a local file (mock AI fallback) ─────────────────────────
  async copyFile(sourcePath: string, destFilename: string): Promise<string> {
    if (isCloudinaryUrl(sourcePath)) {
      return sourcePath;
    }
    const destPath = path.join(UPLOADS_DIR, destFilename);
    fs.copyFileSync(sourcePath, destPath);
    return `/uploads/${destFilename}`;
  },

  // ── Download a Cloudinary (or any https) URL to a local buffer ───
  async downloadToBuffer(url: string): Promise<Buffer> {
    if (!isCloudinaryUrl(url) && !url.startsWith('http')) {
      const absPath = localPathFromPublicUrl(url);
      return fs.readFileSync(absPath);
    }
    const fetch = (await import('node-fetch')).default;
    const res = await (fetch as any)(url);
    if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  },

  // ── Read a local upload as a buffer (for passing to AI APIs) ─────
  async readLocalFile(publicUrl: string): Promise<Buffer> {
    if (isCloudinaryUrl(publicUrl)) {
      return this.downloadToBuffer(publicUrl);
    }
    const absPath = localPathFromPublicUrl(publicUrl);
    return fs.readFileSync(absPath);
  },

  async deleteFile(filePath: string): Promise<void> {
    try {
      if (isCloudinaryUrl(filePath)) {
        return;
      }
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
};
