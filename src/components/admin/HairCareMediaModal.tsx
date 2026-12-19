import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  HairCareCategoryItem,
  DEFAULT_HAIR_CARE_CATEGORY_ITEMS,
} from '../../data/hairCareCategories';
import {
  uploadMediaPermanently,
  validateVideoDuration,
  MediaUploadProgress,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import { saveStoreStateToFirestore } from '../../services/firebaseStoreService';
import { getAdminRequestHeaders, notifyStorefrontSync } from '../../utils/adminAuthBridge';
import {
  X,
  Upload,
  Image as ImageIcon,
  Film,
  Trash2,
  Play,
  Save,
  Check,
  Loader2,
  Sparkles,
  Plus,
  RotateCcw,
  Star,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Droplets,
  Feather,
  Zap,
  Layers,
  Video,
  RefreshCw,
} from 'lucide-react';

interface HairCareMediaModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSubcategoryId?: string;
  onSavedSuccess?: () => void;
}

export const getHairCareIcon = (idOrName: string) => {
  const norm = (idOrName || '').toLowerCase().replace(/[\s-]+/g, '');
  if (norm.includes('oil')) return Droplets;
  if (norm.includes('shampoo')) return Sparkles;
  if (norm.includes('conditioner')) return Feather;
  if (norm.includes('serum')) return Zap;
  if (norm.includes('mask')) return Layers;
  if (norm.includes('protein')) return ShieldCheck;
  return Sparkles;
};

