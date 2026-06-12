import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import Art from '@/lib/models/Art';
import { connectToDatabase } from '@/lib/db';
import { uploadToS3, deleteFromS3, isS3Configured } from './s3-client';

const LOCAL_UPLOADS_ROOT =
  process.env.LOCAL_UPLOADS_DIR || path.join(process.cwd(), '.local-uploads');
const UPLOADS_DIR = path.join(LOCAL_UPLOADS_ROOT, 'uploads');
const ORIGINAL_DIR = path.join(UPLOADS_DIR, 'original');
const MEDIUM_DIR = path.join(UPLOADS_DIR, 'medium');
const THUMB_DIR = path.join(UPLOADS_DIR, 'thumb');

// Determine if S3 is enabled and valid credentials are set
const isS3Enabled = process.env.STORAGE_PROVIDER === 's3' && isS3Configured();

if (process.env.STORAGE_PROVIDER === 's3' && !isS3Enabled) {
  console.warn(
    '⚠️ STORAGE_PROVIDER is set to "s3", but AWS credentials are not configured or are placeholder values. Falling back to local storage.'
  );
}

// Initialize directories if they do not exist (only used for local storage)
export function initUploadDirectories() {
  if (isS3Enabled) return;
  [UPLOADS_DIR, ORIGINAL_DIR, MEDIUM_DIR, THUMB_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}


// Generate clean title from filename
export function generateTitle(filename: string): string {
  // Remove extension
  const ext = path.extname(filename);
  let baseName = filename.slice(0, filename.length - ext.length);

  // Replace hyphens, underscores, dots, or multiple spaces with a single space
  baseName = baseName.replace(/[-_.\s]+/g, ' ').trim();

  // Title Case conversion
  return baseName
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Generate unique slug
export async function generateUniqueSlug(title: string): Promise<string> {
  const baseSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // replace non-alphanumeric characters with hyphens
    .replace(/(^-|-$)/g, '');    // trim hyphens from ends

  await connectToDatabase();
  let slug = baseSlug || 'unnamed-artwork';
  let counter = 1;

  while (await Art.findOne({ slug }).lean()) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
}

// Validate file type through extension and magic numbers (integrity check)
export function validateImageBuffer(buffer: Buffer, filename: string): { isValid: boolean; ext: string; error?: string } {
  // 1. File extension validation
  const ext = path.extname(filename).toLowerCase();
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  
  if (!allowedExtensions.includes(ext)) {
    return { isValid: false, ext, error: `Extension '${ext}' is not supported. Only JPG, JPEG, PNG, and WEBP are allowed.` };
  }

  // 2. Validate Image Integrity / File Header Magic Bytes
  if (buffer.length < 4) {
    return { isValid: false, ext, error: 'File is too small to be a valid image.' };
  }

  const header = buffer.toString('hex', 0, 4).toUpperCase();
  
  // PNG: 89504E47
  const isPng = header === '89504E47';
  
  // JPEG: FFD8FF
  const isJpeg = header.startsWith('FFD8FF');
  
  // WEBP: RIFF (52494646) and WEBP (57454250) at offset 8
  const isWebp = header === '52494646' && buffer.toString('utf8', 8, 12) === 'WEBP';

  if (!isPng && !isJpeg && !isWebp) {
    return { isValid: false, ext, error: 'File content does not match allowed image signatures. Access Denied.' };
  }

  return { isValid: true, ext: isPng ? '.png' : isJpeg ? '.jpg' : '.webp' };
}

export interface ProcessedImage {
  originalUrl: string;
  imageUrl: string;
  thumbnailUrl: string;
  fileSize: number;
}

// Process image buffers using sharp and write multi-resolutions to disk or S3
export async function processAndSaveImage(
  buffer: Buffer,
  filename: string
): Promise<ProcessedImage> {
  // Validate
  const validation = validateImageBuffer(buffer, filename);
  if (!validation.isValid) {
    throw new Error(validation.error || 'Invalid file format');
  }

  // Generate unique filename base to prevent overwrite
  const time = Date.now();
  const rand = Math.floor(Math.random() * 10000);
  const baseName = path.parse(filename).name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  const uniqueId = `${baseName}_${time}_${rand}`;

  // Content type mapping
  const mimeMap: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
  };
  const originalContentType = mimeMap[validation.ext] || 'application/octet-stream';

  if (isS3Enabled) {
    // ----------------------------------------------------
    // S3 STORAGE PIPELINE (In-Memory Processing & Upload)
    // ----------------------------------------------------
    
    // 1. Process medium and thumb buffers in-memory using Sharp
    const mediumBuffer = await sharp(buffer)
      .resize(1200, null, { withoutEnlargement: true })
      .toFormat('webp', { quality: 80 })
      .toBuffer();

    const thumbBuffer = await sharp(buffer)
      .resize(400, null, { withoutEnlargement: true })
      .toFormat('webp', { quality: 80 })
      .toBuffer();

    // 2. Perform parallel cloud uploads
    const originalFileName = `original/${uniqueId}${validation.ext}`;
    const mediumFileName = `medium/${uniqueId}_medium.webp`;
    const thumbFileName = `thumb/${uniqueId}_thumb.webp`;

    const [originalUrl, imageUrl, thumbnailUrl] = await Promise.all([
      uploadToS3(buffer, originalFileName, originalContentType),
      uploadToS3(mediumBuffer, mediumFileName, 'image/webp'),
      uploadToS3(thumbBuffer, thumbFileName, 'image/webp'),
    ]);

    return {
      originalUrl,
      imageUrl,
      thumbnailUrl,
      fileSize: buffer.length
    };
  } else {
    // ----------------------------------------------------
    // LOCAL STORAGE PIPELINE (Disk writes for local dev)
    // ----------------------------------------------------
    initUploadDirectories();

    // 1. Save original image
    const originalFileName = `${uniqueId}${validation.ext}`;
    const originalFilePath = path.join(ORIGINAL_DIR, originalFileName);
    await fs.promises.writeFile(originalFilePath, buffer);

    // 2. Save medium WebP version (max width 1200px)
    const mediumFileName = `${uniqueId}_medium.webp`;
    const mediumFilePath = path.join(MEDIUM_DIR, mediumFileName);
    await sharp(buffer)
      .resize(1200, null, { withoutEnlargement: true })
      .toFormat('webp', { quality: 80 })
      .toFile(mediumFilePath);

    // 3. Save thumbnail WebP version (max width 400px)
    const thumbFileName = `${uniqueId}_thumb.webp`;
    const thumbFilePath = path.join(THUMB_DIR, thumbFileName);
    await sharp(buffer)
      .resize(400, null, { withoutEnlargement: true })
      .toFormat('webp', { quality: 80 })
      .toFile(thumbFilePath);

    // Return public relative urls
    return {
      originalUrl: `/uploads/original/${originalFileName}`,
      imageUrl: `/uploads/medium/${mediumFileName}`,
      thumbnailUrl: `/uploads/thumb/${thumbFileName}`,
      fileSize: buffer.length
    };
  }
}

// Delete image files from disk or cloud
export async function deleteImageFiles(originalUrl: string, imageUrl: string, thumbnailUrl: string) {
  if (isS3Enabled) {
    // Parallel S3 deletions
    await Promise.all([
      deleteFromS3(originalUrl),
      deleteFromS3(imageUrl),
      deleteFromS3(thumbnailUrl),
    ]);
  } else {
    // Local disk cleanup
    const urlsToDelete = [originalUrl, imageUrl, thumbnailUrl];
    const pathsToDelete = urlsToDelete.flatMap((url) => {
      const relativePath = url.replace(/^\/+/, '');
      return [
        path.join(LOCAL_UPLOADS_ROOT, relativePath),
        path.join(process.cwd(), 'public', relativePath),
      ];
    });

    for (const filePath of pathsToDelete) {
      try {
        if (fs.existsSync(filePath)) {
          await fs.promises.unlink(filePath);
        }
      } catch (err) {
        console.error(`Failed to delete file: ${filePath}`, err);
      }
    }
  }
}
