'use client';

import React, { useState, useEffect } from 'react';
import { Layers, FolderOpen } from 'lucide-react';

interface CategoryDist {
  category: string;
  count: number;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryDist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/admin/stats');
        const data = await res.json();
        if (res.ok) {
          setCategories(data.categoryDistribution);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300 flex items-center gap-2">
          <Layers className="w-4 h-4 text-zinc-400" /> Collection Categories
        </h3>
        <p className="text-[10px] text-zinc-500 leading-relaxed max-w-xl">
          View unique artwork categories established across your catalog. Categories are automatically initialized during bulk upload preset assignments.
        </p>

        {loading ? (
          <div className="py-12 text-center text-zinc-500 animate-pulse text-xs">
            Loading categories catalog...
          </div>
        ) : categories.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 text-xs">
            No categories established yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            {categories.map((c) => (
              <div
                key={c.category}
                className="p-4 rounded-lg bg-zinc-950 border border-zinc-900 flex items-center justify-between shadow"
              >
                <div className="flex items-center gap-3">
                  <FolderOpen className="w-4 h-4 text-zinc-400" />
                  <span className="text-xs font-semibold text-zinc-200">{c.category}</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400">
                  {c.count} items
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
