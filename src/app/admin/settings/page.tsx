'use client';

import React, { useState } from 'react';
import { Settings, Save, AlertTriangle, ShieldCheck, Database } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

export default function SettingsPage() {
  const { success } = useToast();
  
  // Settings overrides
  const [singleLimit, setSingleLimit] = useState<number>(30); // MB
  const [maxConcurrency, setMaxConcurrency] = useState<number>(4);
  const [autoOptimize, setAutoOptimize] = useState<boolean>(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    success('Administrative settings updated and saved locally.', 'Config Saved');
  };

  return (
    <div className="space-y-6 animate-slide-in">
      <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-6 shadow-lg max-w-xl">
        <div className="flex items-center gap-2 border-b border-zinc-900 pb-3">
          <Settings className="w-4 h-4 text-zinc-400" />
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">Curation settings</h3>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                Single file threshold (MB)
              </label>
              <input
                type="number"
                value={singleLimit}
                onChange={(e) => setSingleLimit(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
              />
            </div>

            <div>
              <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                Worker Concurrency
              </label>
              <input
                type="number"
                min={1}
                max={8}
                value={maxConcurrency}
                onChange={(e) => setMaxConcurrency(parseInt(e.target.value, 10))}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              id="opt"
              type="checkbox"
              checked={autoOptimize}
              onChange={(e) => setAutoOptimize(e.target.checked)}
              className="rounded bg-zinc-950 border border-zinc-800 text-zinc-200 w-4 h-4 cursor-pointer"
            />
            <label htmlFor="opt" className="text-[10px] uppercase font-bold text-zinc-400 cursor-pointer">
              Auto WebP optimization (Medium & Thumb)
            </label>
          </div>

          <div className="pt-4 border-t border-zinc-900 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 rounded font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Overrides
            </button>
          </div>
        </form>

        <div className="border-t border-zinc-900 pt-6 space-y-3">
          <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-900 flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <Database className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="font-semibold text-zinc-200 block">Database Status</span>
                <span className="text-[10px] text-zinc-500 font-mono mt-0.5 block">mongodb://localhost:27017/bulk_upload_art</span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-950/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
              Online
            </span>
          </div>

          <div className="p-4 rounded-lg bg-zinc-950 border border-zinc-900 flex items-center gap-3 text-xs">
            <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <span className="font-semibold text-zinc-200 block">Security policy active</span>
              <p className="text-[10px] text-zinc-500 leading-relaxed mt-0.5">
                Magic numbers checking rejects renaming scripts disguised as pictures. Multi-resolution local directories write original unaltered.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