export const HairCareMediaModal: React.FC<HairCareMediaModalProps> = ({
  isOpen,
  onClose,
  initialSubcategoryId = 'hair-oil',
  onSavedSuccess,
}) => {
  const {
    hairCareSubcategories,
    updateHairCareSubcategory,
    categories,
    updateCategory,
    showToast,
  } = useStore();

  // All 6 Canonical Hair Care Subcategories:
  // 1. Hair Oil (hair-oil)
  // 2. Shampoo (shampoo)
  // 3. Conditioner (conditioner)
  // 4. Serum (serum)
  // 5. Hair Mask (hair-mask)
  // 6. Hair Protein (hair-protein)
  const subcategoriesList: HairCareCategoryItem[] =
    hairCareSubcategories && hairCareSubcategories.length >= 6
      ? hairCareSubcategories
      : DEFAULT_HAIR_CARE_CATEGORY_ITEMS;

  // Active subcategory ID being managed in this modal
  const [activeSubId, setActiveSubId] = useState<string>(initialSubcategoryId);

  // Sync activeSubId when modal opens with a new initialSubcategoryId
  useEffect(() => {
    if (initialSubcategoryId) {
      // Find matching ID or slug
      const found = subcategoriesList.find(
        (s) =>
          s.id === initialSubcategoryId ||
          s.name.toLowerCase() === initialSubcategoryId.toLowerCase() ||
          s.id.replace(/[\s-]+/g, '') === initialSubcategoryId.toLowerCase().replace(/[\s-]+/g, '')
      );
      if (found) {
        setActiveSubId(found.id);
      } else {
        setActiveSubId(initialSubcategoryId);
      }
    }
  }, [initialSubcategoryId, isOpen]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Current subcategory object
  const currentSub =
    subcategoriesList.find((s) => s.id === activeSubId) ||
    subcategoriesList.find((s) => s.name.toLowerCase() === activeSubId.toLowerCase()) ||
    subcategoriesList[0];

  // Local working state per active subcategory (independent storage)
  const [activeImages, setActiveImages] = useState<string[]>([]);
  const [activeVideos, setActiveVideos] = useState<string[]>([]);
  const [activeCoverImage, setActiveCoverImage] = useState<string>('');
  const [activeTagline, setActiveTagline] = useState<string>('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Uploading / saving progress
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<MediaUploadProgress | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Media preview modal/state
  const [previewMediaUrl, setPreviewMediaUrl] = useState<{ url: string; type: 'image' | 'video' } | null>(null);

  // File input refs
  const multipleImagesInputRef = useRef<HTMLInputElement>(null);
  const multipleVideosInputRef = useRef<HTMLInputElement>(null);
  const singleCoverInputRef = useRef<HTMLInputElement>(null);
  const replaceImageIndexRef = useRef<number | null>(null);
  const replaceImageInputRef = useRef<HTMLInputElement>(null);
  const replaceVideoIndexRef = useRef<number | null>(null);
  const replaceVideoInputRef = useRef<HTMLInputElement>(null);

  // Populate working state whenever activeSubId changes or subcategories update
  useEffect(() => {
    if (currentSub) {
      const imgs =
        currentSub.images && currentSub.images.length > 0
          ? currentSub.images
          : currentSub.image
          ? [currentSub.image]
          : [];
      setActiveImages([...imgs]);
      setActiveVideos([...(currentSub.videos || [])]);
      setActiveCoverImage(currentSub.image || (imgs.length > 0 ? imgs[0] : currentSub.defaultImage));
      setActiveTagline(currentSub.tagline || '');
      setHasUnsavedChanges(false);
      setStatusMessage(null);
    }
  }, [activeSubId, hairCareSubcategories]);

  if (!isOpen || !currentSub) return null;

  const ActiveIcon = getHairCareIcon(currentSub.id || currentSub.name);

  // =========================================================================
  // COVER IMAGE MANAGEMENT
  // =========================================================================
  const handleCoverFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WEBP, GIF).', 'error');
      return;
    }

    setIsUploading(true);
    setStatusMessage({ type: 'info', text: 'Uploading cover image permanently to cloud storage...' });

    try {
      const permanentUrl = await uploadMediaPermanently(file, setUploadProgress, {
        entityType: 'category',
        entityId: currentSub.id,
        profile: 'category',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      setActiveCoverImage(permanentUrl);
      // If activeImages doesn't have it, prepend
      if (!activeImages.includes(permanentUrl)) {
        setActiveImages((prev) => [permanentUrl, ...prev]);
      }
      setHasUnsavedChanges(true);
      const optText = optSummary ? ` (${formatOptimizationNotice(optSummary)})` : '';
      setStatusMessage({
        type: 'success',
        text: `Cover image uploaded${optText}. Remember to click "Save Changes & Apply Media" to apply permanently.`,
      });
      showToast(
        optSummary
          ? `Cover updated! ${formatOptimizationNotice(optSummary)}`
          : 'Cover image updated! Click Save to apply.',
        'success'
      );
    } catch (err: any) {
      console.error('Cover upload error:', err);
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to upload cover photo.' });
      showToast(err?.message || 'Failed to upload cover photo.', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (singleCoverInputRef.current) singleCoverInputRef.current.value = '';
    }
  };

  // =========================================================================
  // MULTIPLE IMAGES UPLOAD (CAPACITY >= 20 IMAGES)
  // =========================================================================
  const handleMultipleImagesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|svg|gif|avif)$/i.test(f.name)
    );

    if (fileList.length === 0) {
      showToast('No valid image files selected.', 'error');
      return;
    }

    setIsUploading(true);
    setStatusMessage({
      type: 'info',
      text: `Uploading ${fileList.length} image(s) permanently to storage...`,
    });

    const newlyUploaded: string[] = [];
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        setUploadProgress({
          fileName: file.name,
          percentage: Math.round(((i + 1) / fileList.length) * 100),
          status: `Uploading photo ${i + 1} of ${fileList.length}: ${file.name}...`,
        });

        const permanentUrl = await uploadMediaPermanently(
          file,
          (p) =>
            setUploadProgress({
              fileName: `[${i + 1}/${fileList.length}] ${p.fileName}`,
              percentage: p.percentage,
              status: p.status,
              optimization: p.optimization,
            }),
          { entityType: 'haircare', entityId: currentSub.id, profile: 'product' }
        );
        if (permanentUrl) {
          newlyUploaded.push(permanentUrl);
        }
      }

      if (newlyUploaded.length > 0) {
        setActiveImages((prev) => [...prev, ...newlyUploaded]);
        if (!activeCoverImage && newlyUploaded[0]) {
          setActiveCoverImage(newlyUploaded[0]);
        }
        setHasUnsavedChanges(true);
        const lastOpt = getOptimizationSummaryForUrl(newlyUploaded[newlyUploaded.length - 1]);
        const optSuffix =
          newlyUploaded.length === 1 && lastOpt
            ? ` (${formatOptimizationNotice(lastOpt)})`
            : ' (auto-optimized to WebP)';
        const msg = `Successfully uploaded ${newlyUploaded.length} image(s)${optSuffix}! Click "Save Changes & Apply Media" to save permanently.`;
        setStatusMessage({ type: 'success', text: msg });
        showToast(msg, 'success');
      }
    } catch (err: any) {
      console.error('Multiple images upload error:', err);
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to upload one or more images.' });
      showToast(err?.message || 'Failed to upload images.', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (multipleImagesInputRef.current) multipleImagesInputRef.current.value = '';
    }
  };

  // Single Image Replace
  const handleTriggerReplaceImage = (index: number) => {
    replaceImageIndexRef.current = index;
    if (replaceImageInputRef.current) {
      replaceImageInputRef.current.value = '';
      replaceImageInputRef.current.click();
    }
  };

  const handleImageReplaced = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const index = replaceImageIndexRef.current;
    if (!file || index === null || index < 0) return;

    setIsUploading(true);
    try {
      const permanentUrl = await uploadMediaPermanently(file, setUploadProgress, {
        entityType: 'haircare',
        entityId: currentSub.id,
        profile: 'product',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      setActiveImages((prev) => {
        const next = [...prev];
        const oldUrl = next[index];
        next[index] = permanentUrl;
        // If the replaced image was the cover, update cover too
        if (activeCoverImage === oldUrl) {
          setActiveCoverImage(permanentUrl);
        }
        return next;
      });
      setHasUnsavedChanges(true);
      showToast(
        optSummary
          ? `Image #${index + 1} replaced! ${formatOptimizationNotice(optSummary)}`
          : `Image #${index + 1} replaced successfully!`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to replace image.', 'error');
    } finally {
      setIsUploading(false);
      replaceImageIndexRef.current = null;
      if (replaceImageInputRef.current) replaceImageInputRef.current.value = '';
    }
  };

  // Remove individual image
  const handleRemoveImage = (indexToRemove: number) => {
    const targetUrl = activeImages[indexToRemove];
    setActiveImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    // If the removed image was the cover, pick the next available
    if (activeCoverImage === targetUrl) {
      const remaining = activeImages.filter((_, idx) => idx !== indexToRemove);
      setActiveCoverImage(remaining.length > 0 ? remaining[0] : currentSub.defaultImage);
    }
    setHasUnsavedChanges(true);
    showToast(`Image #${indexToRemove + 1} removed.`, 'info');
  };

  // Set any image as primary cover
  const handleSetAsCover = (imageUrl: string) => {
    setActiveCoverImage(imageUrl);
    setHasUnsavedChanges(true);
    showToast(`Set as primary cover image for ${currentSub.name}!`, 'success');
  };

  // =========================================================================
  // MULTIPLE VIDEOS UPLOAD (CAPACITY >= 5 VIDEOS, MAX 90s EACH)
  // =========================================================================
  const handleMultipleVideosSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files).filter(
      (f) => f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|avi|3gp|ogv)$/i.test(f.name)
    );

    if (fileList.length === 0) {
      showToast('No valid video files selected (MP4, WebM, MOV).', 'error');
      return;
    }

    setIsUploading(true);
    setStatusMessage({
      type: 'info',
      text: `Validating and uploading ${fileList.length} video(s)...`,
    });

    const newlyUploadedVideos: string[] = [];
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];

        setUploadProgress({
          fileName: file.name,
          percentage: 15,
          status: `Validating video length (${file.name})...`,
        });

        // Ensure max 90s limit
        await validateVideoDuration(file, 90);

        setUploadProgress({
          fileName: file.name,
          percentage: 50,
          status: `Uploading video ${i + 1} of ${fileList.length}...`,
        });

        const permanentUrl = await uploadMediaPermanently(file);
        if (permanentUrl) {
          newlyUploadedVideos.push(permanentUrl);
        }
      }

      if (newlyUploadedVideos.length > 0) {
        setActiveVideos((prev) => [...prev, ...newlyUploadedVideos]);
        setHasUnsavedChanges(true);
        const msg = `Successfully uploaded ${newlyUploadedVideos.length} video(s)! Click "Save Changes & Apply Media" to save permanently.`;
        setStatusMessage({ type: 'success', text: msg });
        showToast(msg, 'success');
      }
    } catch (err: any) {
      console.error('Video upload error:', err);
      setStatusMessage({ type: 'error', text: err?.message || 'Failed to upload video.' });
      showToast(err?.message || 'Failed to upload video.', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (multipleVideosInputRef.current) multipleVideosInputRef.current.value = '';
    }
  };

  // Single Video Replace
  const handleTriggerReplaceVideo = (index: number) => {
    replaceVideoIndexRef.current = index;
    if (replaceVideoInputRef.current) {
      replaceVideoInputRef.current.value = '';
      replaceVideoInputRef.current.click();
    }
  };

  const handleVideoReplaced = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const index = replaceVideoIndexRef.current;
    if (!file || index === null || index < 0) return;

    setIsUploading(true);
    try {
      await validateVideoDuration(file, 90);
      const permanentUrl = await uploadMediaPermanently(file);
      setActiveVideos((prev) => {
        const next = [...prev];
        next[index] = permanentUrl;
        return next;
      });
      setHasUnsavedChanges(true);
      showToast(`Video #${index + 1} replaced successfully!`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to replace video.', 'error');
    } finally {
      setIsUploading(false);
      replaceVideoIndexRef.current = null;
      if (replaceVideoInputRef.current) replaceVideoInputRef.current.value = '';
    }
  };

  // Remove individual video
  const handleRemoveVideo = (indexToRemove: number) => {
    setActiveVideos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setHasUnsavedChanges(true);
    showToast(`Video #${indexToRemove + 1} removed.`, 'info');
  };

  // =========================================================================
  // PERMANENT SAVE CHANGES & APPLY MEDIA (REQUIREMENT #4)
  // =========================================================================
  const handleSaveChangesAndApplyMedia = async () => {
    setIsSaving(true);
    setStatusMessage({ type: 'info', text: `Saving changes for ${currentSub.name} permanently...` });

    try {
      const finalCover = activeCoverImage || (activeImages.length > 0 ? activeImages[0] : currentSub.defaultImage);

      // 1. Build updated subcategories list with strict isolation
      const updatedSubcategories: HairCareCategoryItem[] = subcategoriesList.map((s) =>
        s.id === currentSub.id
          ? {
              ...s,
              images: [...activeImages],
              videos: [...activeVideos],
              image: finalCover,
              tagline: activeTagline || s.tagline,
            }
          : s
      );

      // 2. Update React Store Context & localStorage
      updateHairCareSubcategory(currentSub.id, {
        images: [...activeImages],
        videos: [...activeVideos],
        image: finalCover,
        tagline: activeTagline || currentSub.tagline,
      });

      // Synchronize matching category in categories array if it exists
      const matchingCategory = categories.find(
        (c) =>
          c.id === currentSub.id ||
          c.name.toLowerCase() === currentSub.name.toLowerCase() ||
          c.id.replace(/[\s-]+/g, '') === currentSub.id.replace(/[\s-]+/g, '')
      );
      if (matchingCategory) {
        updateCategory(matchingCategory.id, {
          image: finalCover,
          tagline: activeTagline || matchingCategory.tagline,
        });
      }

      // 3. Persistent Server API call (writes authoritatively to Firestore + disk mirror)
      const apiResponse = await fetch('/api/haircare-subcategories', {
        method: 'POST',
        credentials: 'include',
        headers: getAdminRequestHeaders(true),
        body: JSON.stringify({ subcategories: updatedSubcategories }),
      });

      if (!apiResponse.ok) {
        const errorData = await apiResponse.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with status ${apiResponse.status}`);
      }
      notifyStorefrontSync('store-state');

      // 4. Direct Cloud Firestore save for authoritative persistent cloud storage
      const firestoreSuccess = await saveStoreStateToFirestore({
        hairCareSubcategories: updatedSubcategories,
      });

      if (!firestoreSuccess) {
        console.warn('Direct Firestore save returned false; server backup is active.');
      }

      // 5. Success confirmation
      setHasUnsavedChanges(false);
      const successMessage = `Hair Care: "${currentSub.name}" saved permanently! All ${activeImages.length} photo(s) and ${activeVideos.length} video(s) are stored safely.`;
      setStatusMessage({ type: 'success', text: successMessage });
      showToast(successMessage, 'success');

      onSavedSuccess?.();
    } catch (err: any) {
      console.error('Failed to save hair care subcategory changes:', err);
      const errMsg = `Save Failed: ${err?.message || 'Unable to persist changes to server.'}`;
      setStatusMessage({ type: 'error', text: errMsg });
      showToast(errMsg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving && !isUploading) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      {/* Hidden file inputs (Gallery & Mobile Camera) */}
      <input
        ref={singleCoverInputRef}
        type="file"
        accept="image/*"
        onChange={handleCoverFileSelected}
        className="hidden"
      />
      <input
        ref={multipleImagesInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleMultipleImagesSelected}
        className="hidden"
      />
      <input
        ref={replaceImageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageReplaced}
        className="hidden"
      />
      <input
        ref={multipleVideosInputRef}
        type="file"
        multiple
        accept="video/*"
        onChange={handleMultipleVideosSelected}
        className="hidden"
      />
      <input
        ref={replaceVideoInputRef}
        type="file"
        accept="video/*"
        onChange={handleVideoReplaced}
        className="hidden"
      />

      {/* Main Window Card */}
      <div
        className="bg-[#FCFAF7] rounded-2xl max-w-5xl w-full border border-[#C9AA72]/60 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Luxury Header */}
        <div className="p-4 sm:p-5 bg-[#211C1D] text-white flex items-center justify-between gap-2 border-b border-[#C9AA72]/30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#B91C1C]/25 text-[#C9AA72] flex items-center justify-center border border-[#C9AA72]/40 shrink-0">
              <ActiveIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-serif text-base sm:text-xl font-bold tracking-wide text-white truncate">
                  Manage Media — {currentSub.name}
                </h3>
                <span className="px-2 py-0.5 bg-[#C9AA72] text-[#211C1D] text-[10px] font-bold uppercase rounded tracking-wider shrink-0">
                  Independent Media
                </span>
              </div>
              <p className="text-xs text-stone-300 font-light truncate sm:whitespace-normal">
                Upload up to 20+ images and 5+ videos. Saves permanently to Cloud Storage &amp; Firestore.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving || isUploading}
            className="p-2 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-40 shrink-0"
            title="Close window (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 6 Subcategories Quick Switcher Bar */}
        <div className="bg-white border-b border-stone-200 px-4 py-2.5 flex items-center gap-2 overflow-x-auto shrink-0 scrollbar-none">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 whitespace-nowrap mr-1">
            Hair Care:
          </span>
          {subcategoriesList.map((sub, idx) => {
            const isSelected = sub.id === currentSub.id;
            const SubIcon = getHairCareIcon(sub.id);
            const imgCount = sub.images?.length || (sub.image ? 1 : 0);
            const vidCount = sub.videos?.length || 0;

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => {
                  if (hasUnsavedChanges && !isSelected) {
                    setStatusMessage({
                      type: 'error',
                      text: `Please click "Save Changes for ${currentSub.name}" before switching subcategories (or continue working here).`,
                    });
                    return;
                  }
                  setActiveSubId(sub.id);
                }}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-xs'
                    : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                }`}
              >
                <SubIcon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#C9AA72]' : 'text-stone-400'}`} />
                <span>{sub.name}</span>
                <span
                  className={`text-[9px] font-mono px-1 py-0.2 rounded ${
                    isSelected ? 'bg-black/30 text-amber-200' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {imgCount}p · {vidCount}v
                </span>
              </button>
            );
          })}
        </div>

        {/* Status / Alert Bar */}
        {statusMessage && (
          <div
            className={`px-4 py-2.5 text-xs font-sans flex items-center justify-between border-b ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : statusMessage.type === 'error'
                ? 'bg-red-50 text-red-900 border-red-200'
                : 'bg-amber-50 text-amber-900 border-amber-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : statusMessage.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              ) : (
                <Loader2 className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-stone-400 hover:text-stone-700 text-xs font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* Upload Progress Bar */}
        {uploadProgress && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2">
            <div className="flex items-center justify-between text-xs text-amber-900 mb-1">
              <span>{uploadProgress.status}</span>
              <span className="font-mono font-bold">{uploadProgress.percentage}%</span>
            </div>
            <div className="w-full h-1.5 bg-amber-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B91C1C] transition-all duration-300"
                style={{ width: `${uploadProgress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {/* Scrollable Window Content */}
        <div className="p-4 sm:p-6 space-y-6 overflow-y-auto flex-1">
          {/* Top Row: Subcategory Info & Primary Cover Image */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Left: Primary Cover Card */}
            <div className="md:col-span-1 bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-900 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Primary Cover Image</span>
                  </h4>
                  <span className="text-[10px] font-mono text-stone-400 uppercase">Card & Hub View</span>
                </div>

                <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-stone-900 relative border border-stone-200 group">
                  {activeCoverImage ? (
                    <img
                      src={activeCoverImage}
                      alt={currentSub.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-1">
                      <ImageIcon className="w-8 h-8 text-stone-500" />
                      <span className="text-xs">No Cover Image</span>
                    </div>
                  )}

                  <div className="absolute top-2 left-2 bg-black/75 backdrop-blur-xs text-amber-300 px-2 py-0.5 rounded text-[10px] font-mono font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-300" />
                    <span>Active Cover</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => singleCoverInputRef.current?.click()}
                  disabled={isUploading || isSaving}
                  className="flex-1 py-2 px-3 bg-[#211C1D] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Upload from Device</span>
                </button>
              </div>
            </div>

            {/* Right: Subcategory Details & Guidelines */}
            <div className="md:col-span-2 bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-800 mb-1.5">
                  Subcategory Caption / Tagline
                </label>
                <input
                  type="text"
                  value={activeTagline}
                  onChange={(e) => {
                    setActiveTagline(e.target.value);
                    setHasUnsavedChanges(true);
                  }}
                  placeholder="e.g. Cold-Pressed Botanical Elixirs"
                  className="w-full px-4 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#B91C1C]"
                />
              </div>

              <div className="p-3.5 bg-[#FBF9F5] rounded-xl border border-[#C9AA72]/40 text-xs text-stone-700 space-y-1.5">
                <div className="font-bold text-[#211C1D] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#B91C1C]" />
                  <span>Independent Media Capacity for {currentSub.name}:</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-stone-600 text-[11px]">
                  <li>
                    <strong>Images:</strong> Up to <strong>20+ high-resolution product photos</strong> (JPG, PNG, WEBP, GIF).
                  </li>
                  <li>
                    <strong>Videos:</strong> Up to <strong>5+ video reels & demos</strong> (MP4, WebM, MOV, max 90s each).
                  </li>
                  <li>
                    <strong>Independent Storage:</strong> Uploading or deleting media in <em>{currentSub.name}</em> will NEVER affect the other five subcategories.
                  </li>
                </ul>
              </div>

              {/* Media Summary Stats */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-[#B91C1C]" />
                    <span className="text-xs font-bold text-stone-800">Total Images</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                    {activeImages.length} / 20+
                  </span>
                </div>

                <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-[#C9AA72]" />
                    <span className="text-xs font-bold text-stone-800">Total Videos</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                    {activeVideos.length} / 5+
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* =========================================================================
              IMAGES MANAGEMENT SECTION (MINIMUM 20 PICTURES CAPACITY)
              ========================================================================= */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div>
                <h4 className="font-serif text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#B91C1C]" />
                  <span>Product Photos ({activeImages.length} uploaded)</span>
                </h4>
                <p className="text-xs text-stone-500 font-sans">
                  Upload, replace, reorder, set cover, and delete images for {currentSub.name}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => multipleImagesInputRef.current?.click()}
                disabled={isUploading || isSaving}
                className="py-2 px-4 bg-[#B91C1C] hover:bg-[#881337] text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 shrink-0 border border-[#C9AA72]/40"
              >
                <Plus className="w-4 h-4" />
                <span>+ Upload Images (Add Multiple)</span>
              </button>
            </div>

            {/* Images Grid */}
            {activeImages.length === 0 ? (
              <div className="py-12 border-2 border-dashed border-stone-200 rounded-2xl text-center flex flex-col items-center justify-center gap-2 bg-[#FCFAF7]">
                <ImageIcon className="w-10 h-10 text-stone-300" />
                <span className="text-xs text-stone-500 font-medium">No images uploaded for {currentSub.name} yet.</span>
                <button
                  type="button"
                  onClick={() => multipleImagesInputRef.current?.click()}
                  className="mt-2 py-1.5 px-4 bg-[#211C1D] text-white text-xs font-bold rounded-xl hover:bg-[#B91C1C] transition-colors cursor-pointer"
                >
                  Upload First Image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
                {activeImages.map((imgUrl, idx) => {
                  const isCover = activeCoverImage === imgUrl;

                  return (
                    <div
                      key={`img-${idx}-${imgUrl.slice(-10)}`}
                      className={`relative rounded-xl border overflow-hidden transition-all group flex flex-col justify-between bg-stone-50 ${
                        isCover
                          ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/30 shadow-xs'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      {/* Image Thumbnail */}
                      <div className="aspect-[4/5] w-full bg-stone-900 overflow-hidden relative">
                        <img
                          src={imgUrl}
                          alt={`${currentSub.name} image #${idx + 1}`}
                          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                        />

                        {/* Top Badges */}
                        <div className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded">
                          #{idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                        </div>

                        {isCover && (
                          <div className="absolute top-1.5 right-1.5 bg-[#B91C1C] text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shadow-xs">
                            <Star className="w-2.5 h-2.5 fill-white" />
                            <span>Cover</span>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons for this Image */}
                      <div className="p-2 space-y-1.5 bg-white border-t border-stone-100">
                        {!isCover && (
                          <button
                            type="button"
                            onClick={() => handleSetAsCover(imgUrl)}
                            className="w-full py-1 rounded text-[10px] font-bold bg-[#FBF9F5] hover:bg-[#C9AA72]/20 text-[#211C1D] border border-[#C9AA72]/40 transition-colors cursor-pointer flex items-center justify-center gap-1"
                          >
                            <Star className="w-3 h-3 text-[#B91C1C]" />
                            <span>Set as Cover</span>
                          </button>
                        )}

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleTriggerReplaceImage(idx)}
                            className="flex-1 py-1 rounded text-[10px] font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                          >
                            Replace
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            title="Remove image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Upload More Card */}
                {activeImages.length < 25 && (
                  <button
                    type="button"
                    onClick={() => multipleImagesInputRef.current?.click()}
                    disabled={isUploading || isSaving}
                    className="aspect-[4/5] rounded-xl border-2 border-dashed border-stone-200 hover:border-[#B91C1C] hover:bg-red-50/20 text-stone-400 hover:text-[#B91C1C] transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-6 h-6" />
                    <span className="text-[11px] font-bold">+ Add Photo</span>
                    <span className="text-[9px] font-mono text-stone-400">({activeImages.length}/20+)</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* =========================================================================
              VIDEOS MANAGEMENT SECTION (MINIMUM 5 VIDEOS CAPACITY, <= 90s)
              ========================================================================= */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div>
                <h4 className="font-serif text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#C9AA72]" />
                  <span>Product Videos & Reels ({activeVideos.length} uploaded)</span>
                </h4>
                <p className="text-xs text-stone-500 font-sans">
                  Upload up to 5+ videos (MP4, WebM, MOV, max 90s each). Video player preview included.
                </p>
              </div>

              <button
                type="button"
                onClick={() => multipleVideosInputRef.current?.click()}
                disabled={isUploading || isSaving}
                className="py-2 px-4 bg-[#211C1D] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50 shrink-0 border border-[#C9AA72]/40"
              >
                <Plus className="w-4 h-4 text-[#C9AA72]" />
                <span>+ Upload Videos (Add Multiple)</span>
              </button>
            </div>

            {/* Videos Grid */}
            {activeVideos.length === 0 ? (
              <div className="py-12 border-2 border-dashed border-stone-200 rounded-2xl text-center flex flex-col items-center justify-center gap-2 bg-[#FCFAF7]">
                <Film className="w-10 h-10 text-stone-300" />
                <span className="text-xs text-stone-500 font-medium">No videos uploaded for {currentSub.name} yet.</span>
                <button
                  type="button"
                  onClick={() => multipleVideosInputRef.current?.click()}
                  className="mt-2 py-1.5 px-4 bg-[#211C1D] text-white text-xs font-bold rounded-xl hover:bg-[#B91C1C] transition-colors cursor-pointer"
                >
                  Upload First Video
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {activeVideos.map((vidUrl, idx) => (
                  <div
                    key={`vid-${idx}-${vidUrl.slice(-10)}`}
                    className="relative rounded-xl border border-stone-200 bg-stone-900 overflow-hidden flex flex-col justify-between shadow-xs group"
                  >
                    {/* Video Player */}
                    <div className="aspect-[16/10] w-full bg-black relative">
                      <video
                        src={vidUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-xs text-white text-[9px] font-mono font-bold px-2 py-0.5 rounded">
                        Video 0{idx + 1}
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="p-2.5 bg-white border-t border-stone-200 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-stone-600 truncate">
                        Reel #{idx + 1}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTriggerReplaceVideo(idx)}
                          className="py-1 px-2.5 rounded text-[10px] font-bold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                        >
                          Replace
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveVideo(idx)}
                          className="p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Remove video"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Upload More Videos Card */}
                {activeVideos.length < 10 && (
                  <button
                    type="button"
                    onClick={() => multipleVideosInputRef.current?.click()}
                    disabled={isUploading || isSaving}
                    className="aspect-[16/10] rounded-xl border-2 border-dashed border-stone-200 hover:border-[#C9AA72] hover:bg-amber-50/20 text-stone-400 hover:text-[#211C1D] transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-6 h-6 text-[#C9AA72]" />
                    <span className="text-xs font-bold">+ Add Video Reel</span>
                    <span className="text-[10px] font-mono text-stone-400">({activeVideos.length}/5+)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Sticky Footer with Clear Save Button */}
        <div className="p-3 sm:p-5 bg-stone-100 border-t border-stone-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving || isUploading}
              className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-xl transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            {hasUnsavedChanges && (
              <span className="text-xs font-sans text-amber-700 bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-300">
                ● Unsaved changes
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveChangesAndApplyMedia}
            disabled={isSaving || isUploading}
            className={`py-2.5 px-5 sm:px-6 rounded-xl text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C9AA72]/40 text-white ${
              hasUnsavedChanges
                ? 'bg-[#B91C1C] hover:bg-[#881337] ring-2 ring-[#C9AA72]'
                : 'bg-[#211C1D] hover:bg-[#B91C1C]'
            } disabled:opacity-50`}
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#C9AA72]" />
            ) : (
              <Check className="w-4 h-4 text-[#C9AA72]" />
            )}
            <span>
              {isSaving
                ? 'Saving to Cloud & Server...'
                : `Save Changes (${currentSub.name})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
