import { AppIcon } from './AppIcon';
import { useState, useRef, useCallback } from 'react';
import { api } from '../../services/api';
import { API_BASE_URL } from '../constants';
import { getErrorMessage } from '../utils/errors';

interface UploadedFile {
  fileUrl: string;
  fileName: string;
  size: number;
  mimeType: string;
}

interface FileDropZoneProps {
  onUploaded: (file: UploadedFile) => void;
  onClear?: () => void;
  currentFile?: { fileUrl?: string; fileName?: string } | null;
  accept?: string;
  maxSizeMB?: number;
  label?: string;
}

const ICON_MAP: Record<string, string> = {
  'application/pdf': '📄',
  'application/msword': '📝',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
  'application/vnd.ms-excel': '📊',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '📊',
  'application/vnd.ms-powerpoint': '📊',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '📊',
  'text/plain': '📃',
  'text/csv': '📊',
  'image/jpeg': '🖼️',
  'image/png': '🖼️',
  'image/gif': '🖼️',
  'image/webp': '🖼️',
  'application/zip': '🗜️',
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const FileDropZone = ({
  onUploaded,
  onClear,
  currentFile,
  maxSizeMB = 50,
  label = 'Drop a file here or click to browse',
}: FileDropZoneProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setError('');
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File too large. Max size is ${maxSizeMB}MB.`);
      return;
    }
    setUploading(true);
    try {
      const result = await api.upload.file(file);
      setUploaded(result);
      onUploaded(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed. Please try again.'));
    } finally {
      setUploading(false);
    }
  }, [maxSizeMB, onUploaded]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const clear = () => {
    setUploaded(null);
    setError('');
    onClear?.();
  };

  // Show already-uploaded file (from existing record)
  const displayFile = uploaded || (currentFile?.fileUrl ? {
    fileUrl: currentFile.fileUrl,
    fileName: currentFile.fileName || 'Uploaded file',
    size: 0,
    mimeType: '',
  } : null);

  if (displayFile) {
    const icon = ICON_MAP[displayFile.mimeType] || '📎';
    const previewUrl = new URL(displayFile.fileUrl, API_BASE_URL).toString();
    return (
      <div className="flex items-center gap-3 p-3 bg-green-50 border-2 border-green-300 rounded-xl">
        <span className="text-2xl"><AppIcon glyph={icon} /></span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-800 truncate">{displayFile.fileName}</p>
          {displayFile.size > 0 && (
            <p className="text-xs text-gray-500">{formatBytes(displayFile.size)}</p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a href={previewUrl} target="_blank" rel="noopener noreferrer"
            className="text-xs text-secondary hover:underline">Preview</a>
          <button onClick={clear}
            className="text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors">
            ✕ Remove
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !uploading && inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-secondary bg-secondary/5 scale-[1.01]'
            : 'border-gray-300 hover:border-secondary hover:bg-gray-50'
        } ${uploading ? 'pointer-events-none opacity-70' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={onInputChange}
          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.gif,.webp,.svg,.zip"
        />

        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-secondary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-600">Uploading...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className={`text-4xl transition-transform ${isDragging ? 'scale-125' : ''}`}>
              <AppIcon glyph={isDragging ? '📂' : '📁'} size="1.5em" />
            </div>
            <p className="text-sm font-medium text-gray-700">{label}</p>
            <p className="text-xs text-gray-400">
              PDF, Word, Excel, PowerPoint, Images, ZIP · Max {maxSizeMB}MB
            </p>
            <span className="mt-1 px-3 py-1 bg-secondary/10 text-secondary text-xs font-medium rounded-full">
              Browse files
            </span>
          </div>
        )}
      </div>
      {error && (
        <p className="mt-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {<AppIcon glyph="⚠️" />} {error}
        </p>
      )}
    </div>
  );
};
