import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/db';
import Art from '@/lib/models/Art';
import { processAndSaveImage, generateTitle, generateUniqueSlug } from '@/lib/image-processor';

// GET: Paginated querying for public gallery & admin dashboards
export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '24', 10);
    const skip = (page - 1) * limit;

    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const artist = searchParams.get('artist') || '';
    const featured = searchParams.get('featured');
    const sort = searchParams.get('sort') || 'newest';
    const status = searchParams.get('status') || 'published'; // 'draft', 'published', or 'all'

    const query: any = {};

    // Apply status filter
    if (status !== 'all') {
      query.status = status;
    }

    // Apply search filter (via highly compatible, high-performance regex search across fields)
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { artist: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    // Apply category filter
    if (category && category !== 'All') {
      query.category = { $regex: new RegExp(`^${category}$`, 'i') };
    }

    // Apply artist filter
    if (artist && artist !== 'All') {
      query.artist = { $regex: new RegExp(`^${artist}$`, 'i') };
    }

    // Apply featured filter
    if (featured === 'true') {
      query.featured = true;
    } else if (featured === 'false') {
      query.featured = false;
    }

    // Define sort orders
    let sortOption: any = { createdAt: -1 };
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'views') {
      sortOption = { views: -1, createdAt: -1 };
    } else if (sort === 'likes') {
      sortOption = { likes: -1, createdAt: -1 };
    } else if (sort === 'title_asc') {
      sortOption = { title: 1 };
    } else if (sort === 'title_desc') {
      sortOption = { title: -1 };
    }

    // Optimization: Select only cards projection (do not fetch original path and description)
    const projections = {
      title: 1,
      slug: 1,
      thumbnailUrl: 1,
      imageUrl: 1,
      category: 1,
      artist: 1,
      featured: 1,
      views: 1,
      likes: 1,
      status: 1,
      createdAt: 1,
    };

    const [artworks, total] = await Promise.all([
      Art.find(query, projections)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      Art.countDocuments(query),
    ]);

    return NextResponse.json({
      artworks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
      },
    });
  } catch (error: any) {
    console.error('Error in API GET artworks:', error);
    return NextResponse.json(
      { error: 'Failed to fetch artworks', details: error.message },
      { status: 500 }
    );
  }
}

// POST: Single artwork upload endpoint
export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    
    if (!file) {
      return NextResponse.json({ error: 'No image file uploaded' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract metadata
    const originalFilename = file.name || 'unnamed.jpg';
    const inputTitle = formData.get('title') as string | null;
    const category = (formData.get('category') as string) || 'Uncategorized';
    const artist = (formData.get('artist') as string) || 'Unknown Artist';
    const description = (formData.get('description') as string) || '';
    const featured = formData.get('featured') === 'true';
    const status = (formData.get('status') as 'draft' | 'published') || 'published';
    const tagsString = formData.get('tags') as string | null;
    const tags = tagsString
      ? tagsString
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    // Process and Save original, medium, and thumbnail images to disk
    const processed = await processAndSaveImage(buffer, originalFilename);

    // Title generation (use custom if supplied, else auto-generated from file name)
    const title = inputTitle && inputTitle.trim() !== '' ? inputTitle.trim() : generateTitle(originalFilename);
    const slug = await generateUniqueSlug(title);

    // Create MongoDB entry
    const newArt = await Art.create({
      title,
      slug,
      description,
      imageUrl: processed.imageUrl,
      thumbnailUrl: processed.thumbnailUrl,
      originalUrl: processed.originalUrl,
      category,
      artist,
      tags,
      featured,
      status,
      views: 0,
      likes: 0,
      fileSize: processed.fileSize,
    });

    return NextResponse.json({ success: true, artwork: newArt }, { status: 201 });
  } catch (error: any) {
    console.error('Error in API POST artwork upload:', error);
    return NextResponse.json(
      { error: 'Failed to upload artwork', details: error.message },
      { status: 500 }
    );
  }
}
