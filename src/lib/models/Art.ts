import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IArt extends Document {
  title: string;
  slug: string;
  description: string;
  imageUrl: string;
  thumbnailUrl: string;
  originalUrl: string;
  category: string;
  artist: string;
  tags: string[];
  featured: boolean;
  status: 'draft' | 'published';
  views: number;
  likes: number;
  fileSize: number; // useful for computing total storage used
  createdAt: Date;
  updatedAt: Date;
}

const ArtSchema: Schema<IArt> = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, index: true },
    description: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    thumbnailUrl: { type: String, required: true },
    originalUrl: { type: String, required: true },
    category: { type: String, required: true, default: 'Uncategorized', index: true, trim: true },
    artist: { type: String, required: true, default: 'Unknown Artist', index: true, trim: true },
    tags: { type: [String], default: [], index: true },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    views: { type: Number, default: 0, index: true },
    likes: { type: Number, default: 0, index: true },
    fileSize: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Indexes
// Single field indexes are already specified inline (index: true) for category, artist, tags, featured, status, views, likes, slug.
// Add a text index for fuzzy search across title, description, artist, category, tags:
ArtSchema.index({ title: 'text', description: 'text', artist: 'text', category: 'text', tags: 'text' });
// Extra sorting indexes:
ArtSchema.index({ createdAt: -1 });

const Art: Model<IArt> = mongoose.models.Art || mongoose.model<IArt>('Art', ArtSchema);

export default Art;
