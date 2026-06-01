'use client';

import React, { useState, useEffect } from 'react';
import { BarChart3, Eye, HardDrive, Sparkles, Star } from 'lucide-react';

interface AnalyticsData {
  stats: {
    totalImages: number;
    totalCategories: number;
    totalArtists: number;
    featuredArtworks: number;
    totalViews: number;
    totalStorageMB: number;
  };
  recentArtworks: any[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        const res = await fetch('/api/admin/stats');
        const d = await res.json();
        if (res.ok) {
          setData(d);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchAnalytics();
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-zinc-500 animate-pulse text-xs">Loading collection analytics...</div>;
  }

  const stats = data?.stats;

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Storage footprint and thresholds */}
        <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg">
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-zinc-400" /> Storage foot-print
          </h3>
          
          <div className="pt-2 space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-medium">
                <span className="text-zinc-400">Disk space consumed</span>
                <span className="text-zinc-200 font-semibold">{stats?.totalStorageMB.toFixed(2) || 0} MB</span>
              </div>
              
              {/* CSS Progress Bar */}
              <div className="h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-900">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-indigo-500 rounded-full"
                  style={{ width: `${Math.min(100, Math.max(5, (stats?.totalStorageMB || 0) / 10))}%` }}
                ></div>
              </div>
              
              <span className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-500 mt-2">
                Simulated server hard limit: 1024 MB (1.0 GB)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-900/60 text-xs">
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase tracking-wider font-semibold">Processed count</span>
                <span className="text-zinc-200 font-bold text-lg mt-0.5 block">{stats?.totalImages} items</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase tracking-wider font-semibold">Average file size</span>
                <span className="text-zinc-200 font-bold text-lg mt-0.5 block">
                  {stats?.totalImages ? ((stats.totalStorageMB) / stats.totalImages).toFixed(2) : 0} MB
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* View Metrics and popularity charts */}
        <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg">
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-zinc-400" /> Popularity index
          </h3>
          
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-900/60">
              <span className="text-zinc-400">Total views recorded</span>
              <span className="text-zinc-200 font-semibold flex items-center gap-1.5 font-mono">
                <Eye className="w-4 h-4 text-sky-400" /> {stats?.totalViews}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-zinc-400">Featured Curations</span>
              <span className="text-zinc-200 font-semibold flex items-center gap-1.5 font-mono">
                <Star className="w-4 h-4 text-amber-400 fill-current" /> {stats?.featuredArtworks}
              </span>
            </div>
            
            <span className="block text-[9px] text-zinc-500 leading-relaxed mt-4">
              Views count increments instantly when detail pages are opened.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
