'use client';

import React, { useState, useEffect } from 'react';
import { Users, User } from 'lucide-react';

interface ArtistRecord {
  name: string;
  count: number;
}

export default function ArtistsPage() {
  const [artists, setArtists] = useState<ArtistRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchArtists() {
      try {
        const res = await fetch('/api/artworks?limit=1000&status=all');
        const data = await res.json();
        if (res.ok) {
          // Count occurrences
          const counts: { [key: string]: number } = {};
          data.artworks.forEach((art: any) => {
            const name = art.artist || 'Unknown Artist';
            counts[name] = (counts[name] || 0) + 1;
          });

          const list = Object.keys(counts).map((name) => ({
            name,
            count: counts[name],
          }));

          setArtists(list);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchArtists();
  }, []);

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300 flex items-center gap-2">
          <Users className="w-4 h-4 text-zinc-400" /> Curation Artists
        </h3>
        <p className="text-[10px] text-zinc-500 leading-relaxed max-w-xl">
          Track and manage visual artist identities established inside your database indexes.
        </p>

        {loading ? (
          <div className="py-12 text-center text-zinc-500 animate-pulse text-xs">
            Loading artists catalog...
          </div>
        ) : artists.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 text-xs">
            No artists registered yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            {artists.map((a) => (
              <div
                key={a.name}
                className="p-4 rounded-lg bg-zinc-950 border border-zinc-900 flex items-center justify-between shadow"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    <User className="w-4 h-4 text-zinc-400" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-200">{a.name}</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-400">
                  {a.count} works
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
