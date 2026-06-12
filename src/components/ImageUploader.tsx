'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  UploadCloud,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileImage,
  X,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { ImageDocument, UploadQueueItem } from '@/types/image';

export default function ImageUploader() {
  const [images, setImages] = useState<ImageDocument[]>([]);
  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Max 5MB
  const MAX_FILE_SIZE = 5 * 1024 * 1024;
  const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  const showError = useCallback((msg: string) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(null), 6000);
  }, []);

  const showSuccess = useCallback((msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 5000);
  }, []);

  const fetchImages = useCallback(async () => {
    try {
      const res = await fetch('/api/upload');
      const data = await res.json();
      if (data.success) {
        setImages(data.images);
      }
    } catch (err) {
      console.error('Failed to load gallery:', err);
      showError('Failed to fetch existing images from database.');
    }
  }, [showError]);

  // Load uploaded images from database on mount
  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  // Drag and Drop Handling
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

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addToQueue(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addToQueue(Array.from(e.target.files));
    }
  };

  // Add files to local processing queue
  const addToQueue = (files: File[]) => {
    const validItems: UploadQueueItem[] = [];

    files.forEach((file) => {
      // Validate Client-Side
      if (!ALLOWED_TYPES.includes(file.type)) {
        showError(`${file.name}: Invalid file format. Only JPG, JPEG, PNG, and WEBP allowed.`);
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        showError(`${file.name}: Exceeds maximum allowed size of 5 MB.`);
        return;
      }

      const item: UploadQueueItem = {
        id: Math.random().toString(36).substring(2, 9),
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: 'queued',
        previewUrl: URL.createObjectURL(file),
      };

      validItems.push(item);
    });

    if (validItems.length > 0) {
      setQueue((prev) => [...prev, ...validItems]);
    }
  };

  // Start direct concurrent uploads using fine-grained XMLHttpRequests
  const startUploadPipeline = async () => {
    const pendingItems = queue.filter((item) => item.status === 'queued');
    if (pendingItems.length === 0) return;

    pendingItems.forEach((item) => {
      uploadQueueItem(item);
    });
  };

  const uploadQueueItem = (item: UploadQueueItem) => {
    // Set status to uploading
    updateQueueItemStatus(item.id, { status: 'uploading', progress: 0 });

    const formData = new FormData();
    formData.append('files', item.file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);

    // Live Progress tracking
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        updateQueueItemStatus(item.id, { progress: percent });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const response = JSON.parse(xhr.responseText);
        if (response.success) {
          updateQueueItemStatus(item.id, { status: 'success', progress: 100 });
          showSuccess(`Successfully uploaded "${item.name}" directly to AWS S3.`);
          fetchImages(); // Refresh gallery
          
          // Clear successful item from queue after short delay
          setTimeout(() => {
            setQueue((prev) => prev.filter((i) => i.id !== item.id));
          }, 3000);
        } else {
          updateQueueItemStatus(item.id, {
            status: 'failed',
            error: response.error || 'Server rejected the file.',
          });
        }
      } else {
        updateQueueItemStatus(item.id, {
          status: 'failed',
          error: `HTTP Error ${xhr.status}: Failed to establish AWS connection.`,
        });
      }
    };

    xhr.onerror = () => {
      updateQueueItemStatus(item.id, {
        status: 'failed',
        error: 'Network connection failed.',
      });
    };

    xhr.send(formData);
  };

  const updateQueueItemStatus = (
    id: string,
    updates: Partial<Pick<UploadQueueItem, 'status' | 'progress' | 'error'>>
  ) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  // Remove individual queue card
  const removeFromQueue = (id: string) => {
    setQueue((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) {
        URL.revokeObjectURL(item.previewUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  };

  // Clear queue
  const clearQueue = () => {
    queue.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setQueue([]);
  };

  // Delete Image from MongoDB and AWS S3
  const deleteImage = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${title}" from S3 and MongoDB?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/upload?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (data.success) {
        showSuccess(`Deleted "${title}" successfully.`);
        fetchImages();
      } else {
        showError(data.error || 'Failed to delete S3 asset.');
      }
    } catch (err: any) {
      console.error('Delete action failure:', err);
      showError('Network error occurred during delete execution.');
    }
  };

  // Fire replace upload
  const triggerReplace = (id: string) => {
    setReplacingId(id);
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  };

  const handleReplaceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const id = replacingId;
    if (!id || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];

    // Client-side validations
    if (!ALLOWED_TYPES.includes(file.type)) {
      showError('Invalid replacement format. Only JPG, JPEG, PNG, and WEBP allowed.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showError('Replacement file exceeds maximum allowed size of 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('id', id);
    formData.append('file', file);

    try {
      const targetImage = images.find((img) => img._id === id);
      const originalTitle = targetImage?.title || 'image';
      
      showSuccess(`Replacing S3 asset for "${originalTitle}"...`);
      
      const res = await fetch('/api/upload', {
        method: 'PUT',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        showSuccess(`Successfully replaced image with "${file.name}".`);
        setReplacingId(null);
        fetchImages();
      } else {
        showError(data.error || 'Failed to replace S3 file.');
      }
    } catch (err) {
      console.error('Replace error:', err);
      showError('Network connection failed during replace execution.');
    }
  };

  // Helper for size display
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-zinc-950 text-zinc-100 min-h-screen font-sans">
      {/* Premium Gradient Title Header */}
      <div className="mb-10 text-center md:text-left">
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-teal-400 via-emerald-400 to-indigo-500 bg-clip-text text-transparent">
          AWS S3 Production Upload Center
        </h1>
        <p className="text-zinc-400 mt-2 text-sm max-w-2xl">
          Upload files directly to AWS S3 secure object server. Validate assets in real-time, monitor granular bandwidth progress, and manage live CDN databases.
        </p>
      </div>

      {/* Floating Alerts Container */}
      {(errorMessage || successMessage) && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-md animate-bounce-short">
          {errorMessage && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-950/80 border border-red-800 text-red-200 shadow-2xl backdrop-blur">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-semibold block mb-0.5">Operation Failure</span>
                {errorMessage}
              </div>
              <button onClick={() => setErrorMessage(null)} className="text-red-400 hover:text-red-200">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {successMessage && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 shadow-2xl backdrop-blur">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs">
                <span className="font-semibold block mb-0.5">Execution Success</span>
                {successMessage}
              </div>
              <button onClick={() => setSuccessMessage(null)} className="text-emerald-400 hover:text-emerald-200">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Upload Controls vs Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Drag/Drop and Queue (5 Cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Drag & Drop Input Zone */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 group overflow-hidden ${
              dragActive
                ? 'border-teal-400 bg-teal-950/15 shadow-lg shadow-teal-500/10'
                : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/30'
            }`}
          >
            {/* Visual Micro-Animation Gradients */}
            <div className="absolute inset-0 bg-gradient-to-tr from-teal-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

            <div className="p-4 rounded-full bg-zinc-900 border border-zinc-850 group-hover:scale-110 transition-transform duration-300 relative z-10">
              <UploadCloud className={`w-8 h-8 ${dragActive ? 'text-teal-400' : 'text-zinc-400'}`} />
            </div>

            <div className="mt-4 relative z-10">
              <span className="text-sm font-semibold block text-zinc-200">
                Drag and drop images here
              </span>
              <span className="text-xs text-zinc-500 block mt-1">
                or click to search computer
              </span>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-1.5 text-[9px] uppercase font-mono tracking-wider text-zinc-500 relative z-10">
              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850">jpg</span>
              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850">jpeg</span>
              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850">png</span>
              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850">webp</span>
              <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-850 text-teal-400">Max 5MB</span>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              multiple
              accept={ALLOWED_TYPES.join(',')}
              className="hidden"
            />
          </div>

          {/* Upload Queue Panel */}
          {queue.length > 0 && (
            <div className="bg-zinc-900/40 border border-zinc-900 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between border-b border-zinc-850 pb-4 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-teal-400"></span>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Curation Pipeline ({queue.length})
                  </h3>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={clearQueue}
                    className="text-[10px] text-zinc-500 hover:text-zinc-300 font-medium transition-colors"
                  >
                    Clear Queue
                  </button>
                </div>
              </div>

              {/* Queue List */}
              <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-900 border border-zinc-850 relative group"
                  >
                    {/* Thumbnail */}
                    <img
                      src={item.previewUrl}
                      alt={item.name}
                      className="w-12 h-12 object-cover rounded-lg bg-zinc-950 shrink-0"
                    />

                    {/* Progress details */}
                    <div className="flex-1 min-w-0 pr-6">
                      <span className="text-xs font-medium text-zinc-300 block truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-zinc-500 block mt-0.5">
                        {formatBytes(item.size)}
                      </span>

                      {/* Real-time XHR Progress Bar */}
                      {item.status === 'uploading' && (
                        <div className="mt-2 w-full bg-zinc-950 rounded-full h-1 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-teal-400 to-indigo-500 h-1 rounded-full transition-all duration-300"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      )}

                      {/* Display server failures */}
                      {item.status === 'failed' && (
                        <span className="text-[9px] text-red-400 font-medium mt-1 block truncate">
                          {item.error}
                        </span>
                      )}
                    </div>

                    {/* Actions and Status Overlay */}
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                      {item.status === 'queued' && (
                        <button
                          onClick={() => removeFromQueue(item.id)}
                          className="p-1 rounded bg-zinc-950 hover:bg-zinc-850 border border-zinc-850 text-zinc-400 hover:text-zinc-200 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {item.status === 'uploading' && (
                        <span className="text-[10px] font-semibold text-teal-400 font-mono">
                          {item.progress}%
                        </span>
                      )}

                      {item.status === 'success' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      )}

                      {item.status === 'failed' && (
                        <AlertTriangle className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Start Pipe Button */}
              <button
                onClick={startUploadPipeline}
                disabled={queue.filter((i) => i.status === 'queued').length === 0}
                className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-indigo-500 hover:from-teal-400 hover:to-indigo-400 text-zinc-950 hover:text-black font-semibold text-xs transition-all duration-200 shadow-lg shadow-teal-500/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Start S3 Upload Pipeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Gallery (7 Cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-zinc-900/20 border border-zinc-900 rounded-2xl p-6 min-h-[400px]">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-6">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-indigo-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-300">
                  Live S3 Object Storage Gallery
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-400">
                {images.length} Objects
              </span>
            </div>

            {images.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center text-zinc-500 h-[300px]">
                <FileImage className="w-12 h-12 text-zinc-800 stroke-[1.5] mb-3" />
                <span className="text-xs font-medium block">
                  No images uploaded to this bucket yet
                </span>
                <span className="text-[10px] mt-1 text-zinc-600 block">
                  Drop some files into the pipeline queue to populate the repository.
                </span>
              </div>
            ) : (
              /* Gallery Grid */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {images.map((image) => (
                  <div
                    key={image._id}
                    className="group flex flex-col rounded-xl bg-zinc-900/60 border border-zinc-900 hover:border-zinc-800 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden relative"
                  >
                    {/* S3 Image Preview */}
                    <div className="aspect-[4/3] bg-zinc-950 overflow-hidden relative">
                      <img
                        src={image.imageUrl}
                        alt={image.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>

                    {/* Meta Section */}
                    <div className="p-3.5 flex flex-col flex-1">
                      <span className="text-xs font-semibold text-zinc-200 truncate capitalize">
                        {image.title}
                      </span>

                      <div className="flex items-center gap-1.5 text-[9px] text-zinc-500 mt-2 font-mono">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>
                          {new Date(image.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      {/* Interactive S3 Action Buttons */}
                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-zinc-900">
                        {/* Replace Button */}
                        <button
                          onClick={() => triggerReplace(image._id)}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-zinc-950 border border-zinc-850 hover:bg-zinc-800 text-[10px] text-zinc-400 hover:text-zinc-200 transition-all font-medium cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Replace</span>
                        </button>

                        {/* Delete Button */}
                        <button
                          onClick={() => deleteImage(image._id, image.title)}
                          className="p-1.5 rounded-lg bg-red-950/20 hover:bg-red-950/60 border border-red-900/35 hover:border-red-900 text-red-400 hover:text-red-200 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hidden file input for Replace API triggers */}
      <input
        type="file"
        ref={replaceInputRef}
        onChange={handleReplaceUpload}
        accept={ALLOWED_TYPES.join(',')}
        className="hidden"
      />
    </div>
  );
}
