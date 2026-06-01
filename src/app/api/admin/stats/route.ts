import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Art from '@/lib/models/Art';

// GET: Aggregates dashboard analytics card data and charts
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    // Fetch dashboard analytics in parallel
    const [
      totalImages,
      categoriesDistinct,
      artistsDistinct,
      featuredCount,
      viewsAggregate,
      storageAggregate,
      recentArtworks,
      categoryDistribution,
    ] = await Promise.all([
      Art.countDocuments(),
      Art.distinct('category'),
      Art.distinct('artist'),
      Art.countDocuments({ featured: true }),
      Art.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
      Art.aggregate([{ $group: { _id: null, totalSize: { $sum: '$fileSize' } } }]),
      Art.find(
        {},
        { title: 1, category: 1, artist: 1, thumbnailUrl: 1, createdAt: 1, views: 1 }
      )
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Art.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
    ]);

    const totalViews = viewsAggregate[0]?.totalViews || 0;
    const totalStorageBytes = storageAggregate[0]?.totalSize || 0;
    
    // Convert accumulated bytes to Megabytes (MB)
    const totalStorageMB = (totalStorageBytes / (1024 * 1024)).toFixed(2);

    return NextResponse.json({
      stats: {
        totalImages,
        totalCategories: categoriesDistinct.length,
        totalArtists: artistsDistinct.length,
        featuredArtworks: featuredCount,
        totalViews,
        totalStorageMB: parseFloat(totalStorageMB),
      },
      categoryDistribution: categoryDistribution.map((item) => ({
        category: item._id || 'Uncategorized',
        count: item.count,
      })),
      recentArtworks,
    });
  } catch (error: any) {
    console.error('Error fetching admin dashboard statistics:', error);
    return NextResponse.json(
      { error: 'Failed to aggregate statistics', details: error.message },
      { status: 500 }
    );
  }
}
