'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  Search,
  SlidersHorizontal,
  Eye,
  Heart,
  Star,
  Palette,
  ChevronDown,
  Sparkles,
  Layers,
  Flame,
  Clock
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface Artwork {
  _id: string;
  title: string;
  slug: string;
  thumbnailUrl: string;
  imageUrl: string;
  category: string;
  artist: string;
  featured: boolean;
  views: number;
  likes: number;
  createdAt: string;
}

export default function PublicGalleryPage() {
  const { error } = useToast();

  // Grid Data Curation Stream
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [hasNextPage, setHasNextPage] = useState<boolean>(true);

  // Filters State
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string>('All');
  const [sort, setSort] = useState<string>('newest');

  // Categories pill catalog
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const sensorRef = useRef<HTMLDivElement>(null);

  // Fetch unique categories list for top filter pills
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await fetch('/api/admin/stats');
        const data = await res.json();
        if (res.ok) {
          setCategoriesList(data.categoryDistribution.map((c: any) => c.category));
        }
      } catch (err) {
        console.error('Failed to load categories catalog:', err);
      }
    }
    fetchCategories();
  }, []);

  // Fetch paginated artworks from API
  const fetchArtworksBatch = useCallback(
    async (pageNum: number, isNewSearch = false) => {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      try {
        const queryParams = new URLSearchParams({
          page: pageNum.toString(),
          limit: '24', // Load exactly 24 images per request as requested
          search,
          category,
          sort,
          status: 'published', // Public gallery serves only published works
        });

        const res = await fetch(`/api/artworks?${queryParams.toString()}`);
        const data = await res.json();

        if (res.ok) {
          if (isNewSearch || pageNum === 1) {
            setArtworks(data.artworks);
          } else {
            setArtworks((prev) => [...prev, ...data.artworks]);
          }
          setHasNextPage(data.pagination.hasNextPage);
          setPage(pageNum);
        } else {
          error('Failed to load artwork collection.');
        }
      } catch (err) {
        console.error('Artworks load error:', err);
        error('A connection error occurred while loading art.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [search, category, sort, error]
  );

  // Trigger search on filter changes
  useEffect(() => {
    fetchArtworksBatch(1, true);
  }, [search, category, sort]);

  // Infinite scroll Intersection Observer callback
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasNextPage && !loadingMore && !loading) {
          fetchArtworksBatch(page + 1);
        }
      },
      { rootMargin: '200px' } // Pre-fetch before user hits the absolute bottom
    );

    const currentSensor = sensorRef.current;
    if (currentSensor) {
      observer.observe(currentSensor);
    }

    return () => {
      if (currentSensor) {
        observer.unobserve(currentSensor);
      }
    };
  }, [fetchArtworksBatch, page, hasNextPage, loadingMore, loading]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col relative overflow-hidden">
      {/* Decorative top ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-zinc-800/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      {/* Hero Curation Header Section */}
      <header className="py-20 px-6 max-w-7xl mx-auto w-full flex flex-col items-center text-center space-y-6">
        <div className="flex items-center gap-2 border border-zinc-800 bg-zinc-900/30 px-3 py-1 rounded-full text-[10px] tracking-widest uppercase font-bold text-zinc-400">
          <Sparkles className="w-3.5 h-3.5 text-zinc-400" /> Aura Virtual Fine Art Curation
        </div>
        
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-100 max-w-3xl leading-none">
          Curation of Visual Arts & Fine Catalogs
        </h1>
        
        <p className="text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
          Step into Aura, a virtual fine art exhibition. Browse curated oil paintings, contemporary media, and sculpture logs in infinite fluid transitions.
        </p>

        {/* Curation Search Bar widget */}
        <div className="w-full max-w-xl relative pt-4">
          <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, tags, or artists..."
            className="w-full pl-12 pr-6 py-3.5 rounded-full bg-zinc-900/30 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200 shadow-xl backdrop-blur-md transition-colors placeholder:text-zinc-600"
          />
        </div>
      </header>

      {/* Filter Horizontal Pill & Sorters Toolbar */}
      <section className="border-y border-zinc-900/80 bg-zinc-950/60 backdrop-blur-md sticky top-0 z-30 py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row gap-4 items-center justify-between">
          
          {/* Horizontal Scrolling Pill Badges list */}
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 scrollbar-none shrink-0 pr-4">
            <button
              onClick={() => setCategory('All')}
              className={`px-4 py-1.5 rounded-full font-bold text-[10px] tracking-wider uppercase transition-colors shrink-0 cursor-pointer ${
                category === 'All'
                  ? 'bg-zinc-100 text-zinc-900'
                  : 'bg-zinc-900/50 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              All Artworks
            </button>
            
            {categoriesList.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-1.5 rounded-full font-bold text-[10px] tracking-wider uppercase transition-colors shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-zinc-100 text-zinc-900'
                    : 'bg-zinc-900/50 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sort Selector Dropdown */}
          <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-end border-t border-zinc-900 sm:border-0 pt-3 sm:pt-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
            
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="appearance-none bg-zinc-900/40 border border-zinc-800 rounded-lg pl-3 pr-8 py-2 text-[10px] font-bold uppercase tracking-wider text-zinc-300 focus:outline-none focus:border-zinc-700 cursor-pointer"
              >
                <option value="newest">Newest Curation</option>
                <option value="oldest">Historical Sort</option>
                <option value="views">Most Viewed</option>
                <option value="likes">Most Popular</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-zinc-500 pointer-events-none" />
            </div>
            
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-lg bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-1.5"
            >
              Admin Panel
            </Link>
          </div>
        </div>
      </section>

      {/* Curation Pinterest Masonry Canvas */}
      <main className="flex-grow max-w-7xl mx-auto w-full p-6 py-12">
        {loading && artworks.length === 0 ? (
          /* Initial loading shimmers */
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
            {[...Array(8)].map((_, i) => {
              const heights = ['h-64', 'h-80', 'h-72', 'h-96'];
              const randomHeight = heights[i % heights.length];
              return (
                <div
                  key={i}
                  className={`break-inside-avoid rounded-xl border border-zinc-900 bg-zinc-950 p-4 ${randomHeight} flex flex-col justify-end gap-2 animate-pulse`}
                >
                  <div className="h-4 bg-zinc-900 rounded w-2/3"></div>
                  <div className="h-3 bg-zinc-900 rounded w-1/3 mt-1"></div>
                </div>
              );
            })}
          </div>
        ) : artworks.length === 0 ? (
          /* Empty canvas feedback */
          <div className="flex flex-col items-center justify-center text-center py-20 space-y-4">
            <div className="w-14 h-14 rounded-full border border-zinc-800 bg-zinc-900/20 flex items-center justify-center">
              <Palette className="w-6 h-6 text-zinc-500" />
            </div>
            <h3 className="text-sm font-semibold text-zinc-300">Exhibition is currently vacant</h3>
            <p className="text-xs text-zinc-500 max-w-xs leading-relaxed">
              No artworks match the specified filter queries. Please expand your parameters.
            </p>
          </div>
        ) : (
          /* Native Hardware CSS Masonry Grid */
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
            {artworks.map((art) => (
              <Link
                key={art._id}
                href={`/artwork/${art.slug}`}
                className="break-inside-avoid block group cursor-pointer relative rounded-xl overflow-hidden border border-zinc-900 bg-zinc-900/10 hover:border-zinc-800 transition-all duration-300 hover:scale-[1.02] shadow-lg shadow-zinc-950/20"
              >
                {/* Lazy loading optimized image */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={art.imageUrl}
                  alt={art.title}
                  loading="lazy"
                  className="w-full object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-500 shadow-inner"
                />

                {/* Star featured curator glow indicator */}
                {art.featured && (
                  <div className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[8px] font-bold uppercase tracking-wider border border-amber-500/20 backdrop-blur-md flex items-center gap-1 shadow-md animate-pulse">
                    <Star className="w-2.5 h-2.5 fill-current" /> Curator Pick
                  </div>
                )}

                {/* Glassmorphic label card */}
                <div className="p-4 bg-zinc-950/80 group-hover:bg-zinc-950 transition-all duration-300 border-t border-zinc-900/60 flex flex-col gap-2">
                  <div>
                    <h3 className="font-semibold text-zinc-100 text-sm group-hover:text-zinc-50 transition-colors leading-tight truncate">
                      {art.title}
                    </h3>
                    <span className="text-[10px] text-zinc-500 font-medium mt-0.5 block truncate">
                      by {art.artist}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-zinc-900/60 pt-2 text-[9px] uppercase tracking-wider font-bold text-zinc-400">
                    <span className="px-2 py-0.5 rounded bg-zinc-950 text-zinc-500 border border-zinc-900 shrink-0 truncate max-w-[120px]">
                      {art.category}
                    </span>
                    
                    <span className="flex items-center gap-1 font-mono font-medium shrink-0">
                      <Eye className="w-3.5 h-3.5 text-zinc-500" /> {art.views}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Scroll Sensor */}
        <div ref={sensorRef} className="h-20 w-full flex items-center justify-center mt-12">
          {loadingMore && (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-full border-t border-zinc-300 animate-spin"></div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">
                Fetching more curate models...
              </span>
            </div>
          )}
        </div>
      </main>

      {/* Luxury Curation Footer */}
      <footer className="border-t border-zinc-900 py-8 px-6 text-center text-xs text-zinc-500 bg-zinc-950">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row gap-4 items-center justify-between">
          <span className="font-semibold tracking-widest uppercase text-[10px] text-zinc-400">
            AURA Curation Suite
          </span>
          <span className="text-[10px] text-zinc-600">
            All rights reserved © 2026. Made with Google DeepMind technologies.
          </span>
        </div>
      </footer>
    </div>
  );
}
