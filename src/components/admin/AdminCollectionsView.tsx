import React, { useState, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { CollectionItem } from '../../types';
import {
  uploadMediaPermanently,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import {
  Layers,
  PlusCircle,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Camera,
  Image as ImageIcon,
  Check,
  X,
  Eye,
  RotateCcw,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export const AdminCollectionsView: React.FC = () => {
  const {
    collections,
    addCollection,
    updateCollection,
    deleteCollection,
    toggleCollectionEnabled,
    reorderCollections,
    resetCollections,
    showToast,
  } = useStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const openAddModal = () => {
    setEditingId(null);
    setTitle('');
    setTagline('');
    setDescription('');
    setImage('https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80');
    setCustomImageUrl('');
    setIsModalOpen(true);
  };

  const openEditModal = (col: CollectionItem) => {
    setEditingId(col.id);
    setTitle(col.title);
    setTagline(col.tagline);
    setDescription(col.description);
    setImage(col.image);
    setCustomImageUrl('');
    setIsModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFileCandidate(file)) {
      showToast('Please upload a valid image file (PNG, JPG, WebP, HEIC).', 'error');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showToast('Image size should be under 25MB.', 'error');
      return;
    }

    try {
      showToast('Optimizing & uploading collection image...', 'info');
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'category',
        profile: 'category',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      setImage(permanentUrl);
      showToast(
        optSummary
          ? `Collection image saved! ${formatOptimizationNotice(optSummary)}`
          : 'Collection image uploaded permanently!',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to upload image', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyUrl = () => {
    if (!customImageUrl.trim()) {
      showToast('Please enter an image URL.', 'error');
      return;
    }
    setImage(customImageUrl.trim());
    setCustomImageUrl('');
    showToast('Image URL applied.', 'info');
  };

  const handleSave = () => {
    if (!title.trim()) {
      showToast('Please enter a collection title.', 'error');
      return;
    }

    if (editingId) {
      updateCollection(editingId, {
        title: title.trim().toUpperCase(),
        tagline: tagline.trim(),
        description: description.trim(),
        image: image || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
      });
      showToast(`Collection "${title.toUpperCase()}" updated successfully!`, 'success');
    } else {
      addCollection({
        title: title.trim().toUpperCase(),
        slug: title.trim().toLowerCase().replace(/\s+/g, '-'),
        tagline: tagline.trim(),
        description: description.trim(),
        image: image || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
        featuredProductCount: 12,
        enabled: true,
      });
      showToast(`Collection "${title.toUpperCase()}" added to Explore Our Collection slider!`, 'success');
    }

    setIsModalOpen(false);
  };

  const handleDelete = (col: CollectionItem) => {
    if (collections.length <= 1) {
      showToast('You must keep at least one collection in the slider.', 'error');
      return;
    }
    deleteCollection(col.id);
    showToast(`Collection "${col.title}" removed.`, 'info');
  };

  const handleResetDefaults = () => {
    resetCollections();
    showToast('Collections reset to default settings.', 'info');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Header */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-full mb-2">
            <Layers className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#B91C1C] font-semibold">
              Explore Our Collection Navigation
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            Collections Management
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans mt-1">
            Manage all cards inside the &ldquo;Explore Our Collection&rdquo; four-card navigation. Add new collections, upload images, reorder sequence, and enable/disable collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-[#C9AA72]" />
            <span>Add New Collection</span>
          </button>
        </div>
      </div>

      {/* Collections List Table / Cards */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-stone-900">
              Active Collections ({collections.length})
            </span>
            <span className="text-xs text-stone-400 font-sans">
              (Slides in right-to-left order on mobile)
            </span>
          </div>
        </div>

        <div className="divide-y divide-stone-100">
          {collections.map((col, idx) => {
            const isEnabled = col.enabled !== false;
            return (
              <div
                key={col.id}
                className={`p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  isEnabled ? 'bg-white hover:bg-stone-50/50' : 'bg-stone-50/80 opacity-60'
                }`}
              >
                {/* Left: Thumbnail & Info */}
                <div className="flex items-center gap-4 flex-1">
                  {/* Order Badge */}
                  <div className="flex flex-col items-center justify-center w-7 h-7 rounded-full bg-stone-100 text-stone-600 font-mono text-xs font-bold shrink-0">
                    {idx + 1}
                  </div>

                  {/* Thumbnail */}
                  <div className="w-16 h-20 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0 relative">
                    <img
                      src={col.image}
                      alt={col.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-serif font-bold text-base text-stone-900 tracking-wide">
                        {col.title}
                      </h4>
                      {isEnabled ? (
                        <span className="text-[10px] uppercase font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Active in Slider
                        </span>
                      ) : (
                        <span className="text-[10px] uppercase font-semibold text-stone-500 bg-stone-200 px-2 py-0.5 rounded-full">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#B91C1C] font-semibold tracking-wider uppercase">
                      {col.tagline || 'Curated Collection'}
                    </p>
                    <p className="text-xs text-stone-500 font-sans line-clamp-2 max-w-xl">
                      {col.description}
                    </p>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
                  {/* Move Up / Down */}
                  <div className="flex items-center border border-stone-200 rounded-lg overflow-hidden bg-white">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => reorderCollections(col.id, 'up')}
                      className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent"
                      title="Move slide left / earlier"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-[1px] h-4 bg-stone-200" />
                    <button
                      type="button"
                      disabled={idx === collections.length - 1}
                      onClick={() => reorderCollections(col.id, 'down')}
                      className="p-2 text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent"
                      title="Move slide right / later"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Enable / Disable */}
                  <button
                    type="button"
                    onClick={() => toggleCollectionEnabled(col.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      isEnabled
                        ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {isEnabled ? 'Disable' : 'Enable'}
                  </button>

                  {/* Edit */}
                  <button
                    type="button"
                    onClick={() => openEditModal(col)}
                    className="p-2 text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                    title="Edit Collection"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Edit</span>
                  </button>

                  {/* Delete */}
                  <button
                    type="button"
                    onClick={() => handleDelete(col)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg text-xs transition-colors"
                    title="Delete Collection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Collection Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-2xl max-w-xl w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-8 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#B91C1C]" />
                <h3 className="font-serif text-xl font-bold text-stone-900">
                  {editingId ? 'Edit Collection Slide' : 'Add New Collection Slide'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-stone-400 hover:text-stone-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Fields */}
            <div className="space-y-4">
              {/* Collection Title */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Collection Title (Displayed on Slide)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. EVERYDAY EDIT, FESTIVE EDIT"
                  className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-sm font-serif font-bold uppercase focus:outline-none focus:border-[#B91C1C]"
                />
              </div>

              {/* Tagline */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Tagline (Small upper text)
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Contemporary Daily Essentials"
                  className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-xs focus:outline-none focus:border-[#B91C1C]"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description of this collection..."
                  className="w-full px-3.5 py-2 border border-stone-200 rounded-lg text-xs leading-relaxed focus:outline-none focus:border-[#B91C1C]"
                />
              </div>

              {/* Image Upload & Preview */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700">
                  Collection Image
                </label>

                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-24 h-32 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 relative">
                    {image ? (
                      <img
                        src={image}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                        No image
                      </div>
                    )}
                  </div>

                  <div className="w-full sm:flex-1 space-y-2.5 min-w-0">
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

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="py-2 px-3 bg-stone-900 hover:bg-black text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#C9AA72]" />
                        <span>Gallery / Device</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="py-2 px-3 bg-stone-800 hover:bg-black text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
                        <span>Camera</span>
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                      <input
                        type="url"
                        value={customImageUrl}
                        onChange={(e) => setCustomImageUrl(e.target.value)}
                        placeholder="Or enter web image URL..."
                        className="w-full sm:flex-1 min-w-0 px-2.5 py-1.5 border border-stone-200 rounded-lg text-xs focus:outline-none focus:border-[#B91C1C]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyUrl}
                        className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-stone-200 text-stone-600 hover:bg-stone-50 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Check className="w-4 h-4 text-[#C9AA72]" />
                <span>Save Collection</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
