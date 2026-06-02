import { NextRequest, NextResponse } from 'next/server';
import { connectMongoDB } from '@/lib/mongodb';
import Image from '@/models/Image';
import { validateFile, uploadToS3, deleteFromS3 } from '@/lib/upload';

/**
 * GET: Fetches all stored image records from MongoDB
 */
export async function GET() {
  try {
    await connectMongoDB();
    const images = await Image.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ success: true, images }, { status: 200 });
  } catch (error: any) {
    console.error('Error fetching images:', error);
    return NextResponse.json(
      { success: false, error: 'Database connection failed', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST: Accepts and processes image uploads.
 * Supports multiple uploads or single upload.
 */
export async function POST(req: NextRequest) {
  try {
    await connectMongoDB();

    const formData = await req.formData();
    const files = formData.getAll('files') as File[];
    
    // If no "files" found, try fallback to a single "file"
    if (files.length === 0) {
      const file = formData.get('file') as File | null;
      if (file) {
        files.push(file);
      }
    }

    if (files.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No image files uploaded' },
        { status: 400 }
      );
    }

    const uploadedRecords = [];

    for (const file of files) {
      // 1. Validation
      const validation = validateFile(file.size, file.type);
      if (!validation.isValid) {
        return NextResponse.json(
          { success: false, error: `${file.name}: ${validation.error}` },
          { status: 400 }
        );
      }

      // 2. Upload to S3
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const s3Url = await uploadToS3(buffer, file.name, file.type);

      // 3. Save to MongoDB
      // Generate pretty title from filename
      const title = file.name
        .substring(0, file.name.lastIndexOf('.'))
        .replace(/[-_.]+/g, ' ');

      const record = await Image.create({
        title,
        imageUrl: s3Url,
      });

      uploadedRecords.push(record);
    }

    return NextResponse.json({
      success: true,
      message: `Successfully uploaded ${files.length} images to AWS S3.`,
      url: uploadedRecords[0]?.imageUrl, // Maintain backward compatibility for single-upload response format
      images: uploadedRecords,
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error in S3 Image Upload:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to upload image', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE: Purges an image asset from S3 and MongoDB
 */
export async function DELETE(req: NextRequest) {
  try {
    await connectMongoDB();

    const { searchParams } = new URL(req.url);
    let id = searchParams.get('id');

    // If query parameter is missing, try parsing the body
    if (!id) {
      try {
        const body = await req.json();
        id = body.id;
      } catch (e) {
        // ignore
      }
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Image document ID is required' },
        { status: 400 }
      );
    }

    // Find the record in MongoDB first to get S3 URL
    const record = await Image.findById(id);
    if (!record) {
      return NextResponse.json(
        { success: false, error: 'Image record not found' },
        { status: 404 }
      );
    }

    // 1. Delete from AWS S3
    await deleteFromS3(record.imageUrl);

    // 2. Delete from MongoDB
    await Image.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Successfully deleted image from AWS S3 and MongoDB.',
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error deleting image:', error);
    return NextResponse.json(
      { success: false, error: 'Delete operation failed', details: error.message },
      { status: 500 }
    );
  }
}

/**
 * PUT: Replaces/Updates an image asset
 */
export async function PUT(req: NextRequest) {
  try {
    await connectMongoDB();

    const formData = await req.formData();
    const id = formData.get('id') as string | null;
    const file = formData.get('file') as File | null;

    if (!id || !file) {
      return NextResponse.json(
        { success: false, error: 'Both image ID and replacement file are required' },
        { status: 400 }
      );
    }

    // Find existing record
    const record = await Image.findById(id);
    if (!record) {
      return NextResponse.json(
        { success: false, error: 'Image record not found' },
        { status: 404 }
      );
    }

    // 1. Validate the replacement file
    const validation = validateFile(file.size, file.type);
    if (!validation.isValid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400 }
      );
    }

    // 2. Delete the old S3 asset
    await deleteFromS3(record.imageUrl);

    // 3. Upload new S3 asset
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const newS3Url = await uploadToS3(buffer, file.name, file.type);

    // 4. Update MongoDB document
    const updatedTitle = file.name
      .substring(0, file.name.lastIndexOf('.'))
      .replace(/[-_.]+/g, ' ');

    record.imageUrl = newS3Url;
    record.title = updatedTitle;
    record.createdAt = new Date();
    await record.save();

    return NextResponse.json({
      success: true,
      message: 'Successfully updated S3 asset and MongoDB record.',
      image: record,
    }, { status: 200 });

  } catch (error: any) {
    console.error('Error replacing image:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update/replace image', details: error.message },
      { status: 500 }
    );
  }
}
