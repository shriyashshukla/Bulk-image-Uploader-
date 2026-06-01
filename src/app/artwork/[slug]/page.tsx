'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Eye,
  Heart,
  Star,
  User,
  FolderOpen,
  Calendar,
  Layers,
  ArrowRight,
  HardDrive
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface Artwork {
  _id: string;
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
  views: number;
  likes: number;
  fileSize: number;
  createdAt: string;
}

export default function ArtworkDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const { success, error } = useToast();
  const slug = params.slug as string;

  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [related, setRelated] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [hasLiked, setHasLiked] = useState<boolean>(false);
  const [likesCount, setLikesCount] = useState<number>(0);

  useEffect(() => {
    if (!slug) return;

    async function fetchArtworkDetails() {
      try {
        const res = await fetch(`/api/artworks/${slug}`);
        if (!res.ok) {
          error('Artwork not found.');
          router.push('/gallery');
          return;
        }
        
        const data = await res.json();
        setArtwork(data);
        setLikesCount(data.likes || 0);

        // Fetch related artworks in the same category
        if (data.category) {
          const relatedRes = await fetch(
            `/api/artworks?limit=5&category=${encodeURIComponent(data.category)}`
          );
          const relatedData = await relatedRes.json();
          if (relatedRes.ok) {
            // Exclude active artwork from recommendations
            const filtered = relatedData.artworks.filter(
              (item: Artwork) => item._id !== data._id
            );
            setRelated(filtered);
          }
        }
      } catch (err) {
        console.error('Error loading details:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchArtworkDetails();
  }, [slug, router, error]);

  // Handle Like increment appreciation
  const handleLike = async () => {
    if (!artwork || hasLiked) return;
    
    try {
      const res = await fetch(`/api/artworks/${artwork._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ likes: likesCount + 1 }),
      });

      if (res.ok) {
        setLikesCount((prev) => prev + 1);
        setHasLiked(true);
        success('Appreciation added to curated exhibition logs.', 'Marked as Favorite');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-full border-t-2 border-r-2 border-zinc-500 animate-spin"></div>
        <p className="text-xs text-zinc-500 mt-4 uppercase tracking-widest font-bold">
          Assembling high-res viewport...
        </p>
      </div>
    );
  }

  if (!artwork) return null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative overflow-hidden">
      {/* Decorative backdrop glow */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-zinc-800/5 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* Navigation Toolbar */}
      <header className="h-16 shrink-0 border-b border-zinc-900/60 px-8 flex items-center justify-between bg-zinc-950/60 backdrop-blur-md sticky top-0 z-30">
        <Link
          href="/gallery"
          className="text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Gallery Exhibition
        </Link>
        
        <span className="text-[9px] uppercase font-bold tracking-widest text-zinc-500 hidden md:block">
          Exhibition Catalog ID: {artwork._id}
        </span>
      </header>

      {/* Main Grid curation log */}
      <main className="flex-grow max-w-7xl mx-auto w-full p-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Column: High-Res preview */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded-2xl overflow-hidden border border-zinc-900 bg-zinc-900/10 shadow-2xl flex items-center justify-center max-h-[70vh] group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={artwork.imageUrl}
              alt={artwork.title}
              className="w-full object-contain max-h-[70vh] group-hover:scale-[1.02] duration-500 transition-all cursor-zoom-in"
            />
            {artwork.featured && (
              <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 text-[10px] font-bold uppercase tracking-wider border border-amber-500/20 backdrop-blur-md flex items-center gap-1.5 shadow-md">
                <Star className="w-3.5 h-3.5 fill-current" /> Curator Pick
              </span>
            )}
          </div>
          
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1">
            <a
              href={artwork.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200 transition-colors flex items-center gap-1.5"
            >
              <HardDrive className="w-4 h-4" /> View Original Raw File Source
            </a>
            
            <span>Format: {artwork.originalUrl.split('.').pop()?.toUpperCase()}</span>
          </div>
        </div>

        {/* Right Column: Curation sheet metadata details */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
          <div className="space-y-6">
            {/* Brand Title & Artist */}
            <div className="space-y-2 border-b border-zinc-900/60 pb-6">
              <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">
                Artwork curations log
              </span>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-100 leading-tight">
                {artwork.title}
              </h1>
              
              <div className="flex items-center gap-2 mt-2">
                <div className="w-5 h-5 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  <User className="w-3 h-3 text-zinc-400" />
                </div>
                <span className="text-sm font-semibold text-zinc-300">by {artwork.artist}</span>
              </div>
            </div>

            {/* Popularity Metrics (Views / Likes) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-zinc-900 bg-zinc-900/10 flex flex-col justify-between shadow">
                <span className="text-[9px] uppercase tracking-wider font-semibold text-zinc-500">
                  Exhibition Views
                </span>
                <div className="flex items-center gap-2 mt-2">
                  <Eye className="w-4 h-4 text-sky-400" />
                  <span className="font-bold text-lg text-zinc-100 font-mono leading-none">
                    {artwork.views}
                  </span>
                </div>
              </div>

              <button
                onClick={handleLike}
                disabled={hasLiked}
                className={`p-4 rounded-xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow ${
                  hasLiked
                    ? 'bg-rose-950/15 border-rose-500/20 text-rose-400'
                    : 'border-zinc-900 bg-zinc-900/10 hover:border-zinc-800 hover:bg-zinc-900/20 text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <span className="text-[9px] uppercase tracking-wider font-semibold text-zinc-500">
                  Exhibition Likes
                </span>
                <div className="flex items-center gap-2 mt-2">
                  <Heart className={`w-4 h-4 ${hasLiked ? 'text-rose-500 fill-current' : ''}`} />
                  <span className="font-bold text-lg font-mono leading-none">{likesCount}</span>
                </div>
              </button>
            </div>

            {/* Curator Comments */}
            <div className="space-y-2">
              <span className="block text-[10px] uppercase tracking-wider font-bold text-zinc-500">
                Curator Description remarks
              </span>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {artwork.description ||
                  'No curated descriptions have been registered for this selection. The architectural composition speaks for itself.'}
              </p>
            </div>

            {/* Specifications (Category / CreatedAt) */}
            <div className="border-t border-zinc-900/60 pt-6 space-y-4 text-xs font-semibold text-zinc-400">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-zinc-500" /> Classification
                </span>
                <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300 font-bold uppercase tracking-wider">
                  {artwork.category}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-zinc-500" /> Curated At
                </span>
                <span className="font-mono text-zinc-300 text-[10px]">
                  {new Date(artwork.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* Tags Pills list */}
            {artwork.tags && artwork.tags.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-zinc-900/60">
                <span className="block text-[10px] uppercase tracking-wider font-bold text-zinc-500">
                  Exhibition tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {artwork.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-900 text-zinc-500 hover:text-zinc-300 hover:border-zinc-850 text-[9px] uppercase font-bold tracking-wider transition-colors"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Related Artworks Recommendations Grid Carousel */}
      {related.length > 0 && (
        <section className="border-t border-zinc-900/80 p-8 max-w-7xl mx-auto w-full space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">
                Related exhibition curations
              </h3>
            </div>
            <Link
              href="/gallery"
              className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-0.5"
            >
              Browse Gallery <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {related.map((art) => (
              <Link
                key={art._id}
                href={`/artwork/${art.slug}`}
                className="group rounded-xl border border-zinc-900 bg-zinc-900/10 hover:border-zinc-800 p-3 flex flex-col gap-3 transition-all duration-300 hover:scale-[1.02] shadow"
              >
                <div className="relative aspect-square rounded-lg bg-zinc-950 border border-zinc-900 overflow-hidden shrink-0 shadow-inner">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={art.thumbnailUrl}
                    alt={art.title}
                    className="object-cover w-full h-full grayscale-[25%] group-hover:grayscale-0 transition-all duration-300"
                  />
                </div>
                <div>
                  <h4 className="font-semibold text-zinc-200 text-xs truncate group-hover:text-zinc-50 transition-colors leading-tight">
                    {art.title}
                  </h4>
                  <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold mt-0.5 block truncate">
                    {art.artist}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Fine Curation Footer */}
      <footer className="border-t border-zinc-900 py-8 px-6 text-center text-xs text-zinc-500 bg-zinc-950 mt-12">
        <span className="font-semibold tracking-widest uppercase text-[10px] text-zinc-400">
          AURA curated galleries
        </span>
      </footer>
    </div>
  );
}
