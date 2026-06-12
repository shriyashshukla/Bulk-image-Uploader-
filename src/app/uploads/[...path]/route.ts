import fs from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';

const LOCAL_UPLOADS_ROOT =
  process.env.LOCAL_UPLOADS_DIR || path.join(process.cwd(), '.local-uploads');
const LOCAL_UPLOADS_DIR = path.join(LOCAL_UPLOADS_ROOT, 'uploads');

const CONTENT_TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const resolvedParams = await params;
  const requestedPath = path.join(...resolvedParams.path);
  const filePath = path.resolve(LOCAL_UPLOADS_DIR, requestedPath);
  const rootPath = path.resolve(LOCAL_UPLOADS_DIR);

  if (filePath !== rootPath && !filePath.startsWith(rootPath + path.sep)) {
    return NextResponse.json({ error: 'Invalid upload path' }, { status: 400 });
  }

  try {
    const file = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();

    return new NextResponse(file, {
      headers: {
        'Content-Type': CONTENT_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Upload not found' }, { status: 404 });
  }
}
