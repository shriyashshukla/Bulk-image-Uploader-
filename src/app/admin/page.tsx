'use client';

import React, { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  FolderOpen,
  Eye,
  Star,
  HardDrive,
  ChevronRight,
  TrendingUp,
  Clock
} from 'lucide-react';
import Link from 'next/link';

interface Stats {
  totalImages: number;
  totalCategories: number;
  totalArtists: number;
  featuredArtworks: number;
  totalViews: number;
  totalStorageMB: number;
}

interface CategoryDist {
  category: string;
  count: number;
}

interface RecentArt {
  _id: string;
  title: string;
  category: string;
  artist: string;
  thumbnailUrl: string;
  createdAt: string;
  views: number;
}

export default function AdminDashboard() {
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [categories, setCategories] = useState<CategoryDist[]>([]);
  const [recent, setRecent] = useState<RecentArt[]>([]);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/admin/stats');
        const data = await res.json();
        if (res.ok) {
          setStats(data.stats);
          setCategories(data.categoryDistribution);
          setRecent(data.recentArtworks);
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Metric Cards Skeletons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-xl border border-zinc-900 bg-zinc-950 p-6 flex flex-col justify-between animate-pulse"
            >
              <div className="h-4 bg-zinc-900 rounded w-1/3"></div>
              <div className="h-8 bg-zinc-900 rounded w-1/2 mt-4"></div>
            </div>
          ))}
        </div>

        {/* Breakdown Panel Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-[340px] rounded-xl border border-zinc-900 bg-zinc-950 p-6 animate-pulse"></div>
          <div className="h-[340px] rounded-xl border border-zinc-900 bg-zinc-950 p-6 animate-pulse"></div>
        </div>
      </div>
    );
  }

  const statCards = [
    { name: 'Total Images', value: stats?.totalImages || 0, icon: ImageIcon, color: 'text-zinc-100', desc: 'Active artworks' },
    { name: 'Categories', value: stats?.totalCategories || 0, icon: FolderOpen, color: 'text-sky-400', desc: 'Distinct groupings' },
    { name: 'Featured Art', value: stats?.featuredArtworks || 0, icon: Star, color: 'text-amber-400', desc: 'Curator highlights' },
    { name: 'Total Views', value: stats?.totalViews || 0, icon: Eye, color: 'text-emerald-400', desc: 'Accumulated hits' },
    { name: 'Storage Used', value: `${stats?.totalStorageMB.toFixed(1) || 0} MB`, icon: HardDrive, color: 'text-rose-400', desc: 'Local footprint' },
  ];

  return (
    <div className="space-y-8 animate-slide-in">
      {/* Overview Analytics metrics cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.name}
              className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 hover:border-zinc-800 transition-colors flex flex-col justify-between shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] tracking-wider uppercase font-bold text-zinc-500">{c.name}</span>
                <Icon className={`w-4 h-4 ${c.color}`} />
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold tracking-tight text-zinc-100">{c.value}</h3>
                <p className="text-[9px] uppercase font-bold tracking-wider text-zinc-500 mt-1">{c.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tables and Charts sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Uploads block */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">Recent Curation activity</h3>
            </div>
            <Link
              href="/admin/manage"
              className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 hover:text-zinc-100 transition-colors flex items-center gap-0.5"
            >
              Curation Log <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 font-bold text-[10px] tracking-widest uppercase">
                  <th className="py-3 px-2">Artwork</th>
                  <th className="py-3 px-2">Artist</th>
                  <th className="py-3 px-2">Category</th>
                  <th className="py-3 px-2 text-right">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/40">
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-zinc-500 font-medium">
                      No artworks uploaded yet. Go to Upload panel to populate the catalog.
                    </td>
                  </tr>
                ) : (
                  recent.map((art) => (
                    <tr key={art._id} className="hover:bg-zinc-900/20 transition-colors">
                      <td className="py-3 px-2 flex items-center gap-3">
                        <div className="relative w-8 h-8 rounded bg-zinc-950 overflow-hidden shrink-0 border border-zinc-800 shadow-inner">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={art.thumbnailUrl}
                            alt={art.title}
                            className="object-cover w-full h-full"
                          />
                        </div>
                        <span className="font-semibold text-zinc-200 truncate max-w-[180px]">{art.title}</span>
                      </td>
                      <td className="py-3 px-2 text-zinc-400 font-medium">{art.artist}</td>
                      <td className="py-3 px-2">
                        <span className="px-2 py-0.5 rounded bg-zinc-950 text-zinc-400 text-[10px] font-bold border border-zinc-900">
                          {art.category}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right text-zinc-300 font-mono font-medium">{art.views}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category distribution layout */}
        <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-6 shadow-lg">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-zinc-400" />
            <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">Category Volume</h3>
          </div>

          <div className="space-y-4">
            {categories.length === 0 ? (
              <p className="text-center text-zinc-500 py-16 text-xs font-medium">
                No categories available yet.
              </p>
            ) : (
              categories.map((c) => {
                const total = stats?.totalImages || 1;
                const percentage = Math.max(3, Math.round((c.count / total) * 100));
                return (
                  <div key={c.category} className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-zinc-300 truncate max-w-[160px]">{c.category}</span>
                      <span className="text-zinc-500 text-[9px] font-bold uppercase">{c.count} items ({percentage}%)</span>
                    </div>
                    {/* Visual bar graph representation */}
                    <div className="h-1.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-900">
                      <div
                        className="h-full bg-zinc-400 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
