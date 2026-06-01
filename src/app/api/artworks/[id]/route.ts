import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/db';
import Art from '@/lib/models/Art';
import { deleteImageFiles } from '@/lib/image-processor';

const isValidObjectId = (id: string) => mongoose.Types.ObjectId.isValid(id);

// GET: Fetch artwork details by ID or slug and increment views
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const resolvedParams = await params;
    const { id } = resolvedParams;

    let artwork;

    if (isValidObjectId(id)) {
      artwork = await Art.findByIdAndUpdate(
        id,
        { $inc: { views: 1 } },
        { new: true }
      );
    } else {
      artwork = await Art.findOneAndUpdate(
        { slug: id },
        { $inc: { views: 1 } },
        { new: true }
      );
    }

    if (!artwork) {
      return NextResponse.json({ error: 'Artwork not found' }, { status: 404 });
    }

    return NextResponse.json(artwork);
  } catch (error: any) {
    console.error('Error fetching artwork details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch artwork', details: error.message },
      { status: 500 }
    );
  }
}

// PUT: Update artwork metadata details
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const resolvedParams = await params;
    const { id } = resolvedParams;
    
    const body = await req.json();
    const query = isValidObjectId(id) ? { _id: id } : { slug: id };

    const originalArtwork = await Art.findOne(query);
    if (!originalArtwork) {
      return NextResponse.json({ error: 'Artwork not found' }, { status: 404 });
    }

    const { title, description, category, artist, tags, featured, status, likes } = body;
    
    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (category !== undefined) updateData.category = category;
    if (artist !== undefined) updateData.artist = artist;
    if (tags !== undefined) updateData.tags = tags;
    if (featured !== undefined) updateData.featured = featured;
    if (status !== undefined) updateData.status = status;
    if (likes !== undefined) updateData.likes = likes;

    const updatedArtwork = await Art.findOneAndUpdate(
      query,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return NextResponse.json({ success: true, artwork: updatedArtwork });
  } catch (error: any) {
    console.error('Error updating artwork details:', error);
    return NextResponse.json(
      { error: 'Failed to update artwork', details: error.message },
      { status: 500 }
    );
  }
}

// DELETE: Delete artwork and clean up physical storage files
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const query = isValidObjectId(id) ? { _id: id } : { slug: id };
    const artwork = await Art.findOne(query);

    if (!artwork) {
      return NextResponse.json({ error: 'Artwork not found' }, { status: 404 });
    }

    // Delete associated physical local image files
    await deleteImageFiles(artwork.originalUrl, artwork.imageUrl, artwork.thumbnailUrl);

    // Remove DB entry
    await Art.deleteOne(query);

    return NextResponse.json({
      success: true,
      message: 'Artwork and associated files successfully deleted',
    });
  } catch (error: any) {
    console.error('Error deleting artwork:', error);
    return NextResponse.json(
      { error: 'Failed to delete artwork', details: error.message },
      { status: 500 }
    );
  }
}
