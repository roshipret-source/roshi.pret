import React, { useState, useRef, useEffect } from 'react';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Image as ImageIcon,
  Check,
  X,
  RefreshCw,
  Eye,
  ChevronDown,
  ChevronUp,
  FolderTree,
  Sparkles,
  Loader2,
  Tag,
  Film,
  ExternalLink,
  ShieldCheck,
  Home,
  Grid,
  Info,
  Camera,
} from 'lucide-react';
import { StoreCategory, ProductCategory, SubcategoryItem } from '../../types';
import {
  uploadMediaPermanently,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
  type SaveApiResult,
} from '../../utils/mediaStorage';
import { useStore } from '../../context/StoreContext';
import { MAIN_CATEGORIES_CONFIG, MainCategoryConfig, SubcategoryConfigItem } from '../../data/categoryStructure';
import { WomenCategoryVisualsManager } from './WomenCategoryVisualsManager';
import { OtherAccessoriesMediaManager } from './OtherAccessoriesMediaManager';
import { HairCareMediaModal } from './HairCareMediaModal';
import {
  MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
  SUBCATEGORY_REPRESENTATIVE_IMAGES,
  normalizeDepartmentKey,
  normalizeSubcategoryKey,
  resolveMainCategoryRepresentativeImage,
  resolveSubcategoryRepresentativeImage,
} from '../../data/categoryRepresentativeImages';

interface AdminCategoriesViewProps {
  categories: StoreCategory[];
  onAddCategory: (category: Omit<StoreCategory, 'id'> & { id?: string }) => void;
  onUpdateCategory: (id: string, updates: Partial<StoreCategory>) => Promise<SaveApiResult<Record<string, any>>> | void;
  onDeleteCategory: (category: StoreCategory) => void;
}

