import React, { useState, useRef } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Trash2,
  RefreshCw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  X,
  Link as LinkIcon,
  Eye,
  Camera,
} from 'lucide-react';
import {
  uploadMediaPermanently,
  MediaUploadProgress,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';

interface CategoryImageUploaderProps {
  label?: string;
  subLabel?: string;
  imageUrl?: string;
  onChange: (url: string) => void;
  aspectRatio?: string;
  compact?: boolean;
}

export const CategoryImageUploader: React.FC<CategoryImageUploaderProps> = ({
  label = 'Category Image',
  subLabel = 'Upload a photo from your computer or phone',
  imageUrl,
  onChange,
  aspectRatio = 'aspect-[4/3]',
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<MediaUploadProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [tempUrl, setTempUrl] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  const maxSizeBytes = 25 * 1024 * 1024; // 25 MB

  const validateAndUploadFile = async (file: File) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    // Validate image format (supports mobile HEIC/gallery photos cleanly)
    if (!isImageFileCandidate(file)) {
      setErrorMessage(
        `Invalid file format ("${file.name}"). Please select an image file (JPG, PNG, WEBP, or HEIC).`
      );
      return;
    }

    // Validate image file size
    if (file.size > maxSizeBytes) {
      setErrorMessage(
        `File too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum allowed size is 25 MB.`
      );
      return;
    }

    setIsUploading(true);
    try {
      const permanentUrl = await uploadMediaPermanently(
        file,
        (p) => {
          setUploadProgress(p);
        },
        { entityType: 'category', profile: 'category' }
      );
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);

      onChange(permanentUrl);
      setSuccessMessage(
        optSummary
          ? `"${file.name}" saved! ${formatOptimizationNotice(optSummary)}`
          : `"${file.name}" uploaded & saved permanently to server storage!`
      );
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err: any) {
      console.error('Failed to upload category image from device:', err);
      setErrorMessage(
        err?.message || 'Failed to read or upload image from device. Please try another file.'
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (cameraInputRef.current) {
        cameraInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndUploadFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndUploadFile(file);
    }
  };

  const handleRemoveImage = () => {
    onChange('');
    setErrorMessage(null);
    setSuccessMessage('Image removed.');
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  const handleApplyUrl = () => {
    if (!tempUrl.trim()) return;
    onChange(tempUrl.trim());
    setTempUrl('');
    setShowUrlInput(false);
    setSuccessMessage('Image URL applied.');
    setTimeout(() => setSuccessMessage(null), 2000);
  };

  const hasImage = Boolean(imageUrl && imageUrl.trim() !== '');
  const isDeviceUpload =
    imageUrl?.startsWith('data:') ||
    imageUrl?.startsWith('/uploads/') ||
    imageUrl?.includes('firebasestorage.googleapis.com') ||
    imageUrl?.includes('roshis_atelier_media_db');

  if (compact) {
    return (
      <div className="space-y-1.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex items-center gap-3">
          {/* Compact Preview Thumbnail */}
          <div className="relative w-14 h-14 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden shrink-0 group">
            {hasImage ? (
              <>
                <img
                  src={imageUrl}
                  alt="Subcategory Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="absolute inset-0 bg-black/35 text-white opacity-100 lg:opacity-0 lg:group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                  title="View full preview"
                >
                  <Eye className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-stone-400">
                <ImageIcon className="w-5 h-5" />
              </div>
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-2xs flex items-center justify-center">
                <Loader2 className="w-4 h-4 text-[#C9AA72] animate-spin" />
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="py-1.5 px-3 bg-[#FCFAF7] hover:bg-[#211C1D] border border-[#C9AA72]/60 hover:border-[#C9AA72] text-stone-900 hover:text-white rounded-xl text-xs font-bold shadow-2xs transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Select image file from gallery or device"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C9AA72]" />
                    <span>Uploading...</span>
                  </>
                ) : hasImage ? (
                  <>
                    <RefreshCw className="w-3 h-3 text-[#B91C1C]" />
                    <span>Replace</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Gallery</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isUploading}
                className="py-1.5 px-2.5 bg-stone-900 hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Take photo with camera"
              >
                <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
                <span>Camera</span>
              </button>

              {hasImage && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isUploading}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-xl border border-red-200 transition-colors cursor-pointer"
                  title="Remove image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="py-1.5 px-2 text-stone-500 hover:text-stone-800 text-[11px] font-medium"
                title="Paste web URL instead"
              >
                <LinkIcon className="w-3 h-3 inline mr-1" />
                <span>URL</span>
              </button>
            </div>

            {isDeviceUpload && (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
                <HardDrive className="w-3 h-3" />
                <span>Saved to permanent storage</span>
              </span>
            )}
          </div>
        </div>

        {/* URL Input dropdown */}
        {showUrlInput && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 pt-1">
            <input
              type="url"
              placeholder="https://example.com/image.jpg"
              value={tempUrl}
              onChange={(e) => setTempUrl(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleApplyUrl}
                className="py-1.5 px-3 bg-stone-800 text-white text-xs font-semibold rounded-lg hover:bg-stone-900 flex-1 sm:flex-initial"
              >
                Set
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput(false)}
                className="p-1 text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="p-0.5 text-red-500">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Full Image Preview Modal */}
        {previewOpen && hasImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
            onClick={() => setPreviewOpen(false)}
          >
            <div className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden shadow-2xl p-2 border border-stone-300">
              <button
                onClick={() => setPreviewOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors z-10"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={imageUrl}
                alt="Enlarged Preview"
                className="w-full h-auto max-h-[80vh] object-contain rounded-xl"
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Full Category Image Uploader layout
  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-800">
            {label}
          </label>
          <p className="text-[11px] text-stone-500">{subLabel}</p>
        </div>

        {hasImage && (
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="text-xs text-[#B91C1C] hover:underline flex items-center gap-1 font-semibold shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        )}
      </div>

      {/* Main Image Frame & Drag-Drop Box */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-2xl border-2 transition-all overflow-hidden ${
          isDragging
            ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-2 ring-[#B91C1C]/30'
            : hasImage
            ? 'border-stone-300 bg-stone-50'
            : 'border-dashed border-stone-300 hover:border-[#C9AA72] bg-stone-50/60 hover:bg-white'
        }`}
      >
        {hasImage ? (
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4">
            {/* Live Image Preview */}
            <div
              className={`relative ${aspectRatio} w-32 sm:w-36 rounded-xl overflow-hidden bg-stone-200 border border-stone-300 shadow-xs shrink-0 group`}
            >
              <img
                src={imageUrl}
                alt="Category visual"
                className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-300"
              />
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="absolute inset-0 bg-black/35 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 text-white flex items-center justify-center transition-opacity cursor-pointer"
                title="Enlarge preview"
              >
                <Eye className="w-5 h-5" />
              </button>
            </div>

            {/* Info & Replace/Remove controls */}
            <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left w-full sm:w-auto">
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <span className="text-xs font-bold text-stone-800">Category Cover Photo</span>
                  {isDeviceUpload ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <HardDrive className="w-3 h-3 text-emerald-600" />
                      Cloud Storage
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-stone-200 text-stone-700">
                      Web URL
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-stone-500 mt-0.5 truncate max-w-sm">
                  {imageUrl?.startsWith('data:')
                    ? 'Saved permanently in Firebase Cloud & server storage'
                    : imageUrl || ''}
                </p>
              </div>

              {/* Action Buttons Row */}
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                {/* Replace Image Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="py-2 px-3.5 bg-[#FCFAF7] hover:bg-[#211C1D] text-stone-900 hover:text-white border border-[#C9AA72]/60 hover:border-[#C9AA72] rounded-xl text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Choose a replacement photo from gallery or device"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span>Gallery</span>
                </button>

                {/* Camera Capture Button */}
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isUploading}
                  className="py-2 px-3 bg-[#211C1D] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Take photo with mobile camera"
                >
                  <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Camera</span>
                </button>

                {/* Remove Image Button */}
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={isUploading}
                  className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Remove image"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-600" />
                  <span>Remove</span>
                </button>

                {/* Edit URL option */}
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="py-2 px-2.5 text-stone-600 hover:text-stone-900 text-xs font-medium cursor-pointer"
                >
                  <LinkIcon className="w-3.5 h-3.5 inline mr-1" />
                  <span>URL</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#C9AA72]/15 text-[#C9AA72] flex items-center justify-center mx-auto border border-[#C9AA72]/30">
              <Upload className="w-6 h-6 text-[#B91C1C]" />
            </div>

            <div>
              <h4 className="text-sm font-bold text-stone-800">
                Upload your category photo
              </h4>
              <p className="text-xs text-stone-500 mt-0.5">
                Supports JPG, PNG, WEBP, HEIC &amp; GIF up to 25MB
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              {/* Primary: Upload from Gallery */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="py-2.5 px-4 bg-[#211C1D] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#C9AA72]" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-4 h-4 text-[#C9AA72]" />
                    <span>Choose Photo</span>
                  </>
                )}
              </button>

              {/* Mobile Camera Button */}
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={isUploading}
                className="py-2.5 px-4 bg-[#B91C1C] hover:bg-[#881313] text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Camera className="w-4 h-4 text-[#C9AA72]" />
                <span>Take Photo</span>
              </button>

              {/* Alternative: Enter URL */}
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="py-2.5 px-4 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <LinkIcon className="w-3.5 h-3.5 text-stone-500" />
                <span>Paste URL</span>
              </button>
            </div>
          </div>
        )}

        {/* Upload Progress Overlay */}
        {isUploading && (
          <div className="p-3.5 bg-stone-900/95 text-white text-xs space-y-2 border-t border-stone-800 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-[#C9AA72] animate-spin shrink-0" />
                <span className="font-medium">{uploadProgress?.status || 'Uploading permanently to cloud storage...'}</span>
              </div>
              <span className="font-mono text-xs text-[#C9AA72] font-bold">
                {uploadProgress?.percentage || 0}%
              </span>
            </div>
            {/* Visual animated progress bar */}
            <div className="w-full bg-stone-700 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#C9AA72] to-amber-300 h-full transition-all duration-300 ease-out"
                style={{ width: `${Math.max(5, uploadProgress?.percentage || 0)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Manual URL Input Field (Collapsible) */}
      {showUrlInput && (
        <div className="p-3 bg-white rounded-xl border border-stone-300 shadow-2xs space-y-2 animate-in fade-in">
          <label className="block text-[11px] font-bold text-stone-700 uppercase">
            Image Web URL
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="url"
              placeholder="https://images.unsplash.com/photo-..."
              value={tempUrl}
              onChange={(e) => setTempUrl(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs focus:outline-none focus:border-[#B91C1C]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleApplyUrl}
                className="py-2 px-4 bg-stone-900 hover:bg-[#B91C1C] text-white text-xs font-bold rounded-lg transition-colors cursor-pointer flex-1 sm:flex-initial"
              >
                Apply
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput(false)}
                className="p-2 text-stone-400 hover:text-stone-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Error Message Alert */}
      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start justify-between gap-2 animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="p-0.5 text-red-500 hover:text-red-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Full Image Preview Modal */}
      {previewOpen && hasImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="relative max-w-xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl p-3 border border-stone-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-200">
              <span className="font-serif font-bold text-stone-900 text-sm">{label} Preview</span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={imageUrl}
              alt="Category full preview"
              className="w-full h-auto max-h-[75vh] object-contain rounded-xl bg-stone-100"
            />
          </div>
        </div>
      )}
    </div>
  );
};
