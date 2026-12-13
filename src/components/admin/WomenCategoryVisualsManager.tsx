import React, { useState, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  uploadMediaPermanently,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import {
  Upload,
  Camera,
  Image as ImageIcon,
  Trash2,
  RotateCcw,
  Check,
  ExternalLink,
  AlertCircle,
  Eye,
  Sparkles,
} from 'lucide-react';
import { APPROVED_WOMEN_CATEGORIES } from '../../data/womenCategories';
import { resolveSubcategoryRepresentativeImage } from '../../data/categoryRepresentativeImages';

interface CategoryConfig {
  id: string;
  name: string;
  tagline: string;
  symbol: string;
  defaultDescription: string;
}

const WOMEN_CATEGORY_CONFIGS: CategoryConfig[] = APPROVED_WOMEN_CATEGORIES.map((c) => ({
  id: c.id,
  name: c.name,
  tagline: c.tagline,
  symbol: c.symbol,
  defaultDescription: c.description,
}));

export const WomenCategoryVisualsManager: React.FC = () => {
  const {
    womenCategoryVisuals,
    updateWomenCategoryVisual,
    removeWomenCategoryVisual,
    resetWomenCategoryVisual,
    resetAllWomenCategoryVisuals,
    navigate,
    showToast,
  } = useStore();

  // Local draft states for each category
  const [draftImages, setDraftImages] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    WOMEN_CATEGORY_CONFIGS.forEach((cat) => {
      initial[cat.id] = womenCategoryVisuals[cat.id]?.image ?? '';
    });
    return initial;
  });

  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const cameraInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Handle file upload from device
  const handleFileUpload = async (categoryId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file (PNG, JPG, WEBP, HEIC, etc.).', 'error');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showToast('Image size should be under 25MB.', 'error');
      return;
    }

    try {
      showToast('Optimizing & uploading category image...', 'info');
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'category',
        entityId: categoryId,
        profile: 'category',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      setDraftImages((prev) => ({ ...prev, [categoryId]: permanentUrl }));
      showToast(
        optSummary
          ? `Uploaded! ${formatOptimizationNotice(optSummary)} · Click "Save Changes" to apply.`
          : 'Category image uploaded permanently! Click "Save Changes" to apply.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to upload image', 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Handle URL change
  const handleApplyUrl = (categoryId: string) => {
    const url = urlInputs[categoryId]?.trim();
    if (!url) return;
    setDraftImages((prev) => ({ ...prev, [categoryId]: url }));
    setUrlInputs((prev) => ({ ...prev, [categoryId]: '' }));
    showToast('Image URL applied to preview. Click "Save Changes" to publish.', 'info');
  };

  // Save changes
  const handleSave = (categoryId: string) => {
    const draft = draftImages[categoryId];
    if (draft === '') {
      removeWomenCategoryVisual(categoryId);
    } else {
      updateWomenCategoryVisual(categoryId, draft);
    }
  };

  // Remove image
  const handleRemove = (categoryId: string) => {
    setDraftImages((prev) => ({ ...prev, [categoryId]: '' }));
    removeWomenCategoryVisual(categoryId);
  };

  // Reset to default
  const handleResetToDefault = (categoryId: string) => {
    resetWomenCategoryVisual(categoryId);
    const defaultImg = womenCategoryVisuals[categoryId]?.defaultImage || '';
    setDraftImages((prev) => ({ ...prev, [categoryId]: defaultImg }));
  };

  // Reset all to default
  const handleResetAll = () => {
    resetAllWomenCategoryVisuals();
    const resetMap: Record<string, string> = {};
    WOMEN_CATEGORY_CONFIGS.forEach((cat) => {
      resetMap[cat.id] = womenCategoryVisuals[cat.id]?.defaultImage || '';
    });
    setDraftImages(resetMap);
    setConfirmResetAll(false);
  };

  return (
    <div className="pt-8 space-y-8">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-stone-800 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 bg-[#B91C1C]/20 border border-[#B91C1C]/40 text-[#B91C1C] rounded">
              <ImageIcon className="w-4 h-4" />
            </span>
            <h2 className="font-serif text-2xl font-medium text-white">Women’s Category Visuals</h2>
          </div>
          <p className="text-xs text-stone-400 max-w-2xl leading-relaxed">
            Upload, replace, remove, and preview icons and mini-images for the Women’s Ready to Wear categories.
            Any saved change automatically appears on the live customer storefront.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('women')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 border border-stone-700 text-stone-300 hover:text-white text-xs transition-colors rounded-xs cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#C9AA72]" />
            <span>Preview on Women’s Page</span>
            <ExternalLink className="w-3 h-3 text-stone-500" />
          </button>

          {confirmResetAll ? (
            <div className="flex items-center gap-1.5 bg-rose-950/70 border border-rose-700/60 px-2.5 py-1 rounded-xs">
              <span className="text-[11px] text-rose-200 font-medium">Reset all defaults?</span>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-2 py-1 bg-[#B91C1C] text-white text-[11px] font-bold rounded-xs cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="px-2 py-1 bg-stone-800 text-stone-300 text-[11px] rounded-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 border border-stone-700 text-stone-400 hover:text-stone-200 text-xs transition-colors rounded-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All to Default</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid of Five Category Management Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {WOMEN_CATEGORY_CONFIGS.map((cat, index) => {
          const visual = womenCategoryVisuals[cat.id];
          const savedImage = visual?.image ?? '';
          const currentDraft = draftImages[cat.id] !== undefined ? draftImages[cat.id] : savedImage;
          const isDirty = currentDraft !== savedImage;
          const hasImage = Boolean(currentDraft && currentDraft.trim() !== '');

          return (
            <div
              key={cat.id}
              className="bg-stone-900 border border-stone-800 rounded-sm p-5 flex flex-col justify-between hover:border-stone-700 transition-colors shadow-xs"
            >
              <div>
                {/* Category Header */}
                <div className="flex items-start justify-between pb-4 border-b border-stone-800 mb-4 gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-stone-400">0{index + 1}.</span>
                      <h3 className="font-serif text-lg font-semibold text-white tracking-wide">
                        {cat.name}
                      </h3>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-stone-800 border border-stone-700 font-mono text-stone-300">
                        {cat.symbol}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mt-0.5">{cat.tagline}</p>
                    <p className="text-[11px] text-stone-400 italic mt-0.5">
                      Visual target: {cat.defaultDescription}
                    </p>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {isDirty ? (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-full animate-pulse">
                        <AlertCircle className="w-2.5 h-2.5" />
                        Unsaved Preview
                      </span>
                    ) : hasImage ? (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full">
                        <Check className="w-2.5 h-2.5" />
                        Live on Store
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-stone-800 border border-stone-700 text-stone-400 rounded-full">
                        No Image
                      </span>
                    )}
                  </div>
                </div>

                {/* Visual Preview Section */}
                <div className="bg-stone-950 p-4 border border-stone-800/80 rounded-sm mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
                      Storefront Appearance Preview
                    </span>
                    <span className="text-[10px] text-stone-400">
                      Card size: 100% responsive
                    </span>
                  </div>

                  {/* Simulated Storefront Category Card Button */}
                  <div className="p-3 bg-[#FCFAF7] border border-stone-300 rounded-sm shadow-2xs max-w-sm">
                    <div className="flex items-center gap-3">
                      {/* Mini-image circle preview */}
                      <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 border border-stone-300 bg-stone-200 ring-1 ring-black/5 shadow-2xs flex items-center justify-center">
                        {hasImage ? (
                          <>
                            <img
                              src={currentDraft}
                              alt={cat.name}
                              className="w-full h-full object-cover object-top"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  resolveSubcategoryRepresentativeImage('women', cat.id);
                              }}
                            />
                            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#211C1D]/85 text-white flex items-center justify-center text-[8px] font-mono leading-none">
                              {cat.symbol}
                            </span>
                          </>
                        ) : (
                          <span className="font-serif font-bold text-stone-700 text-base">
                            {cat.symbol}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <span className="font-serif text-sm font-semibold text-[#211C1D] block truncate leading-tight">
                          {cat.name}
                        </span>
                        <span className="text-[10px] text-stone-500 font-sans block truncate mt-0.5">
                          {cat.tagline}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Upload & Controls */}
                <div className="space-y-3">
                  {/* File Upload Trigger */}
                  <div>
                    <input
                      type="file"
                      ref={(el) => {
                        fileInputRefs.current[cat.id] = el;
                      }}
                      onChange={(e) => handleFileUpload(cat.id, e)}
                      accept="image/*"
                      className="hidden"
                    />
                    <input
                      type="file"
                      ref={(el) => {
                        cameraInputRefs.current[cat.id] = el;
                      }}
                      onChange={(e) => handleFileUpload(cat.id, e)}
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                    />

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current[cat.id]?.click()}
                        className="flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2 px-3 bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold uppercase tracking-wider rounded-xs border border-stone-700 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#C9AA72]" />
                        <span>{hasImage ? 'Gallery / Device' : 'Upload Photo'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => cameraInputRefs.current[cat.id]?.click()}
                        className="flex items-center justify-center gap-1.5 py-2 px-3 bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold uppercase tracking-wider rounded-xs border border-stone-700 transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
                        <span>Camera</span>
                      </button>

                      {hasImage && (
                        <button
                          type="button"
                          onClick={() => handleRemove(cat.id)}
                          className="flex items-center gap-1.5 py-2 px-3 bg-stone-800/80 hover:bg-red-950/60 text-stone-300 hover:text-red-400 text-xs border border-stone-700 hover:border-red-800/60 transition-colors rounded-xs cursor-pointer"
                          title="Remove image completely"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleResetToDefault(cat.id)}
                        className="flex items-center gap-1.5 py-2 px-2.5 bg-stone-800/50 hover:bg-stone-800 text-stone-400 hover:text-stone-200 text-xs border border-stone-700 transition-colors rounded-xs cursor-pointer"
                        title="Restore original default photo"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Reset Default</span>
                      </button>
                    </div>
                  </div>

                  {/* Optional Image URL Input */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Or paste external image URL (https://...)"
                      value={urlInputs[cat.id] || ''}
                      onChange={(e) =>
                        setUrlInputs((prev) => ({ ...prev, [cat.id]: e.target.value }))
                      }
                      className="w-full sm:flex-1 min-w-0 px-3 py-1.5 bg-stone-950 border border-stone-800 text-white text-xs placeholder:text-stone-600 focus:outline-none focus:border-stone-600 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyUrl(cat.id)}
                      disabled={!urlInputs[cat.id]?.trim()}
                      className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-300 hover:text-white text-xs font-medium rounded-xs border border-stone-700 transition-colors cursor-pointer shrink-0"
                    >
                      Apply URL
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom Action Footer */}
              <div className="pt-4 mt-4 border-t border-stone-800 flex items-center justify-between">
                <span className="text-[11px] text-stone-400 font-mono truncate max-w-xs">
                  {hasImage ? (currentDraft.startsWith('data:') ? 'Custom local upload (Data URI)' : currentDraft) : 'No image configured'}
                </span>

                <button
                  type="button"
                  onClick={() => handleSave(cat.id)}
                  disabled={!isDirty}
                  className={`flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-wider font-semibold rounded-xs transition-all ${
                    isDirty
                      ? 'bg-[#B91C1C] hover:bg-[#7F1D1D] text-white shadow-xs animate-bounce-once'
                      : 'bg-stone-800 text-stone-400 cursor-default'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isDirty ? 'Save Changes' : 'Saved'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
