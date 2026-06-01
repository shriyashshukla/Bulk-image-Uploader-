'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  FolderOpen,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Play,
  RotateCcw,
  Check,
  AlertCircle,
  Image as ImageIcon
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface QueueItem {
  id: string;
  file: File;
  name: string;
  size: number;
  progress: number;
  status: 'queued' | 'uploading' | 'success' | 'failed';
  previewUrl?: string;
  error?: string;
}

export default function BulkUploadPanel() {
  const { success, error, info } = useToast();
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [folderMode, setFolderMode] = useState<boolean>(false);

  // Batch Metadata Preset Settings
  const [batchCategory, setBatchCategory] = useState<string>('Uncategorized');
  const [batchArtist, setBatchArtist] = useState<string>('Unknown Artist');
  const [batchTags, setBatchTags] = useState<string>('');
  const [batchFeatured, setBatchFeatured] = useState<boolean>(false);
  const [batchStatus, setBatchStatus] = useState<'draft' | 'published'>('published');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeUploadsCountRef = useRef<number>(0);
  const queueRef = useRef<QueueItem[]>([]);

  // Keep queueRef sync'd with queue state for the concurrent async loop
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Convert bytes to human readable string
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Add files to the queue
  const handleFilesAdded = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const newItems: QueueItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();
      
      const isExtensionValid = allowedExtensions.includes(ext);
      
      const id = Math.random().toString(36).substring(2, 9) + '_' + Date.now();
      
      let previewUrl = undefined;
      if (isExtensionValid) {
        try {
          previewUrl = URL.createObjectURL(file);
        } catch (e) {
          // ignore
        }
      }

      newItems.push({
        id,
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: isExtensionValid ? 'queued' : 'failed',
        previewUrl,
        error: isExtensionValid ? undefined : 'Unsupported format (Only JPG, JPEG, PNG, WEBP allowed)'
      });
    }

    setQueue((prev) => [...prev, ...newItems]);
    
    const validCount = newItems.filter(n => n.status === 'queued').length;
    const invalidCount = newItems.length - validCount;

    if (invalidCount > 0) {
      error(`Detected ${invalidCount} unsupported files (e.g. GIF/SVG). They have been flagged in red.`, 'Validation Warning');
    }
    
    if (validCount > 0) {
      success(`Added ${validCount} files to the curation queue. Click "Start Upload Pipeline" to begin.`, 'Queue Populated');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFilesAdded(e.target.files);
    // Reset input so user can add the same files again if needed
    e.target.value = '';
  };

  // Drag and drop handlers
  const [dragActive, setDragActive] = useState<boolean>(false);
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files) {
      handleFilesAdded(e.dataTransfer.files);
    }
  };

  // Clear queue
  const clearQueue = () => {
    if (isUploading) {
      info('Cannot clear queue while uploads are in progress.', 'Operation Blocked');
      return;
    }
    setQueue([]);
    success('Curation queue cleared successfully.', 'Queue Reset');
  };

  // Start concurrent uploads
  const startUploads = () => {
    const queuedItems = queue.filter(item => item.status === 'queued');
    if (queuedItems.length === 0) {
      error('No valid queued files available to upload.', 'Pipeline Empty');
      return;
    }

    setIsUploading(true);
    info('Initializing parallel batch workers (concurrency: 4)...', 'Uploads Injected');
    activeUploadsCountRef.current = 0;
    
    // Spawn up to 4 concurrent worker loops
    const maxConcurrency = Math.min(4, queuedItems.length);
    for (let i = 0; i < maxConcurrency; i++) {
      processNextItem();
    }
  };

  // Process next item in the queue
  const processNextItem = () => {
    // Find first queued item
    const currentQueue = queueRef.current;
    const nextItem = currentQueue.find(item => item.status === 'queued');

    if (!nextItem) {
      // If no queued items left and no active uploads, pipeline is fully complete!
      if (activeUploadsCountRef.current === 0) {
        setIsUploading(false);
        
        // Count successes
        const total = queueRef.current.length;
        const successes = queueRef.current.filter(i => i.status === 'success').length;
        const failures = total - successes;

        success(`All processes complete. Success: ${successes}, Failures: ${failures}`, 'Pipeline Complete');
        
        // Confetti celebration if any succeeded!
        if (successes > 0) {
          import('canvas-confetti').then((confetti) => {
            confetti.default({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
          });
        }
      }
      return;
    }

    // Set item status to uploading
    activeUploadsCountRef.current += 1;
    updateItemStatus(nextItem.id, 'uploading', 0);

    // Prepare FormData
    const formData = new FormData();
    formData.append('file', nextItem.file);
    formData.append('category', batchCategory);
    formData.append('artist', batchArtist);
    formData.append('tags', batchTags);
    formData.append('featured', batchFeatured ? 'true' : 'false');
    formData.append('status', batchStatus);

    // Use XMLHttpRequest for fine-grained upload progress
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/artworks', true);

    // Track upload progress
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        updateItemProgress(nextItem.id, percent);
      }
    };

    xhr.onload = () => {
      activeUploadsCountRef.current -= 1;
      
      if (xhr.status === 200 || xhr.status === 201) {
        updateItemStatus(nextItem.id, 'success', 100);
      } else {
        let errMessage = 'Server error occurred';
        try {
          const res = JSON.parse(xhr.responseText);
          errMessage = res.details ? `${res.error}: ${res.details}` : (res.error || errMessage);
        } catch {
          // ignore
        }
        updateItemStatus(nextItem.id, 'failed', undefined, errMessage);
      }
      
      // Immediately pick up next item in queue
      processNextItem();
    };

    xhr.onerror = () => {
      activeUploadsCountRef.current -= 1;
      updateItemStatus(nextItem.id, 'failed', undefined, 'Network error occurred');
      
      // Continue next item
      processNextItem();
    };

    xhr.send(formData);
  };

  // Helper updates
  const updateItemProgress = (id: string, progress: number) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, progress } : item))
    );
  };

  const updateItemStatus = (
    id: string,
    status: 'uploading' | 'success' | 'failed',
    progress?: number,
    error?: string
  ) => {
    setQueue((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updated = { ...item, status };
          if (progress !== undefined) updated.progress = progress;
          if (error !== undefined) updated.error = error;
          return updated;
        }
        return item;
      })
    );
  };

  // Re-inject failed uploads back into active workers queue
  const retryFailedUploads = () => {
    const currentQueue = queueRef.current;
    const failedItems = currentQueue.filter((item) => item.status === 'failed');
    
    if (failedItems.length === 0) {
      info('No failed uploads found to retry.', 'Queue Healthy');
      return;
    }

    info(`Re-injecting ${failedItems.length} failed uploads into workers queue...`, 'Retry Triggered');

    // Reset status of failed items in queue state with explicit types
    setQueue((prev) =>
      prev.map((item): QueueItem =>
        item.status === 'failed' ? { ...item, status: 'queued', progress: 0, error: undefined } : item
      )
    );

    // Mutate the ref elements in-place to avoid direct reassignment of queueRef.current
    currentQueue.forEach((item) => {
      if (item.status === 'failed') {
        item.status = 'queued';
        item.progress = 0;
        item.error = undefined;
      }
    });

    setIsUploading(true);

    // Spawn workers to process the retried items
    const maxConcurrency = Math.min(4, failedItems.length);
    for (let i = 0; i < maxConcurrency; i++) {
      processNextItem();
    }
  };

  // Highly optimized queue filtering for rendering to prevent browser freeze with 2000+ files
  const getVisibleQueue = () => {
    const active = queue.filter((item) => item.status === 'uploading');
    const failed = queue.filter((item) => item.status === 'failed');
    const successes = queue.filter((item) => item.status === 'success');
    const queued = queue.filter((item) => item.status === 'queued');

    // Only render last 12 successful items and next 12 queued items to keep DOM size tiny
    const visibleSuccesses = successes.slice(-12);
    const visibleQueued = queued.slice(0, 12);

    const items = [...active, ...failed, ...visibleSuccesses, ...visibleQueued];
    const hiddenCount = queue.length - items.length;

    return {
      items,
      hiddenCount,
    };
  };

  // Stats calculation
  const totalCount = queue.length;
  const successCount = queue.filter((item) => item.status === 'success').length;
  const failedCount = queue.filter((item) => item.status === 'failed').length;
  const uploadingCount = queue.filter((item) => item.status === 'uploading').length;
  const remainingCount = queue.filter((item) => item.status === 'queued').length;

  const overallProgress =
    totalCount === 0
      ? 0
      : Math.round(
          (queue.reduce((acc, curr) => acc + curr.progress, 0) / (totalCount * 100)) * 100
        );

  const visibleQueue = getVisibleQueue();

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Configuration presets & Dropzone */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Presets settings Panel */}
        <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-4 shadow-lg h-fit">
          <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-zinc-400" /> Batch presets
          </h3>
          <p className="text-[10px] text-zinc-500 leading-relaxed">
            These attributes will be automatically stamped on all files successfully processed in this upload queue.
          </p>
          
          <div className="space-y-3 pt-2">
            <div>
              <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                Batch Artist
              </label>
              <input
                type="text"
                value={batchArtist}
                onChange={(e) => setBatchArtist(e.target.value)}
                placeholder="e.g. Claude Monet"
                className="w-full px-3 py-2 rounded bg-zinc-950/80 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
              />
            </div>

            <div>
              <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                Batch Category
              </label>
              <input
                type="text"
                value={batchCategory}
                onChange={(e) => setBatchCategory(e.target.value)}
                placeholder="e.g. Impressionism"
                className="w-full px-3 py-2 rounded bg-zinc-950/80 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
              />
            </div>

            <div>
              <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                Batch Tags (Comma separated)
              </label>
              <input
                type="text"
                value={batchTags}
                onChange={(e) => setBatchTags(e.target.value)}
                placeholder="oil, sunset, canvas"
                className="w-full px-3 py-2 rounded bg-zinc-950/80 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[9px] uppercase tracking-wider font-semibold text-zinc-400 mb-1.5">
                  Publish Status
                </label>
                <select
                  value={batchStatus}
                  onChange={(e) => setBatchStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded bg-zinc-950/80 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-200"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div className="flex items-center gap-2 mt-5 pl-2">
                <input
                  id="feat"
                  type="checkbox"
                  checked={batchFeatured}
                  onChange={(e) => setBatchFeatured(e.target.checked)}
                  className="rounded bg-zinc-950 border border-zinc-800 text-zinc-200 focus:ring-0 focus:outline-none w-4 h-4 cursor-pointer"
                />
                <label htmlFor="feat" className="text-[10px] uppercase font-bold text-zinc-400 cursor-pointer">
                  Feature All
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Drag and Drop Container */}
        <div className="lg:col-span-2 flex flex-col justify-between rounded-xl border border-dashed border-zinc-800 bg-zinc-900/10 p-8 shadow-lg min-h-[300px]">
          {/* File selector input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            multiple
            {...(folderMode ? { webkitdirectory: 'true', directory: 'true' } as any : {})}
            className="hidden"
          />

          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`flex-1 flex flex-col items-center justify-center text-center p-6 rounded-lg transition-colors ${
              dragActive ? 'bg-zinc-900/40 border border-solid border-zinc-600' : ''
            }`}
          >
            <div className="w-14 h-14 rounded-full bg-zinc-950 border border-zinc-900 flex items-center justify-center mb-4">
              <UploadCloud className="w-6 h-6 text-zinc-400" />
            </div>
            
            <h3 className="text-sm font-semibold text-zinc-200">
              Drag & Drop Artwork Files Here
            </h3>
            
            <p className="text-[10px] text-zinc-500 max-w-xs leading-relaxed mt-2">
              Supports bulk folder processing or multi-selection of JPG, JPEG, PNG, and WEBP. GIFs and SVGs will be validation-rejected automatically.
            </p>

            <div className="flex gap-4 mt-6">
              <button
                onClick={triggerFileInput}
                className="px-4 py-2 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 rounded font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Select Files
              </button>
              
              <button
                onClick={() => {
                  setFolderMode(!folderMode);
                  info(`Toggled upload scope to ${!folderMode ? 'Folder Input (webkitdirectory)' : 'Multi-File selection'}.`, 'Input Swapped');
                }}
                className={`px-4 py-2 rounded font-semibold text-xs tracking-wider uppercase transition-colors cursor-pointer border ${
                  folderMode
                    ? 'bg-sky-950/20 text-sky-400 border-sky-500/20 hover:bg-sky-950/40'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
                }`}
              >
                Folder Mode: {folderMode ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Queue Progress Stats */}
      {queue.length > 0 && (
        <div className="rounded-xl border border-zinc-900 bg-zinc-900/10 p-6 space-y-6 shadow-lg animate-slide-in">
          {/* Progress Indicators Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-900 pb-4">
            <div className="space-y-1">
              <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-300">Curation queue</h3>
              <p className="text-[10px] text-zinc-500">
                Batch processing statistics and memory allocation states.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="flex flex-wrap items-center gap-4 text-[10px] uppercase font-bold tracking-wider text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-500" /> Queued: <span className="text-zinc-200">{remainingCount}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <UploadCloud className="w-3.5 h-3.5 text-sky-400" /> Uploading: <span className="text-sky-400">{uploadingCount}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Success: <span className="text-emerald-400">{successCount}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-400" /> Failed: <span className="text-rose-400">{failedCount}</span>
              </span>
              <span className="text-zinc-600">|</span>
              <span className="text-zinc-300">Total: {totalCount}</span>
            </div>
          </div>

          {/* Master Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-zinc-400">Pipeline Load Status</span>
              <span className="font-mono font-bold text-zinc-200">{overallProgress}%</span>
            </div>
            <div className="h-2.5 bg-zinc-950 rounded-full border border-zinc-900 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isUploading ? 'bg-gradient-to-r from-sky-500 to-indigo-500 animate-pulse' : 'bg-emerald-500'
                }`}
                style={{ width: `${overallProgress}%` }}
              ></div>
            </div>
          </div>

          {/* Actions toolbar */}
          <div className="flex flex-wrap gap-4">
            <button
              onClick={startUploads}
              disabled={isUploading || remainingCount === 0}
              className="px-6 py-2.5 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed rounded font-bold text-xs tracking-wider uppercase transition-all duration-200 shadow-md shadow-zinc-950/20 cursor-pointer flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" /> Start Upload Pipeline
            </button>
            
            {failedCount > 0 && (
              <button
                onClick={retryFailedUploads}
                disabled={isUploading}
                className="px-5 py-2.5 bg-rose-950/25 border border-rose-900/60 text-rose-400 hover:text-rose-200 hover:bg-rose-900/40 disabled:opacity-50 disabled:cursor-not-allowed rounded font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5 shadow-lg shadow-rose-950/10"
              >
                <RotateCcw className="w-3.5 h-3.5 animate-spin-reverse" /> Retry Failed Uploads
              </button>
            )}

            <button
              onClick={clearQueue}
              disabled={isUploading}
              className="px-5 py-2.5 bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900 disabled:border-zinc-900 disabled:text-zinc-600 disabled:cursor-not-allowed rounded font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5 ml-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Queue
            </button>
          </div>

          {/* Individual Queue Scrollbox */}
          <div className="max-h-[300px] overflow-y-auto border border-zinc-900/60 rounded-lg bg-zinc-950/50 divide-y divide-zinc-900">
            {visibleQueue.items.map((item) => (
              <div key={item.id} className="p-3 px-4 flex items-center justify-between gap-4 text-xs hover:bg-zinc-900/20 transition-colors">
                <div className="flex items-center gap-3 min-w-0 flex-1 pr-4">
                  {/* Image Thumbnail Preview */}
                  <div className="relative w-10 h-10 rounded bg-zinc-905 border border-zinc-800 shrink-0 overflow-hidden shadow-inner flex items-center justify-center">
                    {item.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="object-cover w-full h-full animate-fade-in"
                      />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-zinc-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="font-semibold text-zinc-200 truncate block max-w-[220px] md:max-w-[380px]">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-semibold font-mono">
                        {formatBytes(item.size)}
                      </span>
                    </div>
                    
                    {/* Status subtitle diagnostics */}
                    {item.status === 'failed' && (
                      <span className="text-[10px] text-rose-500 font-medium flex items-center gap-1 leading-normal">
                        <AlertCircle className="w-3 h-3 shrink-0" /> {item.error || 'Upload crashed'}
                      </span>
                    )}
                    {item.status === 'success' && (
                      <span className="text-[10px] text-emerald-500 font-medium flex items-center gap-0.5">
                        <Check className="w-3.5 h-3.5" /> Saved & indexed successfully
                      </span>
                    )}
                    {item.status === 'uploading' && (
                      <span className="text-[10px] text-sky-400 font-medium flex items-center gap-1 animate-pulse">
                        Processing resolutions...
                      </span>
                    )}
                    {item.status === 'queued' && (
                      <span className="text-[10px] text-zinc-500 font-medium">
                        Standing by in workers queue
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress bar / State icon */}
                <div className="w-36 shrink-0 flex items-center gap-3 justify-end">
                  {item.status === 'uploading' && (
                    <div className="w-24 bg-zinc-900 h-1.5 rounded-full overflow-hidden border border-zinc-800">
                      <div
                        className="bg-sky-500 h-full rounded-full transition-all duration-100"
                        style={{ width: `${item.progress}%` }}
                      ></div>
                    </div>
                  )}
                  
                  <div className="font-mono text-[10px] font-bold">
                    {item.status === 'uploading' && <span className="text-sky-400">{item.progress}%</span>}
                    {item.status === 'success' && <span className="text-emerald-500 flex items-center gap-0.5 uppercase tracking-wide">Ready</span>}
                    {item.status === 'failed' && <span className="text-rose-500 flex items-center gap-0.5 uppercase tracking-wide">Rejected</span>}
                    {item.status === 'queued' && <span className="text-zinc-500 uppercase tracking-wide">Queued</span>}
                  </div>
                </div>
              </div>
            ))}

            {visibleQueue.hiddenCount > 0 && (
              <div className="p-3 text-center text-[10px] text-zinc-500 font-semibold tracking-wider bg-zinc-950/80 border-t border-zinc-900">
                + {visibleQueue.hiddenCount} completed queue items hidden to maintain high-performance viewport
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

