export interface ImageDocument {
  _id: string;
  title: string;
  imageUrl: string;
  createdAt: string | Date;
}

export interface UploadQueueItem {
  id: string;
  file: File;
  name: string;
  size: number;
  progress: number;
  status: 'queued' | 'uploading' | 'success' | 'failed';
  error?: string;
  previewUrl: string;
}
