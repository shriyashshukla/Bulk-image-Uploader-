import Link from "next/link";
import { Palette, Eye, ShieldAlert, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-950 text-zinc-100 min-h-screen relative overflow-hidden p-6 font-sans">
      {/* Visual background glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-zinc-800/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[450px] h-[450px] bg-zinc-900/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>

      <main className="w-full max-w-xl text-center space-y-12 animate-slide-in">
        {/* Brand Logotype */}
        <div className="flex flex-col items-center space-y-4">
          <div className="w-16 h-16 rounded-full border border-zinc-800 bg-zinc-900/50 flex items-center justify-center shadow-lg">
            <Palette className="w-7 h-7 text-zinc-100" />
          </div>
          
          <div className="flex items-center gap-1.5 border border-zinc-900 bg-zinc-950 px-3 py-1 rounded-full text-[9px] tracking-widest uppercase font-bold text-zinc-500">
            <Sparkles className="w-3 h-3 text-zinc-500" /> Fine Arts Exhibition
          </div>
          
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-100 leading-none">
            AURA
          </h1>
          
          <p className="text-xs sm:text-sm text-zinc-400 max-w-sm leading-relaxed mt-2">
            A high-speed bulk image processing, curation index, and responsive public masonry art gallery.
          </p>
        </div>

        {/* Access Pathways */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Public Gallery Portal */}
          <Link
            href="/gallery"
            className="group p-6 rounded-2xl border border-zinc-900 bg-zinc-900/10 hover:border-zinc-800 hover:bg-zinc-900/20 text-left transition-all duration-300 flex flex-col justify-between h-44 shadow-lg cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-900 flex items-center justify-center group-hover:border-zinc-700 transition-colors">
              <Eye className="w-5 h-5 text-zinc-400 group-hover:text-zinc-200 transition-colors" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-200">Public Gallery</h3>
              <p className="text-[10px] text-zinc-500 mt-1 leading-normal">
                Browse all curated masterpieces in an infinite-scrolling Pinterest-style masonry grid.
              </p>
            </div>
          </Link>

          {/* Administrative Panel Portal */}
          <Link
            href="/admin"
            className="group p-6 rounded-2xl border border-zinc-900 bg-zinc-900/10 hover:border-zinc-800 hover:bg-zinc-900/20 text-left transition-all duration-300 flex flex-col justify-between h-44 shadow-lg cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-900 flex items-center justify-center group-hover:border-zinc-700 transition-colors">
              <ShieldAlert className="w-5 h-5 text-zinc-400 group-hover:text-zinc-200 transition-colors" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-zinc-200">Curator Suite</h3>
              <p className="text-[10px] text-zinc-500 mt-1 leading-normal">
                Upload hundreds of images concurrently, edit details, track disk storage, and manage catalogs.
              </p>
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}

