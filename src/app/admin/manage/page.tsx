'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  Star,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Heart,
  X,
  AlertTriangle
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface Artwork {
  _id: string;
  title: string;
  slug: string;
  description: string;
  imageUrl: string;
  thumbnailUrl: string;
  category: string;
  artist: string;
  tags: string[];
  featured: boolean;
  status: 'draft' | 'published';
  views: number;
  likes: number;
  createdAt: string;
}

export default function ArtworkManagementPage() {
  const { success, error, info } = useToast();
  
  // Grid Curation Data State
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Filter States
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [artistFilter, setArtistFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [featuredFilter, setFeaturedFilter] = useState<string>('all');
  const [sortOption, setSortOption] = useState<string>('newest');

  // Metadata catalogs for filter dropdowns
  const [categoriesList, setCategoriesList] = useState<string[]>([]);
  const [artistsList, setArtistsList] = useState<string[]>([]);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Editing state
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editArtist, setEditArtist] = useState<string>('');
  const [editCategory, setEditCategory] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editTags, setEditTags] = useState<string>('');
  const [editFeatured, setEditFeatured] = useState<boolean>(false);
  const [editStatus, setEditStatus] = useState<'draft' | 'published'>('published');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Bulk operation states
  const [showBulkCategoryModal, setShowBulkCategoryModal] = useState<boolean>(false);
  const [bulkNewCategory, setBulkNewCategory] = useState<string>('');
  const [isBulkProcessing, setIsBulkProcessing] = useState<boolean>(false);

  // Fetch list of artworks
  const fetchArtworks = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '15',
        search: searchTerm,
        category: categoryFilter,
        artist: artistFilter,
        status: statusFilter,
        sort: sortOption
      });
      
      if (featuredFilter !== 'all') {
        queryParams.append('featured', featuredFilter);
      }

      const res = await fetch(`/api/artworks?${queryParams.toString()}`);
      const data = await res.json();
      
      if (res.ok) {
        setArtworks(data.artworks);
        setTotalCount(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (err) {
      console.error('Failed to fetch artworks:', err);
      error('Failed to fetch the artwork catalog.', 'API Error');
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, categoryFilter, artistFilter, statusFilter, featuredFilter, sortOption, error]);

  // Fetch filters catalog metadata (categories and artists)
  const fetchFilterCatalogs = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/stats');
      const data = await res.json();
      if (res.ok) {
        setCategoriesList(data.categoryDistribution.map((c: any) => c.category));
        
        // Fetch unique artists list for filters
        const artistsRes = await fetch('/api/artworks?limit=1000&status=all');
        const artistsData = await artistsRes.json();
        if (artistsRes.ok) {
          const uniqueArtists = Array.from(new Set(artistsData.artworks.map((a: any) => a.artist))) as string[];
          setArtistsList(uniqueArtists.filter(Boolean));
        }
      }
    } catch (err) {
      console.error('Failed to fetch filter catalogs:', err);
    }
  }, []);

  useEffect(() => {
    fetchArtworks();
  }, [fetchArtworks]);

  useEffect(() => {
    fetchFilterCatalogs();
  }, [fetchFilterCatalogs]);

  // Reset pagination when filters change
  const handleFilterChange = () => {
    setPage(1);
    setSelectedIds([]);
  };

  // Checkbox interactions
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(artworks.map((art) => art._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Open Edit Modal
  const openEditModal = (art: Artwork) => {
    setEditingArtwork(art);
    setEditTitle(art.title);
    setEditArtist(art.artist);
    setEditCategory(art.category);
    setEditDescription(art.description || '');
    setEditTags(art.tags ? art.tags.join(', ') : '');
    setEditFeatured(art.featured);
    setEditStatus(art.status);
  };

  // Handle PUT edit submission
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingArtwork) return;

    setIsSaving(true);
    try {
      const updatedFields = {
        title: editTitle,
        artist: editArtist,
        category: editCategory,
        description: editDescription,
        tags: editTags.split(',').map((t) => t.trim()).filter(Boolean),
        featured: editFeatured,
        status: editStatus
      };

      const res = await fetch(`/api/artworks/${editingArtwork._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields)
      });

      if (res.ok) {
        success(`Successfully updated metadata for "${editTitle}".`, 'Curation Saved');
        setEditingArtwork(null);
        fetchArtworks();
        fetchFilterCatalogs(); // Refresh catalogs
      } else {
        const data = await res.json();
        error(data.error || 'Failed to update artwork details.', 'Update Failed');
      }
    } catch (err: any) {
      error(err.message || 'An error occurred during save.', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle single DELETE
  const handleDeleteArtwork = async (id: string, title: string) => {
    const confirmDelete = window.confirm(
      `Are you absolutely sure you want to permanently delete "${title}"? This will erase the database index and remove the original, medium, and thumbnail images from local storage.`
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/artworks/${id}`, { method: 'DELETE' });
      if (res.ok) {
        success(`Artwork "${title}" and associated image files deleted successfully.`, 'Artwork Erased');
        fetchArtworks();
        setSelectedIds((prev) => prev.filter((item) => item !== id));
      } else {
        error('Failed to delete artwork.', 'Deletion Failed');
      }
    } catch (err: any) {
      error(err.message, 'Error');
    }
  };

  // Bulk Operations
  const handleBulkDelete = async () => {
    const confirmDelete = window.confirm(
      `CRITICAL ACTION WARNING: Are you absolutely sure you want to bulk delete ${selectedIds.length} artworks? This will permanently delete all selected items from the database and wipe all their multi-resolution files from local disk folders.`
    );
    if (!confirmDelete) return;

    setIsBulkProcessing(true);
    try {
      const res = await fetch('/api/admin/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk-delete',
          ids: selectedIds
        })
      });

      const data = await res.json();
      if (res.ok) {
        success(data.message, 'Bulk Deletion Complete');
        setSelectedIds([]);
        fetchArtworks();
        fetchFilterCatalogs();
      } else {
        error(data.error || 'Bulk deletion failed.', 'Bulk Operation Failed');
      }
    } catch (err: any) {
      error(err.message, 'Error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkCategoryUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkNewCategory.trim()) return;

    setIsBulkProcessing(true);
    try {
      const res = await fetch('/api/admin/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk-update-category',
          ids: selectedIds,
          category: bulkNewCategory
        })
      });

      const data = await res.json();
      if (res.ok) {
        success(data.message, 'Bulk Categorization Complete');
        setShowBulkCategoryModal(false);
        setBulkNewCategory('');
        setSelectedIds([]);
        fetchArtworks();
        fetchFilterCatalogs();
      } else {
        error(data.error || 'Bulk categorization failed.', 'Bulk Operation Failed');
      }
    } catch (err: any) {
      error(err.message, 'Error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkFeaturedUpdate = async (featuredState: boolean) => {
    setIsBulkProcessing(true);
    try {
      const res = await fetch('/api/admin/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk-update-featured',
          ids: selectedIds,
          featured: featuredState
        })
      });

      const data = await res.json();
      if (res.ok) {
        success(data.message, 'Bulk Curation Complete');
        setSelectedIds([]);
        fetchArtworks();
      } else {
        error(data.error || 'Bulk curation failed.', 'Bulk Operation Failed');
      }
    } catch (err: any) {
      error(err.message, 'Error');
    } finally {
      setIsBulkProcessing(false);
    }
  };

  return (
    <div className="space-y-6 animate-slide-in relative">
      {/* Filter and search bar layout */}
      <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Fuzzy Search bar */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                handleFilterChange();
              }}
              placeholder="Search by title, artist, tag..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-zinc-950/80 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
            />
          </div>

          {/* Quick Stats subtitle */}
          <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 shrink-0">
            Catalog: <span className="text-zinc-300">{totalCount} items indexed</span>
          </span>
        </div>

        {/* Detailed Horizontal Filter selectors */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-zinc-900/60">
          <div>
            <label className="block text-[8px] uppercase tracking-widest font-semibold text-zinc-500 mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                handleFilterChange();
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] text-zinc-300 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {categoriesList.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-widest font-semibold text-zinc-500 mb-1">
              Artist
            </label>
            <select
              value={artistFilter}
              onChange={(e) => {
                setArtistFilter(e.target.value);
                handleFilterChange();
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] text-zinc-300 focus:outline-none"
            >
              <option value="All">All Artists</option>
              {artistsList.map((art) => (
                <option key={art} value={art}>
                  {art}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-widest font-semibold text-zinc-500 mb-1">
              Publish Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                handleFilterChange();
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] text-zinc-300 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-widest font-semibold text-zinc-500 mb-1">
              Curation Flag
            </label>
            <select
              value={featuredFilter}
              onChange={(e) => {
                setFeaturedFilter(e.target.value);
                handleFilterChange();
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] text-zinc-300 focus:outline-none"
            >
              <option value="all">All Artworks</option>
              <option value="true">Featured Only</option>
              <option value="false">Standard Only</option>
            </select>
          </div>

          <div>
            <label className="block text-[8px] uppercase tracking-widest font-semibold text-zinc-500 mb-1">
              Sort Index
            </label>
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                handleFilterChange();
              }}
              className="w-full px-2 py-1.5 rounded bg-zinc-950/80 border border-zinc-800 text-[10px] text-zinc-300 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="views">Most Viewed</option>
              <option value="likes">Most Liked</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Table view */}
      <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-zinc-900 bg-zinc-950/40 text-zinc-500 font-bold text-[9px] tracking-widest uppercase">
                <th className="py-4 px-4 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={artworks.length > 0 && selectedIds.length === artworks.length}
                    onChange={handleSelectAll}
                    className="rounded bg-zinc-950 border border-zinc-800 w-4 h-4 cursor-pointer"
                  />
                </th>
                <th className="py-4 px-2 w-16">Thumbnail</th>
                <th className="py-4 px-4">Title</th>
                <th className="py-4 px-4">Category</th>
                <th className="py-4 px-4">Artist</th>
                <th className="py-4 px-4 text-center">Status</th>
                <th className="py-4 px-4 text-right">Views</th>
                <th className="py-4 px-4 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900/40">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={8} className="py-6 px-4 h-16 bg-zinc-950/10"></td>
                  </tr>
                ))
              ) : artworks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500 font-medium">
                    No artworks fit this filter criteria.
                  </td>
                </tr>
              ) : (
                artworks.map((art) => {
                  const isChecked = selectedIds.includes(art._id);
                  return (
                    <tr
                      key={art._id}
                      className={`hover:bg-zinc-900/20 transition-all ${
                        isChecked ? 'bg-zinc-900/10' : ''
                      }`}
                    >
                      <td className="py-3 px-4 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectRow(art._id)}
                          className="rounded bg-zinc-950 border border-zinc-800 w-4 h-4 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-2">
                        <div className="relative w-10 h-10 rounded bg-zinc-950 border border-zinc-800 overflow-hidden shrink-0 shadow-inner">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={art.thumbnailUrl}
                            alt={art.title}
                            className="object-cover w-full h-full"
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-zinc-200">
                        <div className="flex items-center gap-2">
                          <span className="truncate max-w-[150px] md:max-w-[220px]">{art.title}</span>
                          {art.featured && (
                            <span className="p-0.5 rounded bg-amber-950/30 text-amber-400 border border-amber-500/20" title="Featured Curation">
                              <Star className="w-3 h-3 fill-current" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-400 font-medium">
                        <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-900 text-[10px]">
                          {art.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-400 font-medium">{art.artist}</td>
                      <td className="py-3 px-4 text-center">
                        {art.status === 'published' ? (
                          <span className="inline-flex items-center gap-1 text-[9px] uppercase font-bold tracking-wider text-emerald-500 bg-emerald-950/10 px-2 py-0.5 rounded border border-emerald-500/10">
                            <CheckCircle2 className="w-3 h-3" /> Published
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[9px] uppercase font-bold tracking-wider text-zinc-500 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                            <XCircle className="w-3 h-3" /> Draft
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-zinc-300 font-mono font-medium">{art.views}</td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(art)}
                            title="Inspect & Edit Metadata"
                            className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 text-zinc-400 transition-all cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          
                          <button
                            onClick={() => handleDeleteArtwork(art._id, art.title)}
                            title="Permanently Delete Artwork"
                            className="p-1.5 rounded bg-zinc-900 border border-zinc-800 hover:border-rose-500/30 hover:bg-rose-950/20 hover:text-rose-400 text-zinc-400 transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Toolbar */}
        {totalPages > 1 && (
          <div className="h-14 bg-zinc-950/30 px-6 flex items-center justify-between border-t border-zinc-900">
            <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 px-3 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30 disabled:hover:bg-zinc-900 disabled:hover:text-zinc-400 disabled:cursor-not-allowed text-xs transition-colors cursor-pointer flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 px-3 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30 disabled:hover:bg-zinc-900 disabled:hover:text-zinc-400 disabled:cursor-not-allowed text-xs transition-colors cursor-pointer flex items-center gap-1"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Bulk Actions Toolbar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-zinc-950/90 border border-zinc-800 p-4 rounded-xl shadow-2xl flex items-center flex-wrap gap-4 max-w-2xl w-[90%] md:w-fit backdrop-blur-md animate-slide-in">
          <div className="shrink-0 pr-3 border-r border-zinc-900">
            <span className="text-[10px] uppercase tracking-wider font-bold text-zinc-400">Selected Selection</span>
            <h4 className="font-semibold text-zinc-100 text-sm mt-0.5">{selectedIds.length} items</h4>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleBulkFeaturedUpdate(true)}
              disabled={isBulkProcessing}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-amber-400 hover:text-amber-300 rounded border border-zinc-800 text-[10px] uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center gap-1"
            >
              <Star className="w-3.5 h-3.5 fill-current" /> Feature
            </button>
            
            <button
              onClick={() => handleBulkFeaturedUpdate(false)}
              disabled={isBulkProcessing}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded border border-zinc-800 text-[10px] uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center gap-1"
            >
              Unfeature
            </button>

            <button
              onClick={() => setShowBulkCategoryModal(true)}
              disabled={isBulkProcessing}
              className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-sky-400 hover:text-sky-300 rounded border border-zinc-800 text-[10px] uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center gap-1"
            >
              <Layers className="w-3.5 h-3.5" /> Set Category
            </button>

            <button
              onClick={handleBulkDelete}
              disabled={isBulkProcessing}
              className="px-3 py-1.5 bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 rounded border border-rose-500/20 text-[10px] uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Bulk Delete
            </button>
          </div>
        </div>
      )}

      {/* Inline Inspector Modal (Edit Dialog) */}
      {editingArtwork && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800/80 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative animate-slide-in">
            <button
              onClick={() => setEditingArtwork(null)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-6 border-b border-zinc-900 pb-3">
              <Sparkles className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">Curation inspector</h3>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                    Artist Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editArtist}
                    onChange={(e) => setEditArtist(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                  />
                </div>

                <div>
                  <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Curation Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                />
              </div>

              <div>
                <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Curator's Description
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600 resize-none"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                    Publish Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 mt-5 pl-2">
                  <input
                    id="editFeat"
                    type="checkbox"
                    checked={editFeatured}
                    onChange={(e) => setEditFeatured(e.target.checked)}
                    className="rounded bg-zinc-950 border border-zinc-800 text-zinc-200 w-4 h-4 cursor-pointer"
                  />
                  <label htmlFor="editFeat" className="text-[10px] uppercase font-bold text-zinc-400 cursor-pointer">
                    Feature Artwork
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-zinc-900">
                <button
                  type="button"
                  onClick={() => setEditingArtwork(null)}
                  className="px-4 py-2 rounded border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed rounded font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Category Assign Dialog */}
      {showBulkCategoryModal && (
        <div className="fixed inset-0 z-50 bg-zinc-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-sm shadow-2xl p-6 relative animate-slide-in">
            <button
              onClick={() => setShowBulkCategoryModal(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <Layers className="w-4 h-4 text-zinc-400" />
              <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">Set Batch Category</h3>
            </div>

            <p className="text-[10px] text-zinc-500 leading-relaxed mb-4">
              Assign a new category in bulk to all {selectedIds.length} selected artworks.
            </p>

            <form onSubmit={handleBulkCategoryUpdate} className="space-y-4">
              <div>
                <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={bulkNewCategory}
                  onChange={(e) => setBulkNewCategory(e.target.value)}
                  placeholder="e.g. Modernism"
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-zinc-600"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBulkCategoryModal(false)}
                  className="px-4 py-2 rounded border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isBulkProcessing || !bulkNewCategory.trim()}
                  className="px-5 py-2 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed rounded font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {isBulkProcessing ? 'Assigning...' : 'Assign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
