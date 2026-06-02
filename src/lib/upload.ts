import crypto from 'crypto';
import path from 'path';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { s3Client } from './aws';

const bucketName = process.env.AWS_BUCKET_NAME || process.env.AWS_S3_BUCKET_NAME;
const region = process.env.AWS_REGION || 'us-east-1';

// Max file size: 5 MB
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

// Allowed formats
export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

/**
 * Validates a file type and size
 */
export function validateFile(size: number, mimeType: string): { isValid: boolean; error?: string } {
  if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
    return {
      isValid: false,
      error: 'Invalid file format. Only JPG, JPEG, PNG, and WEBP are allowed.',
    };
  }

  if (size > MAX_FILE_SIZE) {
    return {
      isValid: false,
      error: 'File size exceeds the 5 MB limit.',
    };
  }

  return { isValid: true };
}

/**
 * Uploads a buffer directly to S3
 * Generates a unique UUID filename to prevent collisions and sanitizes input names
 */
export async function uploadToS3(
  buffer: Buffer,
  originalFilename: string,
  contentType: string
): Promise<string> {
  if (!bucketName) {
    throw new Error('AWS S3 bucket name is not configured in environment variables.');
  }

  const ext = path.extname(originalFilename).toLowerCase();
  const uuid = crypto.randomUUID();
  const key = `images/${uuid}${ext}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );

  return `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;
}

/**
 * Deletes an object from AWS S3 using its full URL or key
 */
export async function deleteFromS3(url: string): Promise<void> {
  if (!bucketName) return;

  try {
    let key = url;

    // Extract key if full S3 URL was provided
    const s3UrlPrefix = `https://${bucketName}.s3.${region}.amazonaws.com/`;
    if (url.startsWith(s3UrlPrefix)) {
      key = url.replace(s3UrlPrefix, '');
    }

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );
  } catch (error) {
    console.error(`Failed to delete S3 object: ${url}`, error);
    throw error;
  }
}
