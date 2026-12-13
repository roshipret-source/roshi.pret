import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { HerbalEssenceSettings, HerbalEssenceSlide } from '../../types';
import { INITIAL_HERBAL_ESSENCE_SETTINGS } from '../../data/mockData';
import {
  uploadMediaPermanently,
  isImageFileCandidate,
  isVideoFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import {
  Droplets,
  Save,
  RotateCcw,
  Upload,
  Camera,
  Eye,
  CheckCircle,
  Tag,
  Sparkles,
  Link,
  ShieldCheck,
  Star,
  ExternalLink,
  Image as ImageIcon,
  DollarSign,
  AlertCircle,
  Plus,
  Trash2,
  Layers,
} from 'lucide-react';
import { HairCareSubcategoriesMediaManager } from './HairCareSubcategoriesMediaManager';

interface AdminHerbalEssenceViewProps {
  initialTab?: 'section' | 'subcategories';
}

export const AdminHerbalEssenceView: React.FC<AdminHerbalEssenceViewProps> = ({
  initialTab = 'section',
}) => {
  const [activeViewTab, setActiveViewTab] = useState<'section' | 'subcategories'>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveViewTab(initialTab);
    }
  }, [initialTab]);

  const {
    herbalEssenceSettings,
    updateHerbalEssenceSettings,
    resetHerbalEssenceSettings,
    showToast,
    navigate,
  } = useStore();

  const [formData, setFormData] = useState<HerbalEssenceSettings>({
    ...herbalEssenceSettings,
  });

  const [customImageUrl, setCustomImageUrl] = useState('');
  const [slideUploadIdx, setSlideUploadIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const slideFileInputRef = useRef<HTMLInputElement>(null);

  // Sync when store settings change externally
  useEffect(() => {
    setFormData({ ...herbalEssenceSettings });
  }, [herbalEssenceSettings]);

  // Handle text & boolean fields
  const handleChange = (field: keyof HerbalEssenceSettings, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle benefits update
  const handleBenefitChange = (index: number, key: 'title' | 'desc', val: string) => {
    setFormData((prev) => {
      const updated = [...(prev.benefits || [])];
      if (updated[index]) {
        updated[index] = { ...updated[index], [key]: val };
      }
      return { ...prev, benefits: updated };
    });
  };

  // Handle slide updates
  const handleAddSlide = () => {
    const newSlide: HerbalEssenceSlide = {
      id: `slide-${Date.now()}`,
      imageUrl:
        formData.imageUrl ||
        'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=1200&q=80',
      title: 'New Herbal Essence Promotion',
      badge: 'Special Offer',
      highlight: 'Limited Drop',
      description: 'Exclusive organic hair care promotional feature.',
      rating: '4.95 / 5',
      reviewsCount: '(25 reviews)',
      price: formData.price || 2450,
      tag: 'New Promotion',
    };
    setFormData((prev) => ({
      ...prev,
      slides: [...(prev.slides || []), newSlide],
    }));
    showToast('New promotional advertisement slide added. Click Save to publish.', 'info');
  };

  const handleUpdateSlide = (index: number, key: keyof HerbalEssenceSlide, val: any) => {
    setFormData((prev) => {
      const updated = [...(prev.slides || [])];
      if (updated[index]) {
        updated[index] = { ...updated[index], [key]: val };
      }
      return { ...prev, slides: updated };
    });
  };

  const handleRemoveSlide = (index: number) => {
    setFormData((prev) => {
      const updated = [...(prev.slides || [])];
      updated.splice(index, 1);
      return { ...prev, slides: updated };
    });
    showToast('Slide removed.', 'info');
  };

  // Media file upload (Images & Videos)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImg = isImageFileCandidate(file);
    const isVid = isVideoFileCandidate(file);

    if (!isImg && !isVid) {
      showToast('Please select a valid image or video file (JPG, PNG, WebP, HEIC, MP4, WebM, MOV).', 'error');
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      showToast('Media size should be under 100MB.', 'error');
      return;
    }

    try {
      showToast(`${isVid ? 'Uploading video' : 'Optimizing & uploading photo'} permanently...`, 'info');
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'haircare',
        profile: isVid ? undefined : 'banner',
      });
      const optSummary = !isVid ? getOptimizationSummaryForUrl(permanentUrl) : null;
      setFormData((prev) => ({ ...prev, imageUrl: permanentUrl }));
      showToast(
        optSummary
          ? `Photo uploaded! ${formatOptimizationNotice(optSummary)} · Click "Save Changes" to publish.`
          : `${isVid ? 'Video' : 'Photo'} uploaded permanently! Click "Save Changes" to publish.`,
        'success'
      );
    } catch (err: any) {
      showToast(`Upload failed: ${err.message}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Direct mobile upload for individual advertisement carousel slide
  const handleSlideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || slideUploadIdx === null) return;
    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file for this slide.', 'error');
      e.target.value = '';
      return;
    }
    try {
      showToast(`Optimizing & uploading photo for Slide #${slideUploadIdx + 1}...`, 'info');
      const url = await uploadMediaPermanently(file, undefined, {
        entityType: 'haircare',
        profile: 'product',
      });
      const optSummary = getOptimizationSummaryForUrl(url);
      handleUpdateSlide(slideUploadIdx, 'imageUrl', url);
      showToast(
        optSummary
          ? `Slide #${slideUploadIdx + 1} saved! ${formatOptimizationNotice(optSummary)}`
          : `Slide #${slideUploadIdx + 1} image uploaded! Click Save to publish.`,
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to upload slide image.', 'error');
    } finally {
      setSlideUploadIdx(null);
      e.target.value = '';
    }
  };

  // Apply URL input
  const handleApplyUrl = () => {
    if (!customImageUrl.trim()) {
      showToast('Please enter an image URL.', 'error');
      return;
    }
    setFormData((prev) => ({ ...prev, imageUrl: customImageUrl.trim() }));
    setCustomImageUrl('');
    showToast('Image URL applied. Click "Save Changes" to publish.', 'info');
  };

  // Save changes to store & localStorage
  const handleSave = () => {
    updateHerbalEssenceSettings(formData);
    showToast('Herbal Essence Oil section updated successfully and synchronized live!', 'success');
  };

  // Reset to default
  const handleReset = () => {
    resetHerbalEssenceSettings();
    showToast('Herbal Essence Oil section reset to default settings.', 'info');
  };

  // Preset curated herbal oil images
  const PRESET_IMAGES = [
    {
      title: 'Amber Dropper Bottle with Rosemary',
      url: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=1200&q=80',
    },
    {
      title: 'Luxury Botanical Elixir with Green Leaves',
      url: 'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=1200&q=80',
    },
    {
      title: 'Organic Herbal Oil & Natural Botanicals',
      url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Top Section Manager Switcher Tabs */}
      <div className="flex flex-col sm:flex-row border border-stone-200 bg-white p-2 rounded-2xl shadow-xs gap-2">
        <button
          type="button"
          onClick={() => setActiveViewTab('section')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
            activeViewTab === 'section'
              ? 'bg-[#211C1D] text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Droplets className="w-4 h-4 text-[#C9AA72]" />
          <span>Herbal Essence Oil Section (Homepage)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveViewTab('subcategories')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
            activeViewTab === 'subcategories'
              ? 'bg-[#211C1D] text-white shadow-xs'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#C9AA72]" />
          <span>Hair Care Subcategories Media Manager (All 6 Subcategories)</span>
        </button>
      </div>

      {activeViewTab === 'subcategories' ? (
        <HairCareSubcategoriesMediaManager />
      ) : (
        <>
          {/* Top Banner / Header */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-full mb-2">
            <Droplets className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#B91C1C] font-semibold">
              Live Section Manager
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            Herbal Essence Oil Section
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans mt-1">
            Complete content control for the Herbal Essence Oil showcase with multi-slide advertisement carousel. All edits synchronize live to the website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#C9AA72]" />
            <span>Save &amp; Update Live</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Settings & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Form Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* 1. Heading & Description Control */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <Sparkles className="w-4 h-4 text-[#B91C1C]" />
                <span>1. Heading &amp; Description Controls</span>
              </div>
              <span className="text-[11px] text-stone-400 font-mono">Separate text above image</span>
            </div>

            {/* Subheading / Category Badge */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700">
                  Subheading / Badge Text
                </label>
                <label className="flex items-center gap-1.5 text-xs text-stone-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showSubheading}
                    onChange={(e) => handleChange('showSubheading', e.target.checked)}
                    className="rounded text-[#B91C1C] focus:ring-[#B91C1C]"
                  />
                  <span>Show Badge</span>
                </label>
              </div>
              <input
                type="text"
                value={formData.subheading}
                onChange={(e) => handleChange('subheading', e.target.value)}
                placeholder="e.g. Botanical Hair Care"
                className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-xs font-sans focus:outline-none focus:border-[#B91C1C]"
              />
            </div>

            {/* Main Heading */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700">
                  Main Section Heading
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleChange('heading', '')}
                    className="text-[11px] text-stone-400 hover:text-stone-600 underline"
                  >
                    Clear Heading
                  </button>
                  <label className="flex items-center gap-1.5 text-xs text-stone-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.showHeading}
                      onChange={(e) => handleChange('showHeading', e.target.checked)}
                      className="rounded text-[#B91C1C] focus:ring-[#B91C1C]"
                    />
                    <span>Show Heading</span>
                  </label>
                </div>
              </div>
              <input
                type="text"
                value={formData.heading}
                onChange={(e) => handleChange('heading', e.target.value)}
                placeholder="e.g. Herbal Essence Oil"
                className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-sm font-serif font-semibold focus:outline-none focus:border-[#B91C1C]"
              />
              <p className="text-[11px] text-stone-400">
                Current Live Heading: <strong className="text-stone-700">Herbal Essence Oil</strong>. Edit wording or clear if needed.
              </p>
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700">
                  Short Description
                </label>
                <label className="flex items-center gap-1.5 text-xs text-stone-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showDescription}
                    onChange={(e) => handleChange('showDescription', e.target.checked)}
                    className="rounded text-[#B91C1C] focus:ring-[#B91C1C]"
                  />
                  <span>Show Description</span>
                </label>
              </div>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Enter a professional description about the Herbal Essence Oil..."
                className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-xs font-sans focus:outline-none focus:border-[#B91C1C] leading-relaxed"
              />
              <p className="text-[11px] text-stone-400">
                Appears directly underneath the heading and directly above the product image.
              </p>
            </div>
          </div>

          {/* 2. Image Control */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <ImageIcon className="w-4 h-4 text-[#B91C1C]" />
                <span>2. Product Image Controls</span>
              </div>
              <span className="text-[11px] text-emerald-600 font-medium">Visible Image</span>
            </div>

            {/* Upload & URL Buttons */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-stone-700">
                Replace or Upload Image
              </label>

              <div className="space-y-2.5">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <input
                  type="file"
                  ref={slideFileInputRef}
                  accept="image/*"
                  onChange={handleSlideImageUpload}
                  className="hidden"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-stone-900 hover:bg-black text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Gallery / Device</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="px-4 py-2 bg-stone-800 hover:bg-black text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Take Photo</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="url"
                    value={customImageUrl}
                    onChange={(e) => setCustomImageUrl(e.target.value)}
                    placeholder="Paste web image URL..."
                    className="w-full sm:flex-1 min-w-0 px-3 py-1.5 border border-stone-200 rounded-lg text-xs focus:outline-none focus:border-[#B91C1C]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    Apply URL
                  </button>
                </div>
              </div>

              {/* Quick Preset Image Selectors */}
              <div className="pt-2">
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block mb-2">
                  Or select a verified high-resolution herbal oil image:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PRESET_IMAGES.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setFormData((prev) => ({ ...prev, imageUrl: preset.url }));
                        showToast(`Selected "${preset.title}". Click Save to publish.`, 'info');
                      }}
                      className={`p-2 border rounded-xl flex items-center gap-2 text-left transition-all ${
                        formData.imageUrl === preset.url
                          ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                          : 'border-stone-200 hover:border-stone-300 bg-stone-50'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.title}
                        className="w-10 h-10 rounded-md object-cover shrink-0"
                      />
                      <span className="text-[11px] text-stone-700 font-medium line-clamp-2">
                        {preset.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Image Badge text */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Image Corner Badge
                  </label>
                  <input
                    type="text"
                    value={formData.imageBadge}
                    onChange={(e) => handleChange('imageBadge', e.target.value)}
                    placeholder="e.g. 100% Cold-Pressed"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Badge Visibility
                  </label>
                  <label className="flex items-center gap-2 h-9 text-xs text-stone-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.showImageBadge}
                      onChange={(e) => handleChange('showImageBadge', e.target.checked)}
                      className="rounded text-[#B91C1C]"
                    />
                    <span>Show badge next to rating</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* 2B. Multi-Slide Advertisement Carousel Management */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <Sparkles className="w-4 h-4 text-[#B91C1C]" />
                <span>2B. Multi-Slide Advertisement Carousel (Right-to-Left)</span>
              </div>
              <button
                type="button"
                onClick={handleAddSlide}
                className="px-3 py-1.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Slide</span>
              </button>
            </div>

            <p className="text-xs text-stone-500 font-sans">
              Manage promotional slides for the Herbal Essence Oil advertisement carousel. Slides automatically move from right to left with smooth pausing and touch swipe.
            </p>

            <div className="space-y-4">
              {(formData.slides && formData.slides.length > 0
                ? formData.slides
                : INITIAL_HERBAL_ESSENCE_SETTINGS.slides || []
              ).map((slide, sIdx) => (
                <div
                  key={slide.id || sIdx}
                  className="p-4 bg-stone-50 rounded-xl border border-stone-200/80 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={slide.imageUrl}
                        alt={slide.title}
                        className="w-10 h-10 rounded-md object-cover border border-stone-200 shrink-0"
                      />
                      <div>
                        <span className="text-xs font-bold text-[#B91C1C] uppercase tracking-wider block">
                          Slide #{sIdx + 1}
                        </span>
                        <span className="text-xs text-stone-700 font-medium line-clamp-1">
                          {slide.title}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlide(sIdx)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title="Delete Slide"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-semibold text-stone-600">
                          Slide Photo / URL
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setSlideUploadIdx(sIdx);
                            slideFileInputRef.current?.click();
                          }}
                          className="text-[11px] font-semibold text-[#B91C1C] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Upload Photo</span>
                        </button>
                      </div>
                      <input
                        type="url"
                        value={slide.imageUrl}
                        onChange={(e) =>
                          handleUpdateSlide(sIdx, 'imageUrl', e.target.value)
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-stone-600">
                        Slide Title
                      </label>
                      <input
                        type="text"
                        value={slide.title}
                        onChange={(e) =>
                          handleUpdateSlide(sIdx, 'title', e.target.value)
                        }
                        placeholder="Promotion title..."
                        className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-stone-600">
                        Top Left Badge
                      </label>
                      <input
                        type="text"
                        value={slide.badge || ''}
                        onChange={(e) =>
                          handleUpdateSlide(sIdx, 'badge', e.target.value)
                        }
                        placeholder="e.g. 100% Cold-Pressed"
                        className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-stone-600">
                        Top Right Highlight
                      </label>
                      <input
                        type="text"
                        value={slide.highlight || ''}
                        onChange={(e) =>
                          handleUpdateSlide(sIdx, 'highlight', e.target.value)
                        }
                        placeholder="e.g. Save PKR 400"
                        className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[11px] font-semibold text-stone-600">
                        Short Description
                      </label>
                      <input
                        type="text"
                        value={slide.description || ''}
                        onChange={(e) =>
                          handleUpdateSlide(sIdx, 'description', e.target.value)
                        }
                        placeholder="Brief promo details..."
                        className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Price Tag Controls */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <DollarSign className="w-4 h-4 text-[#B91C1C]" />
                <span>3. Price Tag Controls</span>
              </div>
              <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={formData.showPrice}
                  onChange={(e) => handleChange('showPrice', e.target.checked)}
                  className="rounded text-[#B91C1C]"
                />
                <span>Show Price Tag</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  Current Price (PKR)
                </label>
                <input
                  type="text"
                  value={formData.price}
                  onChange={(e) => handleChange('price', e.target.value)}
                  placeholder="2450"
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm font-mono font-bold text-[#B91C1C]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  Original / Previous Price (PKR)
                </label>
                <input
                  type="text"
                  value={formData.originalPrice || ''}
                  onChange={(e) => handleChange('originalPrice', e.target.value)}
                  placeholder="2850"
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg text-sm font-mono text-stone-500"
                />
              </div>
            </div>
          </div>

          {/* 4. Offer & Promotion Controls */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <Tag className="w-4 h-4 text-[#B91C1C]" />
                <span>4. Offer &amp; Promotional Controls</span>
              </div>
              <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={formData.showOffer}
                  onChange={(e) => handleChange('showOffer', e.target.checked)}
                  className="rounded text-[#B91C1C]"
                />
                <span>Show Offer Tag</span>
              </label>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  Offer Badge / Pill Text (Displayed next to price)
                </label>
                <input
                  type="text"
                  value={formData.offerBadge}
                  onChange={(e) => handleChange('offerBadge', e.target.value)}
                  placeholder="e.g. Save PKR 400 · Available in 100ml & 200ml"
                  className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Offer Title / Heading
                  </label>
                  <input
                    type="text"
                    value={formData.offerHeading || ''}
                    onChange={(e) => handleChange('offerHeading', e.target.value)}
                    placeholder="e.g. Limited Time Botanical Offer"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Offer Text (e.g. Flat 20% Off)
                  </label>
                  <input
                    type="text"
                    value={formData.offerText || ''}
                    onChange={(e) => handleChange('offerText', e.target.value)}
                    placeholder="e.g. Flat 20% Off"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Discount Percentage (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.discountPercentage || ''}
                    onChange={(e) => handleChange('discountPercentage', e.target.value)}
                    placeholder="e.g. 14% or 20%"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Discount Amount (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.discountAmount || ''}
                    onChange={(e) => handleChange('discountAmount', e.target.value)}
                    placeholder="e.g. 400"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  Promotional Message / Validity Note
                </label>
                <input
                  type="text"
                  value={formData.promotionalMessage || ''}
                  onChange={(e) => handleChange('promotionalMessage', e.target.value)}
                  placeholder="e.g. Limited stock available · Handcrafted fresh in Lahore atelier"
                  className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-xs"
                />
              </div>
            </div>
          </div>

          {/* 5. Button Controls */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <Link className="w-4 h-4 text-[#B91C1C]" />
                <span>5. Button &amp; Action Controls</span>
              </div>
              <span className="text-[11px] text-stone-400">Click routing</span>
            </div>

            {/* Primary Button */}
            <div className="p-3.5 bg-stone-50 rounded-xl space-y-3 border border-stone-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800">Primary Button (Red)</span>
                <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showPrimaryButton}
                    onChange={(e) => handleChange('showPrimaryButton', e.target.checked)}
                    className="rounded text-[#B91C1C]"
                  />
                  <span>Show Button</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={formData.primaryButtonText}
                    onChange={(e) => handleChange('primaryButtonText', e.target.value)}
                    placeholder="SHOP NOW"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Button Destination
                  </label>
                  <select
                    value={formData.primaryButtonLink}
                    onChange={(e) => handleChange('primaryButtonLink', e.target.value)}
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                  >
                    <option value="product-detail">Herbal Oil Product Detail Page</option>
                    <option value="shop">Main Shop / Catalog</option>
                    <option value="checkout">Direct Checkout</option>
                    <option value="cart">Cart Drawer / Page</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Secondary Button */}
            <div className="p-3.5 bg-stone-50 rounded-xl space-y-3 border border-stone-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800">Secondary Button (Dark)</span>
                <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showSecondaryButton}
                    onChange={(e) => handleChange('showSecondaryButton', e.target.checked)}
                    className="rounded text-[#B91C1C]"
                  />
                  <span>Show Button</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={formData.secondaryButtonText}
                    onChange={(e) => handleChange('secondaryButtonText', e.target.value)}
                    placeholder="INSTANT BUY NOW"
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Button Destination
                  </label>
                  <select
                    value={formData.secondaryButtonLink}
                    onChange={(e) => handleChange('secondaryButtonLink', e.target.value)}
                    className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs bg-white"
                  >
                    <option value="checkout">Direct Checkout (Instant Order)</option>
                    <option value="cart">Cart Page</option>
                    <option value="product-detail">Product Detail Page</option>
                    <option value="shop">Shop Page</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* 6. Benefits & Guarantee Control */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>6. Key Benefits &amp; Trust Guarantee</span>
              </div>
              <label className="flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={formData.showBenefits}
                  onChange={(e) => handleChange('showBenefits', e.target.checked)}
                  className="rounded text-[#B91C1C]"
                />
                <span>Show Benefits Grid</span>
              </label>
            </div>

            {/* 4 Benefits editable */}
            <div className="space-y-3">
              {formData.benefits?.map((benefit, idx) => (
                <div key={idx} className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white text-[10px] font-mono flex items-center justify-center font-bold">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={benefit.title}
                      onChange={(e) => handleBenefitChange(idx, 'title', e.target.value)}
                      placeholder="Benefit title"
                      className="flex-1 px-2.5 py-1 border border-stone-200 rounded-lg text-xs font-semibold bg-white"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={benefit.desc}
                    onChange={(e) => handleBenefitChange(idx, 'desc', e.target.value)}
                    placeholder="Benefit description"
                    className="w-full px-2.5 py-1 border border-stone-200 rounded-lg text-xs font-sans bg-white leading-relaxed"
                  />
                </div>
              ))}
            </div>

            {/* Guarantee text */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700">
                  Trust Badge Text
                </label>
                <input
                  type="text"
                  value={formData.guaranteeText}
                  onChange={(e) => handleChange('guaranteeText', e.target.value)}
                  placeholder="e.g. 100% Chemical & Paraben Free"
                  className="w-full px-3 py-1.5 border border-stone-200 rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-stone-700">
                  Trust Visibility
                </label>
                <label className="flex items-center gap-2 h-9 text-xs text-stone-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.showGuarantee}
                    onChange={(e) => handleChange('showGuarantee', e.target.checked)}
                    className="rounded text-[#B91C1C]"
                  />
                  <span>Show Trust Badge</span>
                </label>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Live Section Preview Card (5 cols sticky) */}
        <div className="lg:col-span-5 sticky top-24 space-y-4">
          
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2 text-stone-900 font-bold text-sm">
                <Eye className="w-4 h-4 text-[#B91C1C]" />
                <span>Live Website Preview</span>
              </div>
              <span className="text-[10px] font-mono uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                Instant Sync
              </span>
            </div>

            {/* Simulated Live Section */}
            <div className="bg-[#FCFAF7] border border-stone-200/80 rounded-2xl p-4 sm:p-5 overflow-hidden">
              
              {/* Separate Text Section ABOVE image */}
              <div className="text-center mb-4">
                {formData.showSubheading && formData.subheading && (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-full mb-1.5">
                    <Droplets className="w-2.5 h-2.5 text-[#B91C1C]" />
                    <span className="text-[9px] uppercase tracking-wider text-[#B91C1C] font-semibold">
                      {formData.subheading}
                    </span>
                  </div>
                )}

                {formData.showHeading && formData.heading && (
                  <h3 className="font-serif text-lg font-semibold text-[#211C1D] leading-tight">
                    {formData.heading}
                  </h3>
                )}

                {formData.showHeading && formData.heading && (
                  <div className="w-8 h-[1.5px] bg-[#C9AA72] mx-auto my-2" />
                )}

                {formData.showDescription && formData.description && (
                  <p className="text-[11px] text-stone-600 font-sans leading-relaxed line-clamp-3">
                    {formData.description}
                  </p>
                )}
              </div>

              {/* Main Card */}
              <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-3.5 space-y-3">
                {/* Visible Image */}
                <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F5EFE6] border border-[#C9AA72]/40 shadow-xs">
                  <img
                    src={formData.imageUrl}
                    alt={formData.imageAlt || formData.heading}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Rating & Badge */}
                {(formData.showRating || (formData.showImageBadge && formData.imageBadge)) && (
                  <div className="flex items-center justify-between text-[10px] text-stone-600 pt-1">
                    {formData.showRating && (
                      <div className="flex items-center gap-1 text-[#C9AA72]">
                        <Star className="w-3 h-3 fill-current" />
                        <span className="text-stone-900 font-bold">{formData.rating || '4.95 / 5'}</span>
                        <span className="text-stone-400">{formData.reviewsCount}</span>
                      </div>
                    )}
                    {formData.showImageBadge && formData.imageBadge && (
                      <span className="text-[9px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                        {formData.imageBadge}
                      </span>
                    )}
                  </div>
                )}

                {/* Price & Offer */}
                {(formData.showPrice || formData.showOffer) && (
                  <div className="flex flex-wrap items-baseline gap-2 pt-1 border-t border-stone-100">
                    {formData.showPrice && (
                      <>
                        <span className="font-mono text-base font-bold text-[#B91C1C]">
                          PKR {formData.price}
                        </span>
                        {formData.originalPrice && (
                          <span className="font-mono text-[10px] text-stone-400 line-through">
                            PKR {formData.originalPrice}
                          </span>
                        )}
                      </>
                    )}
                    {formData.showOffer && (formData.offerBadge || formData.offerText) && (
                      <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                        {formData.offerBadge || formData.offerText}
                      </span>
                    )}
                  </div>
                )}

                {/* Buttons */}
                {(formData.showPrimaryButton || formData.showSecondaryButton) && (
                  <div className="flex gap-2 pt-1">
                    {formData.showPrimaryButton && (
                      <button
                        type="button"
                        className="flex-1 py-2 bg-[#B91C1C] text-white text-[10px] uppercase font-semibold rounded tracking-wider flex items-center justify-center gap-1"
                      >
                        <span>{formData.primaryButtonText || 'Shop Now'}</span>
                      </button>
                    )}
                    {formData.showSecondaryButton && (
                      <button
                        type="button"
                        className="flex-1 py-2 bg-[#211C1D] text-white text-[10px] uppercase font-semibold rounded tracking-wider"
                      >
                        <span>{formData.secondaryButtonText || 'Instant Buy Now'}</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Guarantee */}
                {formData.showGuarantee && formData.guaranteeText && (
                  <div className="flex items-center justify-center gap-1 text-[10px] text-stone-500 pt-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    <span>{formData.guaranteeText}</span>
                  </div>
                )}
              </div>

            </div>

            {/* Bottom Save Action */}
            <div className="pt-2">
              <button
                onClick={handleSave}
                className="w-full py-3 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all"
              >
                <Save className="w-4 h-4 text-[#C9AA72]" />
                <span>Save Changes &amp; Publish Live</span>
              </button>
              <p className="text-[10px] text-stone-400 text-center mt-2">
                Clicking save updates the homepage Herbal Essence section instantly.
              </p>
            </div>
          </div>

        </div>

      </div>
        </>
      )}
    </div>
  );
};