export const AdminCategoriesView: React.FC<AdminCategoriesViewProps> = ({
  categories,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}) => {
  const {
    showToast,
    navigate,
    mainCategoryComingSoon,
    updateMainCategoryComingSoon,
    isCategoryComingSoon,
    mainCategoryImages,
    updateMainCategoryImage,
    removeMainCategoryImage,
    subcategoryImages,
    updateSubcategoryImage,
    removeSubcategoryImage,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
    storeSettings,
  } = useStore();

  // Section switcher: 'both' | 'main' | 'sub'
  const [activeSectionView, setActiveSectionView] = useState<'both' | 'main' | 'sub'>('both');

  // Subcategory department tab switcher in Section 2
  const [selectedSubDept, setSelectedSubDept] = useState<
    'women' | 'western-wear' | 'men' | 'kids' | 'herbal-oil' | 'accessories'
  >('women');

  // Dedicated loading and saved feedback per main category and subcategory
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<Record<string, string>>({});

  // Single file & mobile camera inputs triggered for specific target (main or sub)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [previewLightbox, setPreviewLightbox] = useState<{ url: string; title: string } | null>(null);
  const [activeFileTarget, setActiveFileTarget] = useState<{
    kind: 'main' | 'sub';
    id: string;
    department?: string;
    displayName: string;
  } | null>(null);

  // Hair Care Separate Window Modal State
  const [hairCareModalSubId, setHairCareModalSubId] = useState<string | null>(null);
  const [isHairCareModalOpen, setIsHairCareModalOpen] = useState(false);

  // Accordion toggles for embedded advanced managers
  const [showWomenVisuals, setShowWomenVisuals] = useState(false);
  const [showAccessoriesManager, setShowAccessoriesManager] = useState(false);

  // Add / Edit Category legacy modals
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newDept, setNewDept] = useState<ProductCategory>('women');
  const [newImage, setNewImage] = useState('');
  const [editingCat, setEditingCat] = useState<StoreCategory | null>(null);
  const [editName, setEditName] = useState('');
  const [editTagline, setEditTagline] = useState('');
  const [editImage, setEditImage] = useState('');

  // Keyboard shortcut: Escape closes modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingCat) setEditingCat(null);
        if (isAdding) setIsAdding(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingCat, isAdding]);

  // Open file picker for Main Category
  const handleTriggerMainUpload = (mainConfig: MainCategoryConfig, useCamera = false) => {
    setActiveFileTarget({
      kind: 'main',
      id: mainConfig.id,
      displayName: mainConfig.name,
    });
    const input = useCamera ? cameraInputRef.current : fileInputRef.current;
    if (input) {
      input.value = '';
      input.click();
    }
  };

  // Open file picker for Subcategory
  const handleTriggerSubUpload = (subItem: SubcategoryConfigItem, useCamera = false) => {
    setActiveFileTarget({
      kind: 'sub',
      id: subItem.id,
      department: subItem.department,
      displayName: subItem.name,
    });
    const input = useCamera ? cameraInputRef.current : fileInputRef.current;
    if (input) {
      input.value = '';
      input.click();
    }
  };

  // Handle file selected from device
  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeFileTarget) return;

    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file (JPG, PNG, WEBP, HEIC).', 'error');
      return;
    }

    const targetKey = `${activeFileTarget.kind}_${activeFileTarget.id}`;
    setUploadingTarget(targetKey);
    showToast(`Optimizing & uploading image for ${activeFileTarget.displayName}...`, 'info');

    try {
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'category',
        entityId: activeFileTarget.id,
        profile: 'category',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      const savedLabel = optSummary
        ? `✓ Saved (${formatOptimizationNotice(optSummary)})`
        : '✓ Saved in Cloud & Database';

      if (activeFileTarget.kind === 'main') {
        // SECTION 1: Main Category Cover Image (Homepage only)
        await updateMainCategoryImage(activeFileTarget.id, permanentUrl);
        setSavedFeedback((prev) => ({
          ...prev,
          [targetKey]: savedLabel,
        }));
      } else {
        // SECTION 2: Subcategory Image (Independent)
        await updateSubcategoryImage(
          activeFileTarget.id,
          permanentUrl,
          activeFileTarget.department
        );
        setSavedFeedback((prev) => ({
          ...prev,
          [targetKey]: savedLabel,
        }));
      }
      if (optSummary) {
        showToast(`${activeFileTarget.displayName}: ${formatOptimizationNotice(optSummary)}`, 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to upload image.', 'error');
    } finally {
      setUploadingTarget(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
    }
  };

  // Resolve active image for a main category
  const getMainCategoryActiveImage = (mainConfig: MainCategoryConfig): string => {
    return resolveMainCategoryRepresentativeImage(
      mainConfig.id,
      mainCategoryImages,
      storeSettings?.categoryVisuals
    );
  };

  // Check if main category image is custom uploaded
  const isMainCategoryCustom = (mainConfig: MainCategoryConfig): boolean => {
    const active = getMainCategoryActiveImage(mainConfig);
    const canonical = MAIN_CATEGORY_REPRESENTATIVE_IMAGES[normalizeDepartmentKey(mainConfig.id)];
    return Boolean(active && canonical && active !== canonical);
  };

  // Resolve active image for a subcategory
  const getSubcategoryActiveImage = (subItem: SubcategoryConfigItem): string => {
    return resolveSubcategoryRepresentativeImage(
      subItem.department,
      subItem.id || subItem.name,
      {
        subcategoryImages,
        categories,
        womenCategoryVisuals,
        menCategoryVisuals,
        hairCareSubcategories,
        accessorySubcategories,
      }
    );
  };

  // Check if subcategory has custom upload
  const isSubcategoryCustom = (subItem: SubcategoryConfigItem): boolean => {
    const active = getSubcategoryActiveImage(subItem);
    const dept = normalizeDepartmentKey(subItem.department);
    const canonicalId = normalizeSubcategoryKey(dept, subItem.id || subItem.name);
    const canonical = SUBCATEGORY_REPRESENTATIVE_IMAGES[dept]?.[canonicalId]?.image || subItem.defaultImage;
    return Boolean(active && canonical && active !== canonical);
  };

  // Handle saving main category explicitly
  const handleSaveMainCategory = async (mainConfig: MainCategoryConfig) => {
    const currentImg = getMainCategoryActiveImage(mainConfig);
    const targetKey = `main_${mainConfig.id}`;
    setUploadingTarget(targetKey);
    try {
      await updateMainCategoryImage(mainConfig.id, currentImg);
      setSavedFeedback((prev) => ({
        ...prev,
        [targetKey]: '✓ Saved in Cloud & Database',
      }));
    } finally {
      setUploadingTarget(null);
    }
  };

  // Handle removing main category image (reset to default)
  const handleRemoveMainCategory = async (mainConfig: MainCategoryConfig) => {
    const targetKey = `main_${mainConfig.id}`;
    await removeMainCategoryImage(mainConfig.id);
    setSavedFeedback((prev) => ({
      ...prev,
      [targetKey]: '✓ Reset to Default Cover',
    }));
  };

  // Handle saving subcategory explicitly
  const handleSaveSubcategory = async (subItem: SubcategoryConfigItem) => {
    const currentImg = getSubcategoryActiveImage(subItem);
    const targetKey = `sub_${subItem.id}`;
    setUploadingTarget(targetKey);
    try {
      await updateSubcategoryImage(subItem.id, currentImg, subItem.department);
      setSavedFeedback((prev) => ({
        ...prev,
        [targetKey]: '✓ Saved in Cloud & Database',
      }));
    } finally {
      setUploadingTarget(null);
    }
  };

  // Handle removing subcategory image (reset to default)
  const handleRemoveSubcategory = async (subItem: SubcategoryConfigItem) => {
    const targetKey = `sub_${subItem.id}`;
    await removeSubcategoryImage(subItem.id, subItem.department);
    setSavedFeedback((prev) => ({
      ...prev,
      [targetKey]: '✓ Reset to Default',
    }));
  };

  // Handle Coming Soon toggle for subcategory
  const handleToggleSubcategoryComingSoon = async (subItem: SubcategoryConfigItem, isComingSoon: boolean) => {
    // Check if category exists in categories array (preferring matching department)
    const targetCat = categories.find(
      (c) =>
        c.department === subItem.department &&
        (c.id.toLowerCase() === subItem.id.toLowerCase() || c.name.toLowerCase() === subItem.name.toLowerCase())
    );
    if (targetCat) {
      const res = await onUpdateCategory(targetCat.id, { comingSoon: isComingSoon });
      if (res && typeof res === 'object' && 'ok' in res && !res.ok) {
        return;
      }
    } else {
      onAddCategory({
        id: subItem.id,
        name: subItem.name,
        department: subItem.department,
        tagline: subItem.tagline,
        comingSoon: isComingSoon,
        image: getSubcategoryActiveImage(subItem),
        symbol: subItem.symbol,
      });
    }
    showToast(
      isComingSoon
        ? `Coming Soon activated for "${subItem.name}".`
        : `Live products active for "${subItem.name}".`,
      'success'
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-150">
      {/* Hidden Master File & Camera Inputs for all device uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
      />

      {previewLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs"
          onClick={() => setPreviewLightbox(null)}
        >
          <div
            className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden shadow-2xl p-3 border border-stone-300"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-200">
              <span className="font-serif font-bold text-stone-900 text-sm truncate pr-2">
                {previewLightbox.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewLightbox(null)}
                className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewLightbox.url}
              alt={previewLightbox.title}
              className="w-full h-auto max-h-[75dvh] object-contain rounded-xl bg-stone-100"
            />
          </div>
        </div>
      )}

      {/* Luxury ROSHI'S Atelier Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]" />
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
                Category &amp; Media Management System
              </h2>
              <span className="px-2.5 py-0.5 bg-[#C9AA72]/20 text-[#211C1D] text-[10px] font-bold uppercase rounded border border-[#C9AA72]/40">
                Independent Uploads
              </span>
            </div>
            <p className="text-xs sm:text-sm text-stone-600 font-sans max-w-3xl leading-relaxed">
              Two completely separate image management systems: <strong>Section 1</strong> manages the homepage main category cover images, and <strong>Section 2</strong> manages individual subcategory collection images. Uploads and edits are strictly independent and saved permanently in cloud storage and database.
            </p>
          </div>

          {/* Section Quick Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2 bg-[#FCFAF7] p-1.5 rounded-xl border border-stone-200 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSectionView('both')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSectionView === 'both'
                  ? 'bg-[#211C1D] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Show All Sections</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSectionView('main')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSectionView === 'main'
                  ? 'bg-[#B91C1C] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Section 1: Main Categories</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSectionView('sub')}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSectionView === 'sub'
                  ? 'bg-[#B91C1C] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Section 2: Subcategories</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ✦ SECTION 1: MAIN CATEGORY IMAGE MANAGEMENT (HOMEPAGE COVER IMAGES ONLY) ✦ */}
      {/* ========================================================================= */}
      {(activeSectionView === 'both' || activeSectionView === 'main') && (
        <section className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
          {/* Section 1 Header Banner */}
          <div className="bg-gradient-to-r from-[#171213] via-[#241B1D] to-[#171213] p-5 sm:p-7 text-white border-b border-[#C9AA72]/40 relative">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold bg-[#B91C1C] text-white border border-[#C9AA72]/50">
                    SECTION 1
                  </span>
                  <span className="text-[11px] font-sans uppercase tracking-[0.2em] text-[#C9AA72] font-semibold">
                    Homepage Cover Cards Only
                  </span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-wide">
                  Main Category Image Management (All 6 Main Categories)
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 font-sans mt-1 max-w-3xl leading-relaxed">
                  These 6 image controls strictly determine the cover pictures displayed on the website homepage in the <strong>"SHOP BY CATEGORY"</strong> section. Uploading, replacing, or removing an image here will <strong>NEVER</strong> modify any subcategory image.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  className="py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold backdrop-blur-md border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Preview Live Homepage</span>
                </button>
              </div>
            </div>
          </div>

          {/* Section 1: 6 Main Category Cards Grid */}
          <div className="p-5 sm:p-7">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {MAIN_CATEGORIES_CONFIG.map((mainConfig, idx) => {
                const targetKey = `main_${mainConfig.id}`;
                const activeImage = getMainCategoryActiveImage(mainConfig);
                const isCustom = isMainCategoryCustom(mainConfig);
                const isLoading = uploadingTarget === targetKey;
                const savedMsg = savedFeedback[targetKey];
                const isComingSoonActive = Boolean(mainCategoryComingSoon[mainConfig.id]);

                return (
                  <div
                    key={mainConfig.id}
                    className="bg-[#FCFAF7] rounded-2xl border border-stone-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Card Header */}
                      <div className="p-4 bg-white border-b border-stone-200 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-[#211C1D] text-[#C9AA72] flex items-center justify-center font-mono text-xs font-bold">
                            0{idx + 1}
                          </span>
                          <div>
                            <h4 className="font-serif font-bold text-base text-[#211C1D]">
                              {mainConfig.name}
                            </h4>
                            <span className="text-[10px] text-stone-400 font-mono">
                              Homepage ID: {mainConfig.id}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                            isCustom
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-stone-100 text-stone-600 border-stone-200'
                          }`}
                        >
                          {isCustom ? 'Custom Upload' : 'Default Cover'}
                        </span>
                      </div>

                      {/* Image Preview Frame (matching Homepage aspect 3/4) */}
                      <div className="relative aspect-[3/4] w-full bg-[#181213] overflow-hidden group">
                        <img
                          src={activeImage}
                          alt={`ROSHI’S ${mainConfig.name}`}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                        {/* Luxury Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />

                        {/* Top Badge: Homepage Display Destination */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                          <span className="text-[10px] uppercase tracking-widest font-semibold bg-black/70 backdrop-blur-md px-2.5 py-1 rounded text-[#C9AA72] border border-[#C9AA72]/40">
                            Homepage Card
                          </span>
                          <span className="text-[10px] font-mono text-white/80 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded">
                            {mainConfig.subcategories.length} Subcategories
                          </span>
                        </div>

                        {/* Bottom Overlay Info */}
                        <div className="absolute inset-x-0 bottom-0 p-4 text-white z-10 pointer-events-none">
                          <span className="text-[10px] uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-0.5">
                            {mainConfig.homepageTagline}
                          </span>
                          <h5 className="font-serif text-lg font-bold text-white drop-shadow-sm">
                            {mainConfig.homepageTitle}
                          </h5>
                        </div>

                        {/* Uploading Spinner Overlay */}
                        {isLoading && (
                          <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center text-white z-20">
                            <Loader2 className="w-8 h-8 animate-spin text-[#C9AA72] mb-2" />
                            <span className="text-xs font-semibold">Uploading to Permanent Storage...</span>
                          </div>
                        )}
                      </div>

                      {/* Homepage Target Description */}
                      <div className="p-3.5 bg-white border-b border-stone-200">
                        <p className="text-[11px] text-stone-600 font-sans leading-relaxed">
                          Controls the <strong>{mainConfig.name}</strong> card on the homepage.
                          Changes saved here stay after closing the browser or restarting.
                        </p>
                      </div>

                      {/* Coming Soon Quick Toggle for this Main Category */}
                      <div className="px-4 py-2.5 bg-[#FAF7F2] border-b border-stone-200 flex items-center justify-between">
                        <label className="flex items-center gap-2 text-xs font-bold text-[#211C1D] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={isComingSoonActive}
                            onChange={(e) => updateMainCategoryComingSoon(mainConfig.id, e.target.checked)}
                            className="w-4 h-4 text-[#B91C1C] rounded border-stone-300 focus:ring-[#B91C1C] cursor-pointer"
                          />
                          <span>Show Coming Soon</span>
                        </label>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                            isComingSoonActive
                              ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {isComingSoonActive ? 'Coming Soon Active' : 'Live Products'}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons: Gallery, Camera, Remove, Save Changes */}
                    <div className="p-4 bg-white border-t border-stone-200 space-y-2.5">
                      {/* Upload / Camera / Remove Buttons */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleTriggerMainUpload(mainConfig, false)}
                          disabled={isLoading}
                          className="flex-1 py-2.5 px-3 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#C9AA72]" />
                          <span>{isCustom ? 'Replace' : 'Gallery'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTriggerMainUpload(mainConfig, true)}
                          disabled={isLoading}
                          title="Take Photo with Camera"
                          className="py-2.5 px-3 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#B91C1C]" />
                          <span className="hidden sm:inline">Camera</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPreviewLightbox({ url: activeImage, title: mainConfig.name })}
                          title="Preview Image"
                          className="py-2.5 px-2.5 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveMainCategory(mainConfig)}
                          disabled={isLoading || !isCustom}
                          title="Remove Custom Image"
                          className={`py-2.5 px-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center ${
                            isCustom
                              ? 'bg-white border border-stone-300 hover:border-red-300 hover:text-red-600 text-stone-700 cursor-pointer'
                              : 'bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Save Changes Button */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSaveMainCategory(mainConfig)}
                          disabled={isLoading}
                          className="w-full py-2.5 px-4 bg-[#B91C1C] hover:bg-[#881337] active:scale-[0.99] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs border border-[#C9AA72]/40"
                        >
                          <Check className="w-4 h-4 text-[#C9AA72]" />
                          <span>Save Changes</span>
                        </button>
                      </div>

                      {/* Saved Status Indicator */}
                      {savedMsg && (
                        <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-center animate-in fade-in">
                          <span className="text-[11px] font-bold text-emerald-800">
                            {savedMsg}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ========================================================================= */}
      {/* ✦ SECTION 2: SUBCATEGORY IMAGE MANAGEMENT (ALL SUB-CATEGORIES) ✦ */}
      {/* ========================================================================= */}
      {(activeSectionView === 'both' || activeSectionView === 'sub') && (
        <section className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
          {/* Section 2 Header Banner */}
          <div className="bg-gradient-to-r from-[#211C1D] via-[#2D1B20] to-[#211C1D] p-5 sm:p-7 text-white border-b border-[#C9AA72]/40">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold bg-[#C9AA72] text-[#211C1D]">
                    SECTION 2
                  </span>
                  <span className="text-[11px] font-sans uppercase tracking-[0.2em] text-[#E8DCC4] font-semibold">
                    Subcategory Image Management
                  </span>
                </div>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-white tracking-wide">
                  Subcategory Image Management (Inside Each Main Category)
                </h3>
                <p className="text-xs sm:text-sm text-stone-300 font-sans mt-1 max-w-3xl leading-relaxed">
                  Inside each main category, manage all existing subcategory images (e.g., Kurta &amp; Kurtis, Two-Piece, Blazers &amp; Jackets, Kurta Trouser, Waistcoat, Shampoo, Jewellery). Each subcategory has independent upload, replace, remove, preview, and save controls.
                </p>
              </div>

              {/* Department Switcher Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-black/40 p-1.5 rounded-2xl border border-white/10 shrink-0">
                {MAIN_CATEGORIES_CONFIG.map((dept) => {
                  const isSelected = selectedSubDept === dept.id;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => setSelectedSubDept(dept.id)}
                      className={`py-2 px-3 sm:px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-[#B91C1C] text-white shadow-xs border border-[#C9AA72]/50'
                          : 'text-stone-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <span>{dept.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-black/30">
                        {dept.subcategories.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Department Overview Banner */}
          {(() => {
            const currentDeptConfig = MAIN_CATEGORIES_CONFIG.find((d) => d.id === selectedSubDept)!;

            return (
              <div className="p-5 sm:p-7 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#FCFAF7] rounded-2xl border border-stone-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono uppercase tracking-widest font-bold text-[#B91C1C]">
                        Active Department:
                      </span>
                      <h4 className="font-serif font-bold text-lg text-[#211C1D]">
                        {currentDeptConfig.name} ({currentDeptConfig.subcategories.length} Subcategories)
                      </h4>
                    </div>
                    <p className="text-xs text-stone-500 font-sans mt-0.5">
                      {currentDeptConfig.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    {/* Special manager expand for Women */}
                    {selectedSubDept === 'women' && (
                      <button
                        type="button"
                        onClick={() => setShowWomenVisuals(!showWomenVisuals)}
                        className="py-2 px-3.5 bg-white border border-stone-200 hover:border-[#B91C1C] text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#B91C1C]" />
                        <span>{showWomenVisuals ? 'Hide Mini-Icons' : 'Manage Storefront Round Icons'}</span>
                      </button>
                    )}

                    {/* Special manager expand for Accessories */}
                    {selectedSubDept === 'accessories' && (
                      <button
                        type="button"
                        onClick={() => setShowAccessoriesManager(!showAccessoriesManager)}
                        className="py-2 px-3.5 bg-white border border-stone-200 hover:border-[#B91C1C] text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#B91C1C]" />
                        <span>{showAccessoriesManager ? 'Close 10 Accessories Manager' : 'Open Detailed 10 Accessories Manager'}</span>
                      </button>
                    )}

                    {/* View in Storefront */}
                    <button
                      type="button"
                      onClick={() => navigate(currentDeptConfig.storePath)}
                      className="py-2 px-3.5 bg-[#211C1D] text-white hover:bg-[#B91C1C] text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#C9AA72]" />
                      <span>View {currentDeptConfig.name} on Website</span>
                    </button>
                  </div>
                </div>

                {/* Optional Women Mini-Icons Manager */}
                {selectedSubDept === 'women' && showWomenVisuals && (
                  <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-2xs animate-in fade-in">
                    <WomenCategoryVisualsManager />
                  </div>
                )}

                {/* Optional Accessories Full Media Manager */}
                {selectedSubDept === 'accessories' && showAccessoriesManager && (
                  <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-2xs animate-in fade-in">
                    <OtherAccessoriesMediaManager />
                  </div>
                )}

                {/* Grid of Subcategories for the Active Department */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {currentDeptConfig.subcategories.map((subItem, sIdx) => {
                    const targetKey = `sub_${subItem.id}`;
                    const activeImage = getSubcategoryActiveImage(subItem);
                    const isCustom = isSubcategoryCustom(subItem);
                    const isLoading = uploadingTarget === targetKey;
                    const savedMsg = savedFeedback[targetKey];
                    const isComingSoonActive = isCategoryComingSoon(subItem.department, subItem.id);

                    return (
                      <div
                        key={subItem.id}
                        className="bg-[#FCFAF7] rounded-2xl border border-stone-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Subcategory Header */}
                          <div className="p-3.5 bg-white border-b border-stone-200 flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-lg bg-[#211C1D] text-[#C9AA72] flex items-center justify-center font-mono text-xs font-bold border border-[#C9AA72]/30">
                                {subItem.symbol}
                              </span>
                              <div>
                                <h5 className="font-serif font-bold text-base text-[#211C1D]">
                                  {subItem.name}
                                </h5>
                                <span className="text-[10px] text-stone-400 font-mono">
                                  ID: {subItem.id}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                                isCustom
                                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                                  : 'bg-stone-100 text-stone-600 border-stone-200'
                              }`}
                            >
                              {isCustom ? 'Custom Upload' : 'Default'}
                            </span>
                          </div>

                          {/* Image Preview Frame */}
                          <div className="relative aspect-[4/3] w-full bg-[#181213] overflow-hidden group">
                            <img
                              src={activeImage}
                              alt={subItem.name}
                              className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

                            {/* Top Badges */}
                            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                              <span className="text-[10px] font-mono font-medium text-white/90 bg-black/70 backdrop-blur-xs px-2 py-0.5 rounded border border-white/10">
                                Subcategory #{sIdx + 1}
                              </span>
                              <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/70 backdrop-blur-xs px-1.5 py-0.5 rounded border border-[#C9AA72]/40">
                                {subItem.symbol}
                              </span>
                            </div>

                            {/* Bottom Identity */}
                            <div className="absolute inset-x-0 bottom-0 p-3 text-white pointer-events-none">
                              <span className="text-[10px] uppercase tracking-wider text-[#C9AA72] font-semibold block mb-0.5">
                                {subItem.tagline}
                              </span>
                              <h6 className="font-serif text-base font-bold text-white drop-shadow-sm">
                                {subItem.name}
                              </h6>
                            </div>

                            {/* Loading Spinner */}
                            {isLoading && (
                              <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center text-white z-20">
                                <Loader2 className="w-7 h-7 animate-spin text-[#C9AA72] mb-1.5" />
                                <span className="text-xs font-semibold">Saving Subcategory Image...</span>
                              </div>
                            )}
                          </div>

                          {/* Hair Care Dedicated Window Button (When in Hair Care) */}
                          {subItem.department === 'herbal-oil' && (
                            <div className="p-2.5 bg-[#FAF7F2] border-b border-stone-200">
                              <button
                                type="button"
                                onClick={() => {
                                  setHairCareModalSubId(subItem.id);
                                  setIsHairCareModalOpen(true);
                                }}
                                className="w-full py-2 px-3 bg-[#B91C1C] hover:bg-[#881337] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border border-[#C9AA72]/40"
                              >
                                <Film className="w-3.5 h-3.5 text-[#C9AA72]" />
                                <span>Manage Images &amp; Videos (20 Imgs / 5 Vids)</span>
                              </button>
                            </div>
                          )}

                          {/* Coming Soon Independent Toggle for this Subcategory */}
                          <div className="px-3.5 py-2.5 bg-white border-b border-stone-200 flex items-center justify-between">
                            <label className="flex items-center gap-2 text-xs font-bold text-[#211C1D] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={isComingSoonActive}
                                onChange={(e) => handleToggleSubcategoryComingSoon(subItem, e.target.checked)}
                                className="w-4 h-4 text-[#B91C1C] rounded border-stone-300 focus:ring-[#B91C1C] cursor-pointer"
                              />
                              <span>Show Coming Soon</span>
                            </label>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                                isComingSoonActive
                                  ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              }`}
                            >
                              {isComingSoonActive ? 'Coming Soon' : 'Live Products'}
                            </span>
                          </div>
                        </div>

                        {/* Action Buttons: Gallery, Camera, Preview, Remove, Save Changes */}
                        <div className="p-3.5 bg-white border-t border-stone-200 space-y-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleTriggerSubUpload(subItem, false)}
                              disabled={isLoading}
                              className="flex-1 py-2 px-2.5 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                            >
                              <Upload className="w-3.5 h-3.5 text-[#C9AA72]" />
                              <span>{isCustom ? 'Replace' : 'Gallery'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTriggerSubUpload(subItem, true)}
                              disabled={isLoading}
                              title="Take Photo with Camera"
                              className="py-2 px-2.5 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer"
                            >
                              <Camera className="w-3.5 h-3.5 text-[#B91C1C]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setPreviewLightbox({ url: activeImage, title: subItem.name })}
                              title="Preview Subcategory Image"
                              className="py-2 px-2.5 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveSubcategory(subItem)}
                              disabled={isLoading || !isCustom}
                              title="Remove Custom Image"
                              className={`py-2 px-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center ${
                                isCustom
                                  ? 'bg-white border border-stone-300 hover:border-red-300 hover:text-red-600 text-stone-700 cursor-pointer'
                                  : 'bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Save Changes Button */}
                          <button
                            type="button"
                            onClick={() => handleSaveSubcategory(subItem)}
                            disabled={isLoading}
                            className="w-full py-2 px-3 bg-[#B91C1C] hover:bg-[#881337] active:scale-[0.99] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs border border-[#C9AA72]/40"
                          >
                            <Check className="w-3.5 h-3.5 text-[#C9AA72]" />
                            <span>Save Changes</span>
                          </button>

                          {/* Saved Status Indicator */}
                          {savedMsg && (
                            <div className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-center animate-in fade-in">
                              <span className="text-[10px] font-bold text-emerald-800">
                                {savedMsg}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* Hair Care Separate Media Management Window Modal */}
      {isHairCareModalOpen && hairCareModalSubId && (
        <HairCareMediaModal
          isOpen={isHairCareModalOpen}
          initialSubcategoryId={hairCareModalSubId}
          onClose={() => {
            setIsHairCareModalOpen(false);
            setHairCareModalSubId(null);
          }}
        />
      )}
    </div>
  );
};
