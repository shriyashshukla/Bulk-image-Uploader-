'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  UploadCloud,
  Image as ImageIcon,
  Tags,
  Users,
  BarChart3,
  Settings as SettingsIcon,
  Lock,
  Eye,
  LogOut,
  Palette
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';

const sidebarItems = [
  { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { name: 'Upload Artwork', path: '/admin/upload', icon: UploadCloud },
  { name: 'Manage Artwork', path: '/admin/manage', icon: ImageIcon },
  { name: 'Categories', path: '/admin/categories', icon: Tags },
  { name: 'Artists', path: '/admin/artists', icon: Users },
  { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  { name: 'Settings', path: '/admin/settings', icon: SettingsIcon },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { success, error } = useToast();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Demo-safe local storage authentication check
    const authStatus = localStorage.getItem('admin_authenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
    }
    setLoading(false);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'admin') {
      localStorage.setItem('admin_authenticated', 'true');
      setIsAuthenticated(true);
      success('Authorized as Administrator successfully.', 'Access Granted');
    } else {
      error('The password you entered is incorrect. Access Denied.', 'Verification Failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_authenticated');
    setIsAuthenticated(false);
    success('Logged out from Administrator panel.', 'Access Revoked');
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-950 text-zinc-100">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-t-2 border-r-2 border-zinc-500 animate-spin"></div>
          <p className="text-sm text-zinc-400">Verifying administrative credentials...</p>
        </div>
      </div>
    );
  }

  // Security Gate - Sleek, glassmorphic login gate
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-4 relative overflow-hidden">
        {/* High-end glow backdrops */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-zinc-800/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-zinc-900/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md p-8 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 backdrop-blur-xl shadow-2xl animate-slide-in"
        >
          <div className="flex flex-col items-center text-center mb-8">
            <div className="w-14 h-14 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4">
              <Lock className="w-6 h-6 text-zinc-300" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-100">Aura Administration</h1>
            <p className="text-xs text-zinc-400 mt-2 max-w-xs leading-relaxed">
              Enter administrative credentials to access uploaded collections, configure tags, and view metrics.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="pass" className="block text-[10px] uppercase tracking-wider font-semibold text-zinc-400 mb-2">
                Passcode
              </label>
              <input
                id="pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter 'admin' to unlock"
                className="w-full px-4 py-3 rounded-lg bg-zinc-950/80 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 text-sm transition-colors placeholder:text-zinc-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-zinc-100 text-zinc-900 hover:bg-zinc-200 font-medium text-sm transition-colors mt-2 cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-zinc-950/40"
            >
              Verify Credentials
            </button>
          </div>
          
          <div className="mt-8 text-center border-t border-zinc-900 pt-6">
            <Link
              href="/gallery"
              className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" /> Return to Public Art Gallery
            </Link>
          </div>
        </form>
      </div>
    );
  }

  // Curation panel navigation layout
  return (
    <div className="flex h-screen bg-zinc-950 overflow-hidden text-zinc-100">
      {/* Sidebar Curation Panel */}
      <aside className="w-64 shrink-0 border-r border-zinc-900 bg-zinc-950 flex flex-col justify-between p-6">
        <div>
          {/* Curation brand */}
          <div className="flex items-center gap-2.5 px-2 mb-8">
            <Palette className="w-6 h-6 text-zinc-100" />
            <span className="font-bold tracking-widest text-sm uppercase text-zinc-100">Aura Admin</span>
          </div>

          {/* Navigation link block */}
          <nav className="space-y-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-zinc-900 text-zinc-100 border border-zinc-800'
                      : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-zinc-100' : 'text-zinc-400'}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer session widgets */}
        <div className="border-t border-zinc-900 pt-6">
          <div className="flex items-center justify-between px-2 mb-4">
            <div className="flex flex-col">
              <span className="text-xs font-semibold text-zinc-300">Curation Session</span>
              <span className="text-[10px] text-emerald-400 flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Active status
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="End admin session"
              className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-100 transition-colors border border-zinc-800 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <Link
            href="/gallery"
            className="text-[10px] tracking-wider uppercase font-semibold text-zinc-500 hover:text-zinc-300 transition-colors flex items-center justify-center gap-1.5 w-full py-2 bg-zinc-900/30 rounded border border-dashed border-zinc-900"
          >
            <Eye className="w-3.5 h-3.5" /> Public Viewport
          </Link>
        </div>
      </aside>

      {/* Main scrolling viewport container */}
      <div className="flex-1 flex flex-col min-w-0 bg-zinc-950 overflow-hidden">
        {/* Curation header bar */}
        <header className="h-16 shrink-0 border-b border-zinc-900 px-8 flex items-center justify-between bg-zinc-950/60 backdrop-blur-md">
          <div>
            <h2 className="text-xs font-bold tracking-widest uppercase text-zinc-400">
              {sidebarItems.find((s) => s.path === pathname)?.name || 'Curation Panel'}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-[10px] tracking-wider uppercase font-semibold text-zinc-500">
            <span>Server Curation</span>
            <span className="w-1 h-1 rounded-full bg-zinc-700"></span>
            <span>v1.0.0</span>
          </div>
        </header>

        {/* Content container */}
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
