import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  uploadMediaPermanently,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import { AccessoryCategoryItem } from '../../data/accessoriesCategories';
import {
  Upload,
  Camera,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  Check,
  ExternalLink,
  Plus,
  Star,
  Sparkles,
  Save,
  CheckCircle2,
  RefreshCw,
  FolderOpen,
  Eye,
  Layers,
  X,
} from 'lucide-react';

export const OtherAccessoriesMediaManager: React.FC = () => {
  const {
    accessorySubcategories,
    updateAccessorySubcategory,
    resetAccessorySubcategory,
    mainCategoryComingSoon,
    updateMainCategoryComingSoon,
    navigate,
    showToast,
  } = useStore();

  // Active selected subcategory id
  const [selectedSubId, setSelectedSubId] = useState<string>('jewellery');

  // Find currently selected subcategory item
  const currentSub =
    accessorySubcategories.find((s) => s.id === selectedSubId) ||
    accessorySubcategories.find((s) => s.name.toLowerCase() === selectedSubId.toLowerCase()) ||
    accessorySubcategories[0];

  // Working draft state for the active subcategory
  const [draftCoverImage, setDraftCoverImage] = useState<string>('');
  const [draftImages, setDraftImages] = useState<string[]>([]);
  const [draftTagline, setDraftTagline] = useState<string>('');
  const [draftComingSoon, setDraftComingSoon] = useState<boolean>(false);
  const [draftMainComingSoon, setDraftMainComingSoon] = useState<boolean>(() =>
    Boolean(mainCategoryComingSoon['accessories'])
  );
  const [isSavingMain, setIsSavingMain] = useState<boolean>(false);
  const [mainSaveError, setMainSaveError] = useState<string | null>(null);
  const [mainHasSaved, setMainHasSaved] = useState<boolean>(false);
  const [subSaveError, setSubSaveError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState<string>('');
  const [coverUrlInput, setCoverUrlInput] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [hasSaved, setHasSaved] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [confirmResetSub, setConfirmResetSub] = useState<boolean>(false);
  const [previewLightboxUrl, setPreviewLightboxUrl] = useState<string | null>(null);

  const savedMainComingSoon = Boolean(mainCategoryComingSoon['accessories']);
  const hasUnsavedMainComingSoon = draftMainComingSoon !== savedMainComingSoon;

  useEffect(() => {
    setDraftMainComingSoon(savedMainComingSoon);
  }, [savedMainComingSoon]);

  // Hidden file inputs
  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const coverCameraInputRef = useRef<HTMLInputElement>(null);
  const multipleFileInputRef = useRef<HTMLInputElement>(null);
  const galleryCameraInputRef = useRef<HTMLInputElement>(null);
  const replaceFileInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetIdx, setReplaceTargetIdx] = useState<number | null>(null);

  // Sync draft state whenever selected subcategory changes
  useEffect(() => {
    if (currentSub) {
      const activeCover = currentSub.image || currentSub.defaultImage || '';
      const imgs =
        currentSub.images && currentSub.images.length > 0
          ? [...currentSub.images]
          : activeCover
          ? [activeCover]
          : [];
      setDraftCoverImage(activeCover);
      setDraftImages(imgs);
      setDraftTagline(currentSub.tagline || '');
      setDraftComingSoon(Boolean(currentSub.comingSoon));
      setUrlInput('');
      setCoverUrlInput('');
      setHasSaved(false);
      setHasUnsavedChanges(false);
      setSubSaveError(null);
    }
  }, [selectedSubId, currentSub?.id, currentSub?.comingSoon]);

  // Handle uploading a new cover image from device
  const handleCoverFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file (PNG, JPG, WEBP, HEIC, etc.).', 'error');
      return;
    }

    try {
      setIsUploading(true);
      showToast('Optimizing & uploading cover image...', 'info');
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'category',
        entityId: currentSub?.id,
        profile: 'category',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      setDraftCoverImage(permanentUrl);
      // If not already in images array, prepend it
      setDraftImages((prev) => (prev.includes(permanentUrl) ? prev : [permanentUrl, ...prev]));
      setHasUnsavedChanges(true);
      setHasSaved(false);
      showToast(
        optSummary
          ? `Cover uploaded! ${formatOptimizationNotice(optSummary)} · Click "Save Changes" to store permanently.`
          : 'Cover image uploaded! Click "Save Changes" to store permanently.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to upload cover image.', 'error');
    } finally {
      setIsUploading(false);
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
    }
  };

  // Handle adding multiple images from device
  const handleMultipleFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsUploading(true);
      showToast(`Optimizing & uploading ${files.length} image${files.length > 1 ? 's' : ''}...`, 'info');
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (isImageFileCandidate(file)) {
          const url = await uploadMediaPermanently(file, undefined, {
            entityType: 'product',
            entityId: currentSub?.id,
            profile: 'product',
          });
          uploadedUrls.push(url);
        }
      }

      if (uploadedUrls.length > 0) {
        setDraftImages((prev) => [...prev, ...uploadedUrls]);
        if (!draftCoverImage) {
          setDraftCoverImage(uploadedUrls[0]);
        }
        setHasUnsavedChanges(true);
        setHasSaved(false);
        const lastOpt = getOptimizationSummaryForUrl(uploadedUrls[uploadedUrls.length - 1]);
        showToast(
          uploadedUrls.length === 1 && lastOpt
            ? `Uploaded! ${formatOptimizationNotice(lastOpt)} · Click "Save Changes" to apply.`
            : `Successfully uploaded ${uploadedUrls.length} optimized WebP image(s)! Click "Save Changes" to apply.`,
          'success'
        );
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to upload images.', 'error');
    } finally {
      setIsUploading(false);
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
      if (coverCameraInputRef.current) coverCameraInputRef.current.value = '';
      if (multipleFileInputRef.current) multipleFileInputRef.current.value = '';
      if (galleryCameraInputRef.current) galleryCameraInputRef.current.value = '';
    }
  };

  // Handle replacing a specific image in the gallery
  const handleReplaceFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replaceTargetIdx === null) return;

    try {
      setIsUploading(true);
      showToast('Optimizing & replacing image...', 'info');
      const url = await uploadMediaPermanently(file, undefined, {
        entityType: 'product',
        entityId: currentSub?.id,
        profile: 'product',
      });
      const optSummary = getOptimizationSummaryForUrl(url);
      setDraftImages((prev) => {
        const next = [...prev];
        const oldUrl = next[replaceTargetIdx];
        next[replaceTargetIdx] = url;
        // If the replaced image was the cover, update cover too
        if (draftCoverImage === oldUrl) {
          setDraftCoverImage(url);
        }
        return next;
      });
      setHasUnsavedChanges(true);
      setHasSaved(false);
      showToast(
        optSummary
          ? `Image replaced! ${formatOptimizationNotice(optSummary)} · Click "Save Changes" to save permanently.`
          : 'Image replaced successfully! Click "Save Changes" to save permanently.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to replace image.', 'error');
    } finally {
      setIsUploading(false);
      setReplaceTargetIdx(null);
      if (replaceFileInputRef.current) replaceFileInputRef.current.value = '';
    }
  };

  // Add image via URL
  const handleAddImageUrl = () => {
    if (!urlInput.trim()) return;
    const url = urlInput.trim();
    if (draftImages.includes(url)) {
      showToast('This image URL is already in the gallery.', 'info');
      return;
    }
    setDraftImages((prev) => [...prev, url]);
    if (!draftCoverImage) {
      setDraftCoverImage(url);
    }
    setUrlInput('');
    setHasUnsavedChanges(true);
    setHasSaved(false);
    showToast('Image URL added to gallery! Click "Save Changes" to save permanently.', 'success');
  };

  // Set cover image via URL
  const handleSetCoverUrl = () => {
    if (!coverUrlInput.trim()) return;
    const url = coverUrlInput.trim();
    setDraftCoverImage(url);
    setDraftImages((prev) => (prev.includes(url) ? prev : [url, ...prev]));
    setCoverUrlInput('');
    setHasUnsavedChanges(true);
    setHasSaved(false);
    showToast('Cover image URL updated! Click "Save Changes" to save permanently.', 'success');
  };

  // Set an existing gallery image as cover
  const handleSetAsCover = (imgUrl: string) => {
    setDraftCoverImage(imgUrl);
    setHasUnsavedChanges(true);
    setHasSaved(false);
    showToast('Set as main cover image! Click "Save Changes" to confirm.', 'success');
  };

  // Remove an image from gallery
  const handleRemoveImage = (idxToRemove: number) => {
    const imgToRemove = draftImages[idxToRemove];
    const newImages = draftImages.filter((_, i) => i !== idxToRemove);
    setDraftImages(newImages);

    // If removing the active cover, pick first remaining or default
    if (draftCoverImage === imgToRemove) {
      setDraftCoverImage(newImages.length > 0 ? newImages[0] : (currentSub.defaultImage || ''));
    }

    setHasUnsavedChanges(true);
    setHasSaved(false);
    showToast('Image removed from gallery. Click "Save Changes" to apply.', 'info');
  };

  // Save Main Other Accessories Coming Soon status permanently
  const handleSaveMainComingSoon = async () => {
    setIsSavingMain(true);
    setMainSaveError(null);
    setMainHasSaved(false);
    try {
      const res = await updateMainCategoryComingSoon('accessories', draftMainComingSoon);
      if (!res.ok) {
        setMainSaveError(res.error || 'Could not save Coming Soon status to the database.');
        return;
      }
      setMainHasSaved(true);
    } catch (err: any) {
      const msg = err?.message || 'Could not save Coming Soon status to the database.';
      setMainSaveError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSavingMain(false);
    }
  };

  // Save changes permanently for currently selected subcategory
  const handleSaveSubcategory = async () => {
    if (!currentSub) return;
    try {
      setIsSaving(true);
      setSubSaveError(null);
      const finalCover = draftCoverImage || (draftImages.length > 0 ? draftImages[0] : currentSub.defaultImage);
      const finalImages = draftImages.length > 0 ? draftImages : [finalCover];

      const res = await updateAccessorySubcategory(currentSub.id, {
        image: finalCover,
        images: finalImages,
        tagline: draftTagline.trim() || currentSub.tagline,
        comingSoon: draftComingSoon,
      });

      if (!res.ok) {
        setHasSaved(false);
        setHasUnsavedChanges(true);
        setSubSaveError(res.error || `Failed to save "${currentSub.name}" to the database.`);
        return;
      }

      setHasSaved(true);
      setHasUnsavedChanges(false);
      showToast(
        `Changes for "${currentSub.name}" saved permanently (${draftComingSoon ? 'Coming Soon Active' : 'Live Products Active'}).`,
        'success',
        { title: 'Permanent Cloud Save Successful' }
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to save changes.';
      setHasSaved(false);
      setHasUnsavedChanges(true);
      setSubSaveError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  // Reset current subcategory to factory defaults
  const handleResetCurrent = () => {
    resetAccessorySubcategory(currentSub.id);
    const def = currentSub.defaultImage;
    setDraftCoverImage(def);
    setDraftImages([def]);
    setHasSaved(true);
    setHasUnsavedChanges(false);
    setConfirmResetSub(false);
    showToast(`"${currentSub.name}" reset to default images.`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Hidden File Inputs */}
      <input
        ref={coverFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleCoverFileUpload}
        className="hidden"
      />
      <input
        ref={coverCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleCoverFileUpload}
        className="hidden"
      />
      <input
        ref={multipleFileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleMultipleFilesUpload}
        className="hidden"
      />
      <input
        ref={galleryCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleMultipleFilesUpload}
        className="hidden"
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleReplaceFileUpload}
        className="hidden"
      />

      {/* Header Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-widest font-bold px-2 py-0.5 rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
              Permanent Cloud Storage
            </span>
            <span className="text-xs font-mono text-stone-400">· 10 Subcategories</span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Other Accessories Management
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans mt-0.5 max-w-2xl leading-relaxed">
            Manage cover photos and multi-image galleries for all 10 official accessory subcategories. All updates save permanently to Cloud Firestore and synchronize directly with the storefront.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('accessories', undefined, 'accessories')}
            className="py-2.5 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="View storefront accessories page"
          >
            <Eye className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>View Storefront</span>
          </button>

          <button
            type="button"
            onClick={handleSaveSubcategory}
            disabled={isSaving}
            className={`py-2.5 px-5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs ${
              hasUnsavedChanges
                ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white animate-pulse'
                : 'bg-[#211C1D] hover:bg-black text-white'
            }`}
          >
            {isSaving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : hasSaved ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isSaving ? 'Saving...' : hasSaved ? 'Saved in Cloud' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* ✦ Main Other Accessories Category Coming Soon Control ✦ */}
      <div className="bg-[#FAF7F2] p-4 sm:p-5 rounded-2xl border border-[#C9AA72]/50 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] sm:text-xs uppercase tracking-widest font-bold text-[#B91C1C]">
                Main Category Control
              </span>
              <span className="text-[10px] bg-[#211C1D] text-white px-2 py-0.5 rounded font-mono">
                Other Accessories Storefront
              </span>
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#211C1D]">
              Category Name: Other Accessories (Main Storefront)
            </h3>
            <p className="text-xs text-stone-600 mt-0.5">
              Control whether the entire Other Accessories storefront page displays a "Coming Soon" screen or live products.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-stone-200 shadow-2xs">
              <label className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#211C1D] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draftMainComingSoon}
                  onChange={(e) => {
                    setDraftMainComingSoon(e.target.checked);
                    setMainHasSaved(false);
                    setMainSaveError(null);
                  }}
                  className="w-4 h-4 text-[#B91C1C] rounded border-stone-300 focus:ring-[#B91C1C] cursor-pointer"
                />
                <span>Show Coming Soon</span>
              </label>

              <button
                type="button"
                onClick={handleSaveMainComingSoon}
                disabled={isSavingMain}
                className={`py-1.5 px-4 text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-xs disabled:opacity-60 ${
                  hasUnsavedMainComingSoon
                    ? 'bg-[#B91C1C] hover:bg-[#881337] ring-2 ring-[#B91C1C]/30'
                    : 'bg-[#211C1D] hover:bg-black'
                }`}
              >
                {isSavingMain ? 'Saving...' : mainHasSaved && !hasUnsavedMainComingSoon ? 'Saved' : 'Save Changes'}
              </button>

              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded border ${
                  savedMainComingSoon
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                }`}
              >
                {savedMainComingSoon
                  ? '✓ Saved: Coming Soon Active (Products Hidden)'
                  : '✓ Saved: Live Products Active'}
              </span>
            </div>

            {hasUnsavedMainComingSoon && !isSavingMain && (
              <span className="text-[11px] font-medium text-amber-700">
                Unsaved change — click &ldquo;Save Changes&rdquo; to save permanently.
              </span>
            )}
            {mainSaveError && (
              <span className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded">
                Save failed: {mainSaveError}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 10 Subcategories Selector Navigation Tabs */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="text-[11px] font-sans uppercase font-bold tracking-wider text-stone-400 px-1 mb-2.5 flex items-center justify-between">
          <span>Select Subcategory to Manage (10 Official Categories):</span>
          <span className="text-[#B91C1C] font-mono text-xs">
            {currentSub.name} Selected
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
          {accessorySubcategories.map((sub, idx) => {
            const isSelected = sub.id === selectedSubId || sub.name.toLowerCase() === selectedSubId.toLowerCase();
            const totalImgs = (sub.images && sub.images.length) || (sub.image ? 1 : 0);
            const activeImg = sub.image || sub.defaultImage;

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubId(sub.id)}
                className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between group ${
                  isSelected
                    ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-md ring-2 ring-[#B91C1C]/20'
                    : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100 hover:border-stone-300'
                }`}
              >
                {/* Thumbnail Preview */}
                <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-stone-900 mb-2 relative border border-black/10">
                  {activeImg ? (
                    <img
                      src={activeImg}
                      alt={sub.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-stone-400">
                      {sub.symbol}
                    </div>
                  )}
                  <span
                    className={`absolute top-1 left-1 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-xs ${
                      isSelected ? 'bg-black/80 text-white' : 'bg-black/60 text-white'
                    }`}
                  >
                    {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                  </span>
                  <span
                    className={`absolute bottom-1 right-1 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-xs ${
                      isSelected ? 'bg-white text-[#B91C1C]' : 'bg-stone-900/80 text-white'
                    }`}
                  >
                    {totalImgs} img{totalImgs === 1 ? '' : 's'}
                  </span>
                </div>

                {/* Subcategory Label */}
                <div>
                  <h4 className="font-serif text-xs font-bold leading-tight truncate">
                    {sub.name}
                  </h4>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span
                      className={`text-[9px] font-mono truncate ${
                        isSelected ? 'text-white/80' : 'text-stone-500'
                      }`}
                    >
                      {sub.symbol}
                    </span>
                    {sub.comingSoon && (
                      <span
                        className={`text-[8px] font-sans font-bold uppercase px-1 py-0.2 rounded shrink-0 ${
                          isSelected
                            ? 'bg-amber-300 text-stone-950'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}
                      >
                        Soon
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Subcategory Editing Module */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        {/* Subcategory Header Banner */}
        <div className="p-5 sm:p-6 border-b border-stone-100 bg-stone-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#211C1D] text-[#C9AA72] flex items-center justify-center font-serif font-bold text-lg shadow-sm shrink-0 border border-[#C9AA72]/30">
              {currentSub.symbol}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 bg-stone-200 text-stone-700 rounded-md">
                  Subcategory #{accessorySubcategories.findIndex((s) => s.id === currentSub.id) + 1}
                </span>
                <span className="text-xs text-stone-400 font-mono">ID: {currentSub.id}</span>
              </div>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
                {currentSub.name}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => navigate('accessories', undefined, 'accessories', currentSub.name)}
              className="py-2 px-3.5 bg-white border border-stone-200 hover:border-[#B91C1C] hover:text-[#B91C1C] text-stone-700 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#B91C1C]" />
              <span>Preview on Store</span>
            </button>
            {confirmResetSub ? (
              <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl">
                <span className="text-[11px] font-semibold text-rose-800">Reset defaults?</span>
                <button
                  type="button"
                  onClick={handleResetCurrent}
                  className="px-2.5 py-1 bg-[#B91C1C] text-white text-[11px] font-bold rounded-lg cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetSub(false)}
                  className="px-2 py-1 bg-white border border-stone-200 text-stone-600 text-[11px] font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetSub(true)}
                className="py-2 px-3.5 bg-white border border-stone-200 hover:bg-stone-100 text-stone-600 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-stone-400" />
                <span>Reset Defaults</span>
              </button>
            )}
          </div>
        </div>

        {/* Subcategory Coming Soon Control */}
        <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-bold text-[#B91C1C]">
              Subcategory Setting
            </span>
            <h4 className="font-serif text-sm sm:text-base font-bold text-stone-900">
              Subcategory Name: {currentSub.name}
            </h4>
            <p className="text-xs text-stone-500 mt-0.5">
              Control if the {currentSub.name} subcategory displays Coming Soon or live products on the website.
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs sm:text-sm font-bold text-stone-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(draftComingSoon)}
                  onChange={(e) => {
                    setDraftComingSoon(e.target.checked);
                    setHasUnsavedChanges(true);
                    setHasSaved(false);
                    setSubSaveError(null);
                  }}
                  className="w-4 h-4 text-[#B91C1C] rounded border-stone-300 focus:ring-[#B91C1C] cursor-pointer"
                />
                <span>Show Coming Soon</span>
              </label>

              <button
                type="button"
                onClick={handleSaveSubcategory}
                disabled={isSaving}
                className="py-1.5 px-3.5 bg-[#B91C1C] hover:bg-[#881337] active:scale-[0.99] text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-xs disabled:opacity-60"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>

              <span
                className={`text-[11px] font-semibold px-2.5 py-1 rounded border ${
                  draftComingSoon
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-300'
                }`}
              >
                {draftComingSoon
                  ? hasUnsavedChanges
                    ? 'Pending Save: Coming Soon'
                    : '✓ Saved: Coming Soon Active (Products Hidden)'
                  : hasUnsavedChanges
                  ? 'Pending Save: Live Products'
                  : '✓ Saved: Live Products Active'}
              </span>
            </div>
            {subSaveError && (
              <span className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded">
                Save failed: {subSaveError}
              </span>
            )}
          </div>
        </div>

        {/* Editing Grid: Cover Photo Left, Multi-Image Gallery Right */}
        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column (5 cols): Cover Image Management */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-serif text-base font-bold text-stone-900">
                  Primary Cover Photo
                </h4>
                <p className="text-xs text-stone-500 font-sans">
                  The hero photo displayed on the storefront category card.
                </p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-[#C9AA72]/20 text-[#211C1D] px-2 py-0.5 rounded-full border border-[#C9AA72]/40">
                Hero Card (3:4)
              </span>
            </div>

            {/* Main Cover Image Preview */}
            <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-stone-950 border border-stone-200 shadow-md group">
              {draftCoverImage ? (
                <img
                  src={draftCoverImage}
                  alt={currentSub.name}
                  className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 p-6 text-center">
                  <ImageIcon className="w-12 h-12 mb-2 opacity-50" />
                  <span className="text-xs font-medium">No cover image uploaded</span>
                </div>
              )}

              {/* Overlay vignette */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

              {/* Top pill badge */}
              <div className="absolute top-3 left-3 pointer-events-none">
                <span className="text-[10px] font-mono font-bold px-2 py-1 bg-black/75 text-amber-300 rounded-md backdrop-blur-xs flex items-center gap-1.5 border border-white/10">
                  <Star className="w-3 h-3 fill-amber-300" />
                  <span>STOREFRONT COVER</span>
                </span>
              </div>

              {/* Bottom quick overlay buttons */}
              <div className="absolute bottom-3 inset-x-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => coverFileInputRef.current?.click()}
                  disabled={isUploading}
                  className="flex-1 py-2 px-3 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Uploading...' : 'Replace Cover'}</span>
                </button>
              </div>
            </div>

            {/* Direct Device Upload & URL inputs for Cover */}
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
              <span className="text-xs font-bold text-stone-800 uppercase tracking-wider block">
                Update Cover Photo:
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => coverFileInputRef.current?.click()}
                  disabled={isUploading}
                  className="py-2.5 px-3 bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold rounded-xl border border-stone-300 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <Upload className="w-4 h-4 text-[#B91C1C]" />
                  <span>Gallery / Device</span>
                </button>
                <button
                  type="button"
                  onClick={() => coverCameraInputRef.current?.click()}
                  disabled={isUploading}
                  className="py-2.5 px-3 bg-white hover:bg-stone-100 text-stone-800 text-xs font-bold rounded-xl border border-stone-300 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                >
                  <Camera className="w-4 h-4 text-[#B91C1C]" />
                  <span>Take Photo</span>
                </button>
              </div>

              {/* URL paste input */}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  placeholder="Or paste direct image URL (https://...)"
                  value={coverUrlInput}
                  onChange={(e) => setCoverUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSetCoverUrl()}
                  className="w-full sm:flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl text-stone-800 focus:outline-none focus:border-[#B91C1C]"
                />
                <button
                  type="button"
                  onClick={handleSetCoverUrl}
                  className="py-2 px-3.5 bg-[#211C1D] hover:bg-black text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Tagline / Subtitle Editor */}
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
              <label htmlFor="tagline-input" className="block text-xs font-bold text-stone-800 uppercase tracking-wider">
                Storefront Subtitle / Tagline:
              </label>
              <input
                id="tagline-input"
                type="text"
                value={draftTagline}
                onChange={(e) => {
                  setDraftTagline(e.target.value);
                  setHasUnsavedChanges(true);
                  setHasSaved(false);
                }}
                placeholder="e.g. Artisanal Brass, Kundan & Silver Accents"
                className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-xl text-stone-800 focus:outline-none focus:border-[#B91C1C]"
              />
            </div>
          </div>

          {/* Right Column (7 cols): Multi-Image Gallery Management */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-stone-100">
              <div>
                <h4 className="font-serif text-base font-bold text-stone-900">
                  Multiple Images Gallery ({draftImages.length})
                </h4>
                <p className="text-xs text-stone-500 font-sans">
                  Add multiple photos for this subcategory. You can replace, delete, or star any photo as cover.
                </p>
              </div>

              {/* Upload Multiple Action */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => multipleFileInputRef.current?.click()}
                  disabled={isUploading}
                  className="py-2 px-3.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Photos (Gallery)</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryCameraInputRef.current?.click()}
                  disabled={isUploading}
                  className="py-2 px-3.5 bg-stone-900 hover:bg-black text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Camera className="w-4 h-4 text-[#C9AA72]" />
                  <span>Camera</span>
                </button>
              </div>
            </div>

            {/* Add Image via URL input */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                placeholder="Paste web image URL to add to gallery (https://...)"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddImageUrl()}
                className="w-full sm:flex-1 min-w-0 px-3.5 py-2.5 text-xs bg-stone-50 border border-stone-200 rounded-xl text-stone-800 focus:outline-none focus:border-[#B91C1C]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="py-2.5 px-4 bg-stone-800 hover:bg-black text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0"
              >
                + Add Image URL
              </button>
            </div>

            {/* Gallery Grid */}
            {draftImages.length === 0 ? (
              <div className="p-12 text-center border-2 border-dashed border-stone-200 rounded-2xl bg-stone-50/50">
                <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                <h5 className="font-serif text-sm font-bold text-stone-700">
                  No Additional Images Yet
                </h5>
                <p className="text-xs text-stone-500 max-w-sm mx-auto mt-1 mb-4">
                  Upload multiple photos from your phone or laptop to create a rich visual showcase for {currentSub.name}.
                </p>
                <button
                  type="button"
                  onClick={() => multipleFileInputRef.current?.click()}
                  className="py-2 px-4 bg-[#B91C1C] text-white text-xs font-bold rounded-xl hover:bg-[#991B1B] transition-colors cursor-pointer"
                >
                  Upload First Image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {draftImages.map((imgUrl, idx) => {
                  const isCurrentCover = draftCoverImage === imgUrl;

                  return (
                    <div
                      key={`gallery-${idx}-${imgUrl}`}
                      className={`relative aspect-[3/4] rounded-xl overflow-hidden bg-stone-900 border-2 transition-all group ${
                        isCurrentCover
                          ? 'border-amber-400 ring-2 ring-amber-400/30 shadow-sm'
                          : 'border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${currentSub.name} photo ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />

                      {/* Cover Badge */}
                      {isCurrentCover && (
                        <div className="absolute top-2 left-2 z-10">
                          <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-400 text-stone-900 shadow-xs flex items-center gap-1">
                            <Star className="w-2.5 h-2.5 fill-stone-900" />
                            <span>COVER</span>
                          </span>
                        </div>
                      )}

                      {/* Sequence Badge */}
                      <div className="absolute top-2 right-2 z-10 pointer-events-none">
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-xs bg-black/70 text-white font-bold backdrop-blur-xs">
                          #{idx + 1}
                        </span>
                      </div>

                      {/* Action buttons overlay — always touch accessible on mobile */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2.5 gap-1.5">
                        {!isCurrentCover && (
                          <button
                            type="button"
                            onClick={() => handleSetAsCover(imgUrl)}
                            className="w-full py-1.5 px-2 bg-amber-400 hover:bg-amber-300 text-stone-900 rounded-lg text-[10px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-xs"
                            title="Set as primary cover image"
                          >
                            <Star className="w-3 h-3 fill-stone-900" />
                            <span>Set as Cover</span>
                          </button>
                        )}

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewLightboxUrl(imgUrl)}
                            className="p-1.5 bg-white/90 hover:bg-white text-stone-800 rounded-lg transition-colors cursor-pointer"
                            title="Preview photo"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReplaceTargetIdx(idx);
                              replaceFileInputRef.current?.click();
                            }}
                            className="flex-1 py-1.5 px-2 bg-white/90 hover:bg-white text-stone-900 rounded-lg text-[10px] font-bold transition-colors flex items-center justify-center gap-1 cursor-pointer"
                            title="Replace with new photo"
                          >
                            <Upload className="w-3 h-3 text-[#B91C1C]" />
                            <span>Replace</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors cursor-pointer"
                            title="Delete image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Persistent Save Changes Bar for Subcategory */}
            <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-stone-50 p-4 rounded-xl">
              <div className="flex items-center gap-2">
                {hasUnsavedChanges ? (
                  <span className="text-xs text-amber-700 font-medium flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                    Unsaved changes for {currentSub.name}
                  </span>
                ) : (
                  <span className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    {currentSub.name} is permanently up-to-date in Cloud Firestore
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveSubcategory}
                disabled={isSaving}
                className={`w-full sm:w-auto py-3 px-6 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md ${
                  hasUnsavedChanges
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white ring-2 ring-[#B91C1C]/30'
                    : 'bg-[#211C1D] hover:bg-black text-white'
                }`}
              >
                {isSaving ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 text-amber-300" />
                )}
                <span>
                  {isSaving
                    ? 'Saving to Cloud...'
                    : `Save Changes for ${currentSub.name} Permanently`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Photo Preview Lightbox */}
      {previewLightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewLightboxUrl(null)}
        >
          <div
            className="relative max-w-2xl w-full max-h-[90dvh] bg-stone-950 rounded-2xl overflow-hidden border border-white/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewLightboxUrl(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center border border-white/20 cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewLightboxUrl}
              alt="Accessory preview"
              className="w-full max-h-[85dvh] object-contain mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
};
