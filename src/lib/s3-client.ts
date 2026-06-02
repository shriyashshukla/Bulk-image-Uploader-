import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const region = process.env.AWS_REGION || 'us-east-1';
const bucketName = process.env.AWS_S3_BUCKET_NAME;

// Helper function to check if S3 credentials have been correctly configured with non-placeholder values
export function isS3Configured(): boolean {
  const accessKey = process.env.AWS_ACCESS_KEY_ID;
  const secretKey = process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.AWS_S3_BUCKET_NAME;

  if (!accessKey || !secretKey || !bucket) return false;

  const placeholders = [
    'your_access_key_id',
    'your_secret_access_key',
    'your_s3_bucket_name',
    ''
  ];

  return (
    !placeholders.includes(accessKey.trim()) &&
    !placeholders.includes(secretKey.trim()) &&
    !placeholders.includes(bucket.trim())
  );
}

// Initialize the AWS S3 SDK client dynamically or with placeholder values
export const s3Client = new S3Client({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'placeholder',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'placeholder',
  },
});


/**
 * Uploads a buffer directly to S3
 * @returns The public URL of the uploaded image
 */
export async function uploadToS3(
  buffer: Buffer,
  key: string,
  contentType: string
): Promise<string> {
  if (!bucketName) {
    throw new Error('AWS_S3_BUCKET_NAME environment variable is not defined.');
  }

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
export async function deleteFromS3(urlOrKey: string): Promise<void> {
  if (!bucketName) return;

  try {
    let key = urlOrKey;

    // Extract key if a full S3 URL was provided
    const s3UrlPrefix = `https://${bucketName}.s3.${region}.amazonaws.com/`;
    if (urlOrKey.startsWith(s3UrlPrefix)) {
      key = urlOrKey.replace(s3UrlPrefix, '');
    }

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      })
    );
  } catch (error) {
    console.error(`Failed to delete S3 object: ${urlOrKey}`, error);
  }
}
