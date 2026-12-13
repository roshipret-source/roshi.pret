import React, { useState, useRef } from 'react';
import {
  Upload,
  UploadCloud,
  Image as ImageIcon,
  Film,
  Trash2,
  RefreshCw,
  Plus,
  Star,
  CheckCircle2,
  AlertCircle,
  Play,
  FileVideo,
  X,
  HardDrive,
  ShieldCheck,
  Loader2,
  Camera,
  Video,
  Eye,
} from 'lucide-react';
import {
  uploadMediaPermanently,
  MediaUploadProgress,
  validateVideoDuration,
  isImageFileCandidate,
  isVideoFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';

interface DeviceMediaUploaderProps {
  images: string[];
  onImagesChange: (newImages: string[]) => void;
  videos: string[];
  onVideosChange: (newVideos: string[]) => void;
  maxImages?: number;
  maxVideos?: number;
  slotLabel?: string;
}

export const DeviceMediaUploader: React.FC<DeviceMediaUploaderProps> = ({
  images,
  onImagesChange,
  videos,
  onVideosChange,
  maxImages = 20,
  maxVideos = 5,
  slotLabel,
}) => {
  // Input refs for batch selection (Gallery & Mobile Camera)
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraImageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const cameraVideoInputRef = useRef<HTMLInputElement>(null);

  // Input refs for replacing individual items
  const replaceImageInputRef = useRef<HTMLInputElement>(null);
  const replaceVideoInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetIdx, setReplaceTargetIdx] = useState<number | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // URL input states
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');

  // Drag and drop state
  const [isDragging, setIsDragging] = useState(false);

  // Upload progress state
  const [isUploading, setIsUploading] = useState(false);
  const [currentProgress, setCurrentProgress] = useState<MediaUploadProgress | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);

  // Handle batch image selection from device
  const handleImagesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files).filter((f) => isImageFileCandidate(f));
    if (fileList.length === 0) {
      setUploadError('Please select valid image files (JPG, PNG, WEBP, HEIC) only.');
      return;
    }

    const availableSlots = maxImages - images.length;
    if (availableSlots <= 0) {
      setUploadError(`Maximum limit of ${maxImages} photos reached.`);
      return;
    }

    const filesToUpload = fileList.slice(0, availableSlots);
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccessMsg(null);

    const newlyUploaded: string[] = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      try {
        const url = await uploadMediaPermanently(
          file,
          (p) => {
            setCurrentProgress({
              fileName: `[${i + 1}/${filesToUpload.length}] ${p.fileName}`,
              percentage: p.percentage,
              status: p.status,
              optimization: p.optimization,
            });
          },
          { entityType: 'product', profile: 'product' }
        );
        newlyUploaded.push(url);
      } catch (err: any) {
        console.error('Failed to upload image:', file.name, err);
        setUploadError(`Error uploading "${file.name}": ${err.message}`);
      }
    }

    if (newlyUploaded.length > 0) {
      onImagesChange([...images, ...newlyUploaded]);
      const lastSummary = getOptimizationSummaryForUrl(newlyUploaded[newlyUploaded.length - 1]);
      const summaryDetail =
        newlyUploaded.length === 1 && lastSummary
          ? ` (${formatOptimizationNotice(lastSummary)})`
          : ' (auto-optimized to WebP)';
      setUploadSuccessMsg(
        `${newlyUploaded.length} photo(s) uploaded & saved permanently${summaryDetail}!`
      );
      setTimeout(() => setUploadSuccessMsg(null), 5000);
    }

    setIsUploading(false);
    setCurrentProgress(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (cameraImageInputRef.current) cameraImageInputRef.current.value = '';
  };

  // Handle batch video selection from device
  const handleVideosSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files).filter((f) => isVideoFileCandidate(f));
    if (fileList.length === 0) {
      setUploadError('Please select valid video files (MP4, WEBM, MOV, 3GP, MKV) only.');
      return;
    }

    const availableSlots = maxVideos - videos.length;
    if (availableSlots <= 0) {
      setUploadError(`Maximum limit of ${maxVideos} videos reached.`);
      return;
    }

    const filesToUpload = fileList.slice(0, availableSlots);
    setIsUploading(true);
    setUploadError(null);
    setUploadSuccessMsg(null);

    // Enforce 90-second maximum duration validation
    for (const f of filesToUpload) {
      try {
        await validateVideoDuration(f, 90);
      } catch (durErr: any) {
        setUploadError(durErr.message || `Video "${f.name}" exceeds 90-second maximum limit.`);
        setIsUploading(false);
        setCurrentProgress(null);
        if (videoInputRef.current) videoInputRef.current.value = '';
        return;
      }
    }

    const newlyUploaded: string[] = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      try {
        const url = await uploadMediaPermanently(file, (p) => {
          setCurrentProgress({
            fileName: `[${i + 1}/${filesToUpload.length}] ${p.fileName}`,
            percentage: p.percentage,
            status: p.status,
          });
        });
        newlyUploaded.push(url);
      } catch (err: any) {
        console.error('Failed to upload video:', file.name, err);
        setUploadError(`Error uploading video "${file.name}": ${err.message}`);
      }
    }

    if (newlyUploaded.length > 0) {
      onVideosChange([...videos, ...newlyUploaded]);
      setUploadSuccessMsg(`${newlyUploaded.length} video(s) (under 90s) permanently saved from device to server!`);
      setTimeout(() => setUploadSuccessMsg(null), 4000);
    }

    setIsUploading(false);
    setCurrentProgress(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
    if (cameraVideoInputRef.current) cameraVideoInputRef.current.value = '';
  };

  // Handle replacing an individual image
  const triggerReplaceImage = (idx: number) => {
    setReplaceTargetIdx(idx);
    replaceImageInputRef.current?.click();
  };

  const handleImageReplaced = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replaceTargetIdx === null) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const newUrl = await uploadMediaPermanently(
        file,
        (p) => {
          setCurrentProgress({
            fileName: `Replacing: ${p.fileName}`,
            percentage: p.percentage,
            status: p.status,
            optimization: p.optimization,
          });
        },
        { entityType: 'product', profile: 'product' }
      );

      const updated = [...images];
      updated[replaceTargetIdx] = newUrl;
      onImagesChange(updated);
      const optSummary = getOptimizationSummaryForUrl(newUrl);
      setUploadSuccessMsg(
        optSummary
          ? `Photo replaced & saved permanently! ${formatOptimizationNotice(optSummary)}`
          : 'Photo successfully replaced and saved permanently to server!'
      );
      setTimeout(() => setUploadSuccessMsg(null), 5000);
    } catch (err: any) {
      setUploadError(`Error replacing photo: ${err.message}`);
    } finally {
      setIsUploading(false);
      setCurrentProgress(null);
      setReplaceTargetIdx(null);
      if (replaceImageInputRef.current) replaceImageInputRef.current.value = '';
    }
  };

  // Handle replacing an individual video
  const triggerReplaceVideo = (idx: number) => {
    setReplaceTargetIdx(idx);
    replaceVideoInputRef.current?.click();
  };

  const handleVideoReplaced = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replaceTargetIdx === null) return;

    setIsUploading(true);
    setUploadError(null);

    try {
      const newUrl = await uploadMediaPermanently(file, (p) => {
        setCurrentProgress({
          fileName: `Replacing Video: ${p.fileName}`,
          percentage: p.percentage,
          status: p.status,
        });
      });

      const updated = [...videos];
      updated[replaceTargetIdx] = newUrl;
      onVideosChange(updated);
      setUploadSuccessMsg('Video successfully replaced from device!');
      setTimeout(() => setUploadSuccessMsg(null), 3000);
    } catch (err: any) {
      setUploadError(`Error replacing video: ${err.message}`);
    } finally {
      setIsUploading(false);
      setCurrentProgress(null);
      setReplaceTargetIdx(null);
      if (replaceVideoInputRef.current) replaceVideoInputRef.current.value = '';
    }
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length === 0) return;

    const imageFiles = droppedFiles.filter((f) => f.type.startsWith('image/'));
    const videoFiles = droppedFiles.filter((f) => f.type.startsWith('video/'));

    if (imageFiles.length === 0 && videoFiles.length === 0) {
      setUploadError('Dropped files must be valid image or video formats.');
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    const newImgs: string[] = [];
    const newVids: string[] = [];

    // Process dropped images
    const availImgs = maxImages - images.length;
    for (const file of imageFiles.slice(0, availImgs)) {
      try {
        const url = await uploadMediaPermanently(
          file,
          (p) => {
            setCurrentProgress(p);
          },
          { entityType: 'product', profile: 'product' }
        );
        newImgs.push(url);
      } catch (err: any) {
        console.error('Drop upload error:', err);
      }
    }

    // Process dropped videos
    const availVids = maxVideos - videos.length;
    for (const file of videoFiles.slice(0, availVids)) {
      try {
        const url = await uploadMediaPermanently(file, (p) => {
          setCurrentProgress(p);
        });
        newVids.push(url);
      } catch (err: any) {
        console.error('Drop video upload error:', err);
      }
    }

    if (newImgs.length > 0) onImagesChange([...images, ...newImgs]);
    if (newVids.length > 0) onVideosChange([...videos, ...newVids]);

    setIsUploading(false);
    setCurrentProgress(null);
    setUploadSuccessMsg('Device files successfully uploaded and saved permanently to server!');
    setTimeout(() => setUploadSuccessMsg(null), 3000);
  };

  // Remove handlers
  const handleRemoveImage = (idx: number) => {
    onImagesChange(images.filter((_, i) => i !== idx));
  };

  const handleRemoveVideo = (idx: number) => {
    onVideosChange(videos.filter((_, i) => i !== idx));
  };

  // Set as Main Photo (move to index 0)
  const handleMakeMainPhoto = (idx: number) => {
    if (idx === 0) return;
    const target = images[idx];
    const rest = images.filter((_, i) => i !== idx);
    onImagesChange([target, ...rest]);
  };

  // URL fallback handlers
  const handleAddImageUrl = async () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    if (images.length >= maxImages) {
      setUploadError(`Maximum limit of ${maxImages} photos reached.`);
      return;
    }
    if (trimmed.startsWith('data:')) {
      try {
        setIsUploading(true);
        const permUrl = await uploadMediaPermanently(trimmed);
        onImagesChange([...images, permUrl]);
        setNewImageUrl('');
        setUploadSuccessMsg('Photo saved permanently to server storage!');
        setTimeout(() => setUploadSuccessMsg(null), 3000);
      } catch (e: any) {
        setUploadError(`Failed to save image: ${e.message}`);
      } finally {
        setIsUploading(false);
      }
    } else {
      onImagesChange([...images, trimmed]);
      setNewImageUrl('');
    }
  };

  const handleAddVideoUrl = () => {
    if (!newVideoUrl.trim()) return;
    if (videos.length >= maxVideos) {
      setUploadError(`Maximum limit of ${maxVideos} videos reached.`);
      return;
    }
    onVideosChange([...videos, newVideoUrl.trim()]);
    setNewVideoUrl('');
  };

  return (
    <div className="space-y-6">
      {/* Hidden file inputs (Gallery & Mobile Camera) */}
      <input
        type="file"
        ref={imageInputRef}
        onChange={handleImagesSelected}
        multiple
        accept="image/*"
        className="hidden"
      />
      <input
        type="file"
        ref={cameraImageInputRef}
        onChange={handleImagesSelected}
        accept="image/*"
        capture="environment"
        className="hidden"
      />
      <input
        type="file"
        ref={videoInputRef}
        onChange={handleVideosSelected}
        multiple
        accept="video/*"
        className="hidden"
      />
      <input
        type="file"
        ref={cameraVideoInputRef}
        onChange={handleVideosSelected}
        accept="video/*"
        capture="environment"
        className="hidden"
      />
      <input
        type="file"
        ref={replaceImageInputRef}
        onChange={handleImageReplaced}
        accept="image/*"
        className="hidden"
      />
      <input
        type="file"
        ref={replaceVideoInputRef}
        onChange={handleVideoReplaced}
        accept="video/*"
        className="hidden"
      />

      {/* Storage Architecture Info Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-stone-100 border border-stone-200 rounded-xl text-xs text-stone-700">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-[#B91C1C] shrink-0" />
          <span>
            <strong>Permanent Cloud &amp; Server Storage Active:</strong> Photos &amp; videos uploaded from your phone gallery, mobile camera, or computer sync permanently to Firebase Cloud Storage &amp; Firestore across all devices.
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Cloud Persistent</span>
        </span>
      </div>

      {/* Upload Progress Notification */}
      {isUploading && currentProgress && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 shadow-xs animate-in fade-in">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-stone-800 flex items-center gap-1.5 truncate mr-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#B91C1C]" />
              <span className="truncate">{currentProgress.status}</span>
            </span>
            <span className="font-mono font-bold text-[#B91C1C]">{currentProgress.percentage}%</span>
          </div>
          {/* Progress bar */}
          <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-600 to-[#B91C1C] transition-all duration-300 rounded-full"
              style={{ width: `${currentProgress.percentage}%` }}
            />
          </div>
          <p className="text-[11px] text-stone-500 font-mono truncate">{currentProgress.fileName}</p>
        </div>
      )}

      {/* Error Banner */}
      {uploadError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="p-1 hover:bg-red-100 rounded text-red-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Success Banner */}
      {uploadSuccessMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{uploadSuccessMsg}</span>
        </div>
      )}

      {/* Drag & Drop Unified Device Upload Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`p-6 border-2 border-dashed rounded-2xl text-center transition-all ${
          isDragging
            ? 'border-[#B91C1C] bg-red-50/60 scale-[1.01]'
            : 'border-stone-300 bg-stone-50 hover:bg-stone-100/70 hover:border-stone-400'
        }`}
      >
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-red-100/80 text-[#B91C1C] flex items-center justify-center">
            <UploadCloud className="w-6 h-6" />
          </div>

          <div>
            <h4 className="text-sm font-bold text-stone-900">
              Upload Media from Device Memory
            </h4>
            <p className="text-xs text-stone-500 mt-1">
              Select multiple photos and videos directly from your computer, phone gallery, or camera storage.
            </p>
          </div>

          {/* Action Buttons for Device Upload (Gallery + Camera for Photos & Videos) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isUploading || images.length >= maxImages}
              className="min-h-[42px] px-4 py-2 bg-[#B91C1C] hover:bg-red-700 disabled:bg-stone-300 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span>Photos from Gallery</span>
              <span className="text-[10px] opacity-80 font-mono">({images.length}/{maxImages})</span>
            </button>

            <button
              type="button"
              onClick={() => cameraImageInputRef.current?.click()}
              disabled={isUploading || images.length >= maxImages}
              className="min-h-[42px] px-4 py-2 bg-[#211C1D] hover:bg-stone-800 disabled:bg-stone-300 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <Camera className="w-4 h-4 text-[#C9AA72] shrink-0" />
              <span>Take Photo (Camera)</span>
            </button>

            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={isUploading || videos.length >= maxVideos}
              className="min-h-[42px] px-4 py-2 bg-purple-700 hover:bg-purple-800 disabled:bg-stone-300 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <Film className="w-4 h-4 shrink-0" />
              <span>Videos from Gallery</span>
              <span className="text-[10px] opacity-80 font-mono">({videos.length}/{maxVideos})</span>
            </button>

            <button
              type="button"
              onClick={() => cameraVideoInputRef.current?.click()}
              disabled={isUploading || videos.length >= maxVideos}
              className="min-h-[42px] px-4 py-2 bg-purple-900 hover:bg-purple-950 disabled:bg-stone-300 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <Video className="w-4 h-4 text-purple-200 shrink-0" />
              <span>Record Video (Camera)</span>
            </button>
          </div>

          <p className="text-[11px] text-stone-400">
            Tap any option above on phone, or drag &amp; drop files on desktop
          </p>
        </div>
      </div>

      {/* SECTION 1: PRODUCT PHOTOS GALLERY */}
      <div className="space-y-3 bg-stone-50 p-4 sm:p-5 rounded-2xl border border-stone-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#B91C1C]" />
            <h4 className="font-serif font-bold text-sm text-stone-900">
              Product Photos ({images.length}/{maxImages})
            </h4>
          </div>
          <span className="text-[11px] text-stone-500">
            First photo serves as the primary storefront thumbnail
          </span>
        </div>

        {/* Photos Preview Grid */}
        {images.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {images.map((imgUrl, idx) => (
              <div
                key={idx}
                className="relative aspect-[3/4] rounded-xl overflow-hidden border-2 border-stone-300 bg-white group shadow-2xs"
              >
                <img
                  src={imgUrl}
                  alt={`Product photo ${idx + 1}`}
                  className="w-full h-full object-cover cursor-pointer"
                  onClick={() => setPreviewImageUrl(imgUrl)}
                />

                {/* Badge if Main Photo */}
                {idx === 0 ? (
                  <span className="absolute top-1.5 left-1.5 bg-black/80 text-white text-[9px] font-bold px-2 py-0.5 rounded shadow">
                    ★ Main Photo
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleMakeMainPhoto(idx)}
                    className="absolute top-1.5 left-1.5 bg-white/95 hover:bg-white text-stone-800 text-[9px] font-semibold px-2 py-1 rounded shadow opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Make this the primary display photo"
                  >
                    Make Main
                  </button>
                )}

                {/* Action Buttons Overlay (Preview, Replace, Remove) */}
                <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPreviewImageUrl(imgUrl)}
                    className="p-1.5 bg-white/95 hover:bg-white text-stone-800 rounded-md shadow-xs transition-all cursor-pointer"
                    title="Preview Photo"
                  >
                    <Eye className="w-3.5 h-3.5 text-stone-700" />
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerReplaceImage(idx)}
                    className="p-1.5 bg-white/95 hover:bg-white text-stone-800 rounded-md shadow-xs transition-all cursor-pointer"
                    title="Replace with new photo from device"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-stone-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemoveImage(idx)}
                    className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md shadow-xs transition-all cursor-pointer"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Index Indicator */}
                <span className="absolute bottom-1.5 right-1.5 bg-black/70 text-white text-[9px] font-mono px-1.5 py-0.5 rounded">
                  #{idx + 1}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 border border-stone-200 bg-white rounded-xl text-center text-xs text-stone-400">
            No photos added yet. Tap &quot;Photos from Gallery&quot; or &quot;Take Photo&quot; above to upload.
          </div>
        )}

        {/* Alternative: Paste Image URL */}
        <div className="pt-2 border-t border-stone-200">
          <label className="block text-[11px] font-medium text-stone-500 mb-1">
            Or paste external image URL (optional):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-[#B91C1C]"
            />
            <button
              type="button"
              onClick={handleAddImageUrl}
              disabled={!newImageUrl.trim() || images.length >= maxImages}
              className="py-2 px-3.5 bg-stone-800 hover:bg-[#B91C1C] disabled:bg-stone-300 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add URL</span>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 2: PRODUCT VIDEOS GALLERY */}
      <div className="space-y-3 bg-stone-50 p-4 sm:p-5 rounded-2xl border border-stone-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-purple-700" />
            <h4 className="font-serif font-bold text-sm text-stone-900">
              Product Videos ({videos.length}/{maxVideos})
            </h4>
          </div>
          <span className="text-[11px] text-stone-500">
            MP4, WebM or MOV (Up to 30MB per video)
          </span>
        </div>

        {/* Videos Preview Grid */}
        {videos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {videos.map((vidUrl, idx) => (
              <div
                key={idx}
                className="p-3 bg-white border border-stone-200 rounded-xl space-y-2 shadow-2xs"
              >
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden group">
                  <video
                    src={vidUrl}
                    controls
                    preload="metadata"
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute top-2 right-2 flex items-center gap-1 z-10 pointer-events-auto">
                    {/* Replace Video Button */}
                    <button
                      type="button"
                      onClick={() => triggerReplaceVideo(idx)}
                      className="p-1 bg-white/90 hover:bg-white text-stone-800 rounded shadow cursor-pointer"
                      title="Replace with new video from device"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-stone-700" />
                    </button>

                    {/* Remove Video Button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveVideo(idx)}
                      className="p-1 bg-red-600 hover:bg-red-700 text-white rounded shadow cursor-pointer"
                      title="Remove Video"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span className="font-semibold text-purple-900 flex items-center gap-1">
                    <FileVideo className="w-3.5 h-3.5 text-purple-700" />
                    <span>Product Video #{idx + 1}</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Saved in Storage
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 border border-stone-200 bg-white rounded-xl text-center text-xs text-stone-400">
            No videos added yet. Click &quot;Select Videos from Device&quot; to upload from your device gallery.
          </div>
        )}

        {/* Alternative: Paste Video URL */}
        <div className="pt-2 border-t border-stone-200">
          <label className="block text-[11px] font-medium text-stone-500 mb-1">
            Or paste external video URL (.mp4 / CDN link):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              placeholder="https://example.com/video.mp4"
              value={newVideoUrl}
              onChange={(e) => setNewVideoUrl(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 bg-white border border-stone-300 rounded-xl text-xs focus:outline-none focus:border-purple-600"
            />
            <button
              type="button"
              onClick={handleAddVideoUrl}
              disabled={!newVideoUrl.trim() || videos.length >= maxVideos}
              className="py-2 px-3.5 bg-purple-800 hover:bg-purple-900 disabled:bg-stone-300 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Video URL</span>
            </button>
          </div>
        </div>
      </div>

      {/* Full Photo Preview Modal */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          onClick={() => setPreviewImageUrl(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden shadow-2xl p-3 border border-stone-300"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImageUrl(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/70 text-white hover:bg-black transition-colors z-10 cursor-pointer"
              aria-label="Close Preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewImageUrl}
              alt="Full Photo Preview"
              className="w-full h-auto max-h-[80dvh] object-contain rounded-xl bg-stone-100"
            />
          </div>
        </div>
      )}
    </div>
  );
};
