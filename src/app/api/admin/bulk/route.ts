import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Art from '@/lib/models/Art';
import { deleteImageFiles } from '@/lib/image-processor';

// POST: Handles bulk delete and updates
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    
    const body = await req.json();
    const { action, ids, category, featured } = body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'No artwork IDs provided' }, { status: 400 });
    }

    if (action === 'bulk-delete') {
      // Find all target artworks first to read image paths for disk cleanup
      const artworks = await Art.find(
        { _id: { $in: ids } },
        { originalUrl: 1, imageUrl: 1, thumbnailUrl: 1 }
      ).lean();
      
      // Perform local disk file cleanup in parallel groups
      await Promise.all(
        artworks.map((art) =>
          deleteImageFiles(art.originalUrl, art.imageUrl, art.thumbnailUrl)
        )
      );

      // Perform batch database deletion
      const result = await Art.deleteMany({ _id: { $in: ids } });

      return NextResponse.json({
        success: true,
        message: `Successfully deleted ${result.deletedCount} artworks and their respective image files.`,
      });
    }

    if (action === 'bulk-update-category') {
      if (!category || category.trim() === '') {
        return NextResponse.json(
          { error: 'Category string must be provided for update' },
          { status: 400 }
        );
      }

      const result = await Art.updateMany(
        { _id: { $in: ids } },
        { $set: { category: category.trim() } }
      );
      
      return NextResponse.json({
        success: true,
        message: `Successfully updated category to '${category}' for ${result.modifiedCount} artworks.`,
      });
    }

    if (action === 'bulk-update-featured') {
      if (featured === undefined) {
        return NextResponse.json(
          { error: 'Featured boolean value must be provided for update' },
          { status: 400 }
        );
      }

      const result = await Art.updateMany(
        { _id: { $in: ids } },
        { $set: { featured: !!featured } }
      );

      return NextResponse.json({
        success: true,
        message: `Successfully set featured status to '${!!featured}' for ${result.modifiedCount} artworks.`,
      });
    }

    return NextResponse.json({ error: `Invalid action '${action}'` }, { status: 400 });
  } catch (error: any) {
    console.error('Error executing admin bulk operation:', error);
    return NextResponse.json(
      { error: 'Bulk operation failed', details: error.message },
      { status: 500 }
    );
  }
}
