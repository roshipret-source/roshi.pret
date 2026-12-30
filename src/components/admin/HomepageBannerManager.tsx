import React, { useState, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { HomepageTopBanner } from '../../types';
import {
  uploadMediaPermanently,
  saveStoreStateToServerDetailed,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import {
  Image as ImageIcon,
  Upload,
  Camera,
  Edit3,
  Eye,
  EyeOff,
  Check,
  Plus,
  Save,
  X,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Trash2,
  CheckCircle2,
  MapPin,
  Sparkles,
  Link as LinkIcon,
  HelpCircle,
  RefreshCw,
} from 'lucide-react';

// Friendly names and display locations for every banner
export interface BannerMeta {
  simpleName: string;
  whereItAppears: string;
}

export function getBannerMeta(banner: HomepageTopBanner, index: number): BannerMeta {
  if (banner.bannerName && banner.bannerName.trim()) {
    return {
      simpleName: banner.bannerName.trim(),
      whereItAppears: banner.locationLabel || 'Homepage Hero Slider',
    };
  }

  // Pre-mapped friendly names matching the approved list
  const KNOWN_MAP: Record<string, BannerMeta> = {
    'banner-01': {
      simpleName: 'Main Homepage Banner',
      whereItAppears: 'Top of Homepage (Main Hero Slider)',
    },
    'banner-02': {
      simpleName: 'New Arrivals Banner',
      whereItAppears: 'Homepage Hero Slider (New Arrivals Highlight)',
    },
    'banner-03': {
      simpleName: 'Explore Our Collection Banner',
      whereItAppears: 'Homepage Hero Slider (Explore Collections)',
    },
    'banner-04': {
      simpleName: 'Best Seller Banner',
      whereItAppears: 'Homepage Hero Slider (Best Selling Outfits)',
    },
    'banner-05': {
      simpleName: 'Herbal Essence Oil Banner',
      whereItAppears: 'Homepage Hero Slider (Herbal Care Section)',
    },
    'banner-06': {
      simpleName: "Women's Collection Banner",
      whereItAppears: 'Homepage Hero Slider (Women Pret & Festive)',
    },
    'banner-07': {
      simpleName: "Men's Collection Banner",
      whereItAppears: 'Homepage Hero Slider (Men’s Kurta & Shalwar)',
    },
    'banner-08': {
      simpleName: 'Kids Collection Banner',
      whereItAppears: 'Homepage Hero Slider (Kids Festive Wear)',
    },
    'banner-09': {
      simpleName: 'Sale and Discount Banner',
      whereItAppears: 'Homepage Hero Slider (Sale & Special Offers)',
    },
    'banner-10': {
      simpleName: 'Men Waistcoats & Formals Banner',
      whereItAppears: 'Homepage Hero Slider (Men Formal Collection)',
    },
    'banner-11': {
      simpleName: 'Western Luxe Banner',
      whereItAppears: 'Homepage Hero Slider (Western Pret Section)',
    },
    'banner-12': {
      simpleName: 'Bridal & Formal Wear Banner',
      whereItAppears: 'Homepage Hero Slider (Formal Wear Section)',
    },
    'banner-13': {
      simpleName: 'Daily Essentials 2-Piece Banner',
      whereItAppears: 'Homepage Hero Slider (Everyday Solids)',
    },
    'banner-14': {
      simpleName: 'Velvet Shawls & Accents Banner',
      whereItAppears: 'Homepage Hero Slider (Accessories Section)',
    },
    'banner-15': {
      simpleName: 'Herbal Botanical Hair Elixir Banner',
      whereItAppears: 'Homepage Hero Slider (Organic Care Section)',
    },
  };

  if (KNOWN_MAP[banner.id]) {
    return KNOWN_MAP[banner.id];
  }

  // By title keywords fallback
  const t = (banner.title || '').toLowerCase();
  if (t.includes('new arrival')) return { simpleName: 'New Arrivals Banner', whereItAppears: 'Homepage Hero Slider (New Arrivals)' };
  if (t.includes('herbal') || t.includes('hair oil')) return { simpleName: 'Herbal Essence Oil Banner', whereItAppears: 'Homepage Hero Slider (Herbal Care)' };
  if (t.includes('men') && !t.includes('women')) return { simpleName: "Men's Collection Banner", whereItAppears: 'Homepage Hero Slider (Men Pret)' };
  if (t.includes('women') || t.includes('pret') || t.includes('lawn')) return { simpleName: "Women's Collection Banner", whereItAppears: 'Homepage Hero Slider (Women Pret)' };
  if (t.includes('kid')) return { simpleName: 'Kids Collection Banner', whereItAppears: 'Homepage Hero Slider (Kids Wear)' };
  if (t.includes('jewelry') || t.includes('accessories')) return { simpleName: 'Explore Our Collection Banner', whereItAppears: 'Homepage Hero Slider (Accessories)' };
  if (t.includes('best seller')) return { simpleName: 'Best Seller Banner', whereItAppears: 'Homepage Hero Slider (Best Sellers)' };
  if (t.includes('sale') || t.includes('discount')) return { simpleName: 'Sale and Discount Banner', whereItAppears: 'Homepage Hero Slider (Special Sale)' };

  return {
    simpleName: banner.title || `Banner #${index + 1}`,
    whereItAppears: 'Homepage Hero Slider',
  };
}

const COMMON_PAGE_LINKS = [
  { label: 'Shop All Products', value: 'shop' },
  { label: "Women's Collection", value: 'women' },
  { label: "Men's Collection", value: 'men' },
  { label: 'Kids Festive Collection', value: 'kids' },
  { label: 'Herbal Essence Hair Oil', value: 'herbal-oil' },
  { label: 'Other Accessories', value: 'accessories' },
  { label: 'Home Page', value: 'home' },
];

export const HomepageBannerManager: React.FC = () => {
  const {
    homepageTopBanners,
    updateHomepageTopBanner,
    addHomepageTopBanner,
    deleteHomepageTopBanner,
    reorderHomepageTopBanners,
    showToast,
  } = useStore();

  // Modal states
  const [imageModalBanner, setImageModalBanner] = useState<HomepageTopBanner | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string>('');

  const [textModalBanner, setTextModalBanner] = useState<HomepageTopBanner | null>(null);
  const [textFormData, setTextFormData] = useState({
    bannerName: '',
    title: '',
    description: '',
    buttonText: '',
    buttonLink: '',
    offerHighlight: '',
  });

  const [previewModalBanner, setPreviewModalBanner] = useState<HomepageTopBanner | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newBannerData, setNewBannerData] = useState({
    bannerName: '',
    title: '',
    description: '',
    buttonText: 'SHOP NOW',
    buttonLink: 'shop',
    offerHighlight: '',
  });
  const [newBannerFile, setNewBannerFile] = useState<File | null>(null);
  const [newBannerPreview, setNewBannerPreview] = useState<string | null>(null);
  const [isAddingBanner, setIsAddingBanner] = useState(false);

  // Success indicator for each banner card on save
  const [savedFeedbackMap, setSavedFeedbackMap] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const changePictureFileInputRef = useRef<HTMLInputElement | null>(null);
  const changePictureCameraInputRef = useRef<HTMLInputElement | null>(null);
  const addBannerFileInputRef = useRef<HTMLInputElement | null>(null);
  const addBannerCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Sort banners by order
  const sortedBanners = [...homepageTopBanners].sort(
    (a, b) => (a.order || 0) - (b.order || 0)
  );

  // 1. OPEN CHANGE PICTURE MODAL
  const handleOpenChangePicture = (banner: HomepageTopBanner) => {
    setImageModalBanner(banner);
    setSelectedImageFile(null);
    setSelectedImagePreview(null);
  };

  const handlePictureFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file (JPG, PNG, WebP, HEIC).', 'error');
      return;
    }

    setSelectedImageFile(file);
    const objectUrl = URL.createObjectURL(file);
    setSelectedImagePreview(objectUrl);
  };

  const handleSaveChangedPicture = async () => {
    if (!imageModalBanner) return;
    if (!selectedImageFile) {
      showToast('Please select a new picture first.', 'error');
      return;
    }

    try {
      setIsUploadingImage(true);
      setUploadProgressText('Compressing & optimizing banner image...');
      showToast('Optimizing banner image to WebP before uploading...', 'info');

      const permanentUrl = await uploadMediaPermanently(
        selectedImageFile,
        (p) => setUploadProgressText(`${p.status} (${p.percentage}%)`),
        { entityType: 'banner', entityId: imageModalBanner.id, profile: 'banner' }
      );
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);

      // Synchronize with server and Cloud Firestore FIRST — never fake success
      const updatedList = homepageTopBanners.map((b) =>
        b.id === imageModalBanner.id ? { ...b, imageUrl: permanentUrl } : b
      );
      const saveRes = await saveStoreStateToServerDetailed({ homepageTopBanners: updatedList });
      if (!saveRes.ok) {
        console.error('[HomepageBannerManager] Picture save failed:', saveRes);
        showToast(saveRes.error || 'Failed to save banner picture to the database.', 'error');
        return;
      }
      updateHomepageTopBanner(
        imageModalBanner.id,
        {
          imageUrl: permanentUrl,
        },
        { skipServerSync: true }
      );

      showToast(
        optSummary
          ? `Banner updated! ${formatOptimizationNotice(optSummary)}`
          : 'Picture updated and saved permanently!',
        'success'
      );
      setImageModalBanner(null);
      setSelectedImageFile(null);
      setSelectedImagePreview(null);
    } catch (err: any) {
      console.error('Failed to change banner picture:', err);
      showToast(err.message || 'Failed to save picture. Please try again.', 'error');
    } finally {
      setIsUploadingImage(false);
      setUploadProgressText('');
    }
  };

  // 2. OPEN EDIT TEXT MODAL
  const handleOpenEditText = (banner: HomepageTopBanner, index: number) => {
    const meta = getBannerMeta(banner, index);
    setTextModalBanner(banner);
    setTextFormData({
      bannerName: banner.bannerName || meta.simpleName,
      title: banner.title || '',
      description: banner.description || '',
      buttonText: banner.buttonText || '',
      buttonLink: banner.buttonLink || 'shop',
      offerHighlight: banner.offerHighlight || '',
    });
  };

  const handleSaveTextChanges = async () => {
    if (!textModalBanner) return;

    try {
      const updates: Partial<HomepageTopBanner> = {
        bannerName: textFormData.bannerName.trim(),
        title: textFormData.title.trim(),
        description: textFormData.description.trim(),
        buttonText: textFormData.buttonText.trim() || 'SHOP NOW',
        buttonLink: textFormData.buttonLink.trim() || 'shop',
        offerHighlight: textFormData.offerHighlight.trim(),
      };

      const updatedList = homepageTopBanners.map((b) =>
        b.id === textModalBanner.id ? { ...b, ...updates } : b
      );
      const saveRes = await saveStoreStateToServerDetailed({ homepageTopBanners: updatedList });
      if (!saveRes.ok) {
        console.error('[HomepageBannerManager] Text save failed:', saveRes);
        showToast(saveRes.error || 'Failed to save banner text to the database.', 'error');
        return;
      }
      updateHomepageTopBanner(textModalBanner.id, updates, { skipServerSync: true });

      showToast('Banner text saved permanently!', 'success');
      setTextModalBanner(null);
    } catch (err: any) {
      console.error('[HomepageBannerManager] Text save error:', err);
      showToast(err?.message || 'Failed to save text changes. Please try again.', 'error');
    }
  };

  // 3. TOGGLE SHOW / HIDE (Active vs Inactive)
  const handleToggleShowHide = async (banner: HomepageTopBanner) => {
    const nextState = !banner.enabled;
    const updatedList = homepageTopBanners.map((b) =>
      b.id === banner.id ? { ...b, enabled: nextState } : b
    );
    const saveRes = await saveStoreStateToServerDetailed({ homepageTopBanners: updatedList });
    if (!saveRes.ok) {
      console.error('[HomepageBannerManager] Toggle save failed:', saveRes);
      showToast(saveRes.error || 'Failed to update banner visibility in the database.', 'error');
      return;
    }
    updateHomepageTopBanner(banner.id, { enabled: nextState }, { skipServerSync: true });

    if (nextState) {
      showToast(`"${getBannerMeta(banner, 0).simpleName}" is now Active and visible on the website!`, 'success');
    } else {
      showToast(`"${getBannerMeta(banner, 0).simpleName}" is now Inactive and hidden from the website.`, 'info');
    }
  };

  // 4. SAVE CHANGES DIRECTLY ON CARD
  const handleCardSaveChanges = async (banner: HomepageTopBanner) => {
    try {
      const saveRes = await saveStoreStateToServerDetailed({ homepageTopBanners });
      if (!saveRes.ok) {
        console.error('[HomepageBannerManager] Card save failed:', saveRes);
        showToast(saveRes.error || 'Could not save banner changes to the database.', 'error');
        return;
      }
      setSavedFeedbackMap((prev) => ({ ...prev, [banner.id]: true }));
      showToast(`Changes for "${getBannerMeta(banner, 0).simpleName}" saved permanently!`, 'success');

      setTimeout(() => {
        setSavedFeedbackMap((prev) => ({ ...prev, [banner.id]: false }));
      }, 3000);
    } catch (err: any) {
      console.error('[HomepageBannerManager] Card save error:', err);
      showToast(err?.message || 'Could not save changes. Please try again.', 'error');
    }
  };

  // 5. ADD A NEW BANNER
  const handleOpenAddModal = () => {
    setIsAddModalOpen(true);
    setNewBannerData({
      bannerName: '',
      title: '',
      description: '',
      buttonText: 'SHOP NOW',
      buttonLink: 'shop',
      offerHighlight: '',
    });
    setNewBannerFile(null);
    setNewBannerPreview(null);
  };

  const handleNewBannerFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    setNewBannerFile(file);
    setNewBannerPreview(URL.createObjectURL(file));
  };

  const handleSaveNewBanner = async () => {
    if (!newBannerFile && !newBannerPreview) {
      showToast('Please select a picture for this banner.', 'error');
      return;
    }

    try {
      setIsAddingBanner(true);
      showToast('Optimizing banner image to WebP and uploading...', 'info');

      let imageUrl = 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80';
      if (newBannerFile) {
        imageUrl = await uploadMediaPermanently(newBannerFile, undefined, {
          entityType: 'banner',
          profile: 'banner',
        });
      }
      const optSummary = getOptimizationSummaryForUrl(imageUrl);

      const nextOrder = homepageTopBanners.length + 1;
      const bannerName = newBannerData.bannerName.trim() || `New Banner #${nextOrder}`;

      addHomepageTopBanner({
        enabled: true,
        bannerName,
        locationLabel: 'Homepage Hero Slider',
        badgeText: 'SPECIAL COLLECTION',
        title: newBannerData.title.trim() || bannerName,
        description: newBannerData.description.trim(),
        offerHighlight: newBannerData.offerHighlight.trim(),
        buttonText: newBannerData.buttonText.trim() || 'SHOP NOW',
        buttonLink: newBannerData.buttonLink.trim() || 'shop',
        showButton: true,
        imageUrl,
      });

      showToast(
        optSummary
          ? `"${bannerName}" saved! ${formatOptimizationNotice(optSummary)}`
          : `"${bannerName}" added and saved permanently!`,
        'success'
      );
      setIsAddModalOpen(false);
      setNewBannerFile(null);
      setNewBannerPreview(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to add banner. Please try again.', 'error');
    } finally {
      setIsAddingBanner(false);
    }
  };

  // Reordering helpers
  const handleMoveUp = (id: string) => {
    reorderHomepageTopBanners(id, 'up');
    showToast('Banner moved up. Order updated.', 'info');
  };

  const handleMoveDown = (id: string) => {
    reorderHomepageTopBanners(id, 'down');
    showToast('Banner moved down. Order updated.', 'info');
  };

  const handleDelete = (id: string, name: string) => {
    if (homepageTopBanners.length <= 1) {
      showToast('You must keep at least one banner on the website.', 'error');
      return;
    }
    deleteHomepageTopBanner(id);
    setConfirmDeleteId(null);
    showToast(`"${name}" was deleted.`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Top Simple Action Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900">
              Hero Slider & Banners ({sortedBanners.length} Total)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Every banner is displayed as a card below. Click <strong>Change Picture</strong> to upload a photo, or <strong>Edit Text</strong> to change headings and buttons.
          </p>
        </div>

        {/* Big, Clear + Add New Banner Button */}
        <button
          type="button"
          onClick={handleOpenAddModal}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold rounded-xl shadow-md transition-all hover:shadow-lg cursor-pointer shrink-0 w-full sm:w-auto"
        >
          <Plus className="w-5 h-5" />
          <span>+ Add New Banner</span>
        </button>
      </div>

      {/* Grid of Clean Banner Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sortedBanners.map((banner, index) => {
          const meta = getBannerMeta(banner, index);
          const isSaved = !!savedFeedbackMap[banner.id];

          return (
            <div
              key={banner.id}
              className={`bg-white rounded-2xl border transition-all overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md ${
                banner.enabled ? 'border-stone-200' : 'border-stone-300 opacity-90 bg-stone-50/50'
              }`}
            >
              {/* Card Header: Clear Banner Name & Active Status */}
              <div className="p-4 sm:p-5 border-b border-stone-100 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 text-stone-700 text-xs font-bold font-mono">
                      {index + 1}
                    </span>
                    <h4 className="font-serif text-lg font-bold text-stone-900 truncate">
                      {meta.simpleName}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-stone-500 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" />
                    <span className="truncate">{meta.whereItAppears}</span>
                  </div>
                </div>

                {/* Active / Inactive Badge */}
                <div className="shrink-0">
                  {banner.enabled ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-600 border border-stone-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-stone-400" />
                      Hidden
                    </span>
                  )}
                </div>
              </div>

              {/* Card Body: Existing Banner Image Preview */}
              <div className="p-4 sm:p-5 space-y-4">
                <div className="relative aspect-16/9 w-full bg-stone-100 rounded-xl overflow-hidden border border-stone-200 group">
                  {banner.imageUrl ? (
                    <img
                      src={banner.imageUrl}
                      alt={meta.simpleName}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-stone-400">
                      <ImageIcon className="w-10 h-10 mb-2 stroke-1" />
                      <span className="text-xs font-medium">No picture uploaded</span>
                    </div>
                  )}

                  {/* Quick overlay pill showing current button link */}
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                    <span className="px-2.5 py-1 rounded-md bg-black/75 backdrop-blur-xs text-white text-[11px] font-medium shadow-xs">
                      Button: {banner.buttonText || 'SHOP NOW'}
                    </span>
                    {banner.offerHighlight && (
                      <span className="px-2.5 py-1 rounded-md bg-[#B91C1C] text-white text-[11px] font-semibold shadow-xs">
                        {banner.offerHighlight}
                      </span>
                    )}
                  </div>
                </div>

                {/* Text summary display */}
                <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 space-y-1 text-xs">
                  <div className="font-semibold text-stone-800 line-clamp-1">
                    Heading: {banner.title || 'Untitled Banner'}
                  </div>
                  {banner.description && (
                    <div className="text-stone-500 line-clamp-2">
                      Description: {banner.description}
                    </div>
                  )}
                  <div className="text-stone-600 flex items-center gap-1 pt-0.5">
                    <LinkIcon className="w-3 h-3 text-stone-400" />
                    <span>Links to: <strong>{banner.buttonLink || 'shop'}</strong></span>
                  </div>
                </div>
              </div>

              {/* Card Footer: The 5 Simple, Clearly Visible Buttons */}
              <div className="p-4 sm:p-5 pt-0 border-t border-stone-100 bg-stone-50/40 mt-auto space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3">
                  {/* 1. Change Picture */}
                  <button
                    type="button"
                    onClick={() => handleOpenChangePicture(banner)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold rounded-lg border border-stone-300 shadow-2xs transition-all cursor-pointer"
                    title="Change or replace the picture for this banner"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Change Picture</span>
                  </button>

                  {/* 2. Edit Text */}
                  <button
                    type="button"
                    onClick={() => handleOpenEditText(banner, index)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold rounded-lg border border-stone-300 shadow-2xs transition-all cursor-pointer"
                    title="Edit banner heading, description and button text"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Edit Text</span>
                  </button>

                  {/* 3. Preview */}
                  <button
                    type="button"
                    onClick={() => setPreviewModalBanner(banner)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold rounded-lg border border-stone-300 shadow-2xs transition-all cursor-pointer"
                    title="Preview how this banner looks on the website"
                  >
                    <Eye className="w-3.5 h-3.5 text-purple-600" />
                    <span>Preview</span>
                  </button>

                  {/* 4. Show / Hide */}
                  <button
                    type="button"
                    onClick={() => handleToggleShowHide(banner)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg border shadow-2xs transition-all cursor-pointer ${
                      banner.enabled
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-stone-200 hover:bg-stone-300 text-stone-700 border-stone-300'
                    }`}
                    title={banner.enabled ? 'Click to hide this banner from website' : 'Click to show this banner on website'}
                  >
                    {banner.enabled ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Hide Banner</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-stone-600" />
                        <span>Show Banner</span>
                      </>
                    )}
                  </button>
                </div>

                {/* 5. Save Changes (Dedicated Row with Order Arrows) */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveUp(banner.id)}
                      className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      title="Move banner earlier in sequence"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === sortedBanners.length - 1}
                      onClick={() => handleMoveDown(banner.id)}
                      className="p-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                      title="Move banner later in sequence"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <span className="text-[11px] text-stone-400 pl-1">Order #{index + 1}</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {/* Delete button (safe inline confirmation) */}
                    {sortedBanners.length > 1 && (
                      confirmDeleteId === banner.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg">
                          <button
                            type="button"
                            onClick={() => handleDelete(banner.id, meta.simpleName)}
                            className="px-2 py-0.5 bg-red-600 text-white text-[11px] font-bold rounded cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-0.5 bg-white text-stone-600 border border-stone-200 text-[11px] font-medium rounded cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(banner.id)}
                          className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete banner"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )
                    )}

                    {/* 5. Save Changes Button */}
                    <button
                      type="button"
                      onClick={() => handleCardSaveChanges(banner)}
                      className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg shadow-2xs transition-all cursor-pointer ${
                        isSaved
                          ? 'bg-emerald-600 text-white shadow-emerald-200'
                          : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-red-200'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 animate-bounce" />
                          <span>Saved!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: CHANGE PICTURE (Easy Image Upload & Replace)                     */}
      {/* ========================================================================= */}
      {imageModalBanner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-stone-200 space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl font-bold text-stone-900">
                  Change Picture
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Banner: <strong>{getBannerMeta(imageModalBanner, 0).simpleName}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImageModalBanner(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current vs New Image Preview */}
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                {selectedImagePreview ? 'New Picture Preview' : 'Current Picture'}
              </label>

              <div className="aspect-16/9 w-full rounded-xl overflow-hidden bg-stone-100 border-2 border-dashed border-stone-300 relative flex items-center justify-center">
                {selectedImagePreview ? (
                  <img
                    src={selectedImagePreview}
                    alt="New Preview"
                    className="w-full h-full object-cover"
                  />
                ) : imageModalBanner.imageUrl ? (
                  <img
                    src={imageModalBanner.imageUrl}
                    alt="Current"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-stone-400 text-xs">No picture currently set</div>
                )}
              </div>

              {selectedImageFile && (
                <div className="flex items-center justify-between text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200">
                  <span className="truncate font-medium">{selectedImageFile.name}</span>
                  <span className="shrink-0 text-stone-500">
                    {(selectedImageFile.size / 1024).toFixed(0)} KB
                  </span>
                </div>
              )}
            </div>

            {/* Hidden file inputs */}
            <input
              ref={changePictureFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePictureFileSelected}
            />
            <input
              ref={changePictureCameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handlePictureFileSelected}
            />

            {/* Buttons */}
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => changePictureFileInputRef.current?.click()}
                  className="px-3 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl border border-stone-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#B91C1C]" />
                  <span>Gallery / Device</span>
                </button>
                <button
                  type="button"
                  onClick={() => changePictureCameraInputRef.current?.click()}
                  className="px-3 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl border border-stone-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#B91C1C]" />
                  <span>Take Photo</span>
                </button>
              </div>

              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  onClick={() => setImageModalBanner(null)}
                  className="flex-1 px-4 py-2.5 bg-white hover:bg-stone-100 text-stone-600 text-xs font-semibold rounded-xl border border-stone-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedImageFile || isUploadingImage}
                  onClick={handleSaveChangedPicture}
                  className="flex-1 px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isUploadingImage ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span className="truncate">{uploadProgressText || 'Optimizing & Saving...'}</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Replace Picture</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIT TEXT (Simple Text Editing)                                  */}
      {/* ========================================================================= */}
      {textModalBanner && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 space-y-5 animate-in fade-in zoom-in duration-150 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl font-bold text-stone-900">
                  Edit Banner Text
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Simple text settings for this banner. All fields are easy to fill out.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTextModalBanner(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 1. Banner Name */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Banner Name (for easy identification)
                </label>
                <input
                  type="text"
                  value={textFormData.bannerName}
                  onChange={(e) => setTextFormData({ ...textFormData, bannerName: e.target.value })}
                  placeholder="e.g. Main Homepage Banner, Sale Banner"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>

              {/* 2. Banner Heading */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Banner Heading (Large text on banner)
                </label>
                <input
                  type="text"
                  value={textFormData.title}
                  onChange={(e) => setTextFormData({ ...textFormData, title: e.target.value })}
                  placeholder="e.g. LUXURY READY-TO-WEAR PRET"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>

              {/* 3. Small Description */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Small Description (Optional subtext)
                </label>
                <textarea
                  rows={2}
                  value={textFormData.description}
                  onChange={(e) => setTextFormData({ ...textFormData, description: e.target.value })}
                  placeholder="e.g. Explore our latest luxury pret and festive silhouettes."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>

              {/* 4. Button Text */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={textFormData.buttonText}
                    onChange={(e) => setTextFormData({ ...textFormData, buttonText: e.target.value })}
                    placeholder="e.g. SHOP NOW"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                  />
                </div>

                {/* 5. Button Link */}
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Button Link
                  </label>
                  <select
                    value={textFormData.buttonLink}
                    onChange={(e) => setTextFormData({ ...textFormData, buttonLink: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                  >
                    {COMMON_PAGE_LINKS.map((link) => (
                      <option key={link.value} value={link.value}>
                        {link.label} ({link.value})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Offer Highlight Tag */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Special Offer Tag (Optional badge on banner)
                </label>
                <input
                  type="text"
                  value={textFormData.offerHighlight}
                  onChange={(e) => setTextFormData({ ...textFormData, offerHighlight: e.target.value })}
                  placeholder="e.g. FLAT 25% OFF · NEW DROP 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setTextModalBanner(null)}
                className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveTextChanges}
                className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold rounded-xl shadow-md cursor-pointer flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Text Changes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: PREVIEW (Easy Preview exactly as shown on website)               */}
      {/* ========================================================================= */}
      {previewModalBanner && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-stone-900 text-white rounded-2xl max-w-3xl w-full max-h-[92dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-stone-800 space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div>
                <h3 className="font-serif text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <Eye className="w-5 h-5 text-[#C9AA72]" />
                  <span>Banner Live Preview</span>
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  {getBannerMeta(previewModalBanner, 0).simpleName} · {getBannerMeta(previewModalBanner, 0).whereItAppears}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalBanner(null)}
                className="p-1.5 text-stone-400 hover:text-white rounded-lg hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Visual simulation of how it renders on storefront */}
            <div className="relative aspect-16/9 w-full rounded-2xl overflow-hidden border border-stone-700 shadow-2xl bg-stone-950 flex flex-col justify-end p-6 sm:p-10">
              {previewModalBanner.imageUrl ? (
                <img
                  src={previewModalBanner.imageUrl}
                  alt={previewModalBanner.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-stone-800 flex items-center justify-center text-stone-500">
                  No Image Uploaded
                </div>
              )}

              {/* Gradient overlay for text readability */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

              {/* Slide Content */}
              <div className="relative z-10 max-w-xl space-y-2.5">
                {previewModalBanner.offerHighlight && (
                  <span className="inline-block px-3 py-1 bg-[#B91C1C] text-white text-[11px] font-bold tracking-widest uppercase rounded-sm shadow-md">
                    {previewModalBanner.offerHighlight}
                  </span>
                )}

                <h2 className="font-serif text-xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight drop-shadow-md">
                  {previewModalBanner.title || 'YOUR BANNER HEADLINE'}
                </h2>

                {previewModalBanner.description && (
                  <p className="text-xs sm:text-sm text-stone-200 line-clamp-2 drop-shadow-sm font-sans">
                    {previewModalBanner.description}
                  </p>
                )}

                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-stone-900 text-xs font-bold uppercase tracking-wider rounded-sm shadow-lg">
                    {previewModalBanner.buttonText || 'SHOP NOW'}
                    <ExternalLink className="w-3.5 h-3.5 text-stone-900" />
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-stone-400 pt-2">
              <span>This is exactly how this banner appears to website visitors.</span>
              <button
                type="button"
                onClick={() => setPreviewModalBanner(null)}
                className="px-4 py-2 bg-stone-800 hover:bg-stone-700 text-white rounded-lg cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: + ADD NEW BANNER                                                */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-stone-200 space-y-5 animate-in fade-in zoom-in duration-150 max-h-[92dvh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-serif text-xl font-bold text-stone-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#B91C1C]" />
                  <span>Add New Banner</span>
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Upload a photo and fill in simple details to create a new banner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* 1. Banner Name */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Banner Name
                </label>
                <input
                  type="text"
                  value={newBannerData.bannerName}
                  onChange={(e) => setNewBannerData({ ...newBannerData, bannerName: e.target.value })}
                  placeholder="e.g. Festive Eid Banner, Winter Sale Banner"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>

              {/* 2. Upload Picture */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Upload Picture
                </label>
                <input
                  ref={addBannerFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleNewBannerFileSelected}
                />
                <input
                  ref={addBannerCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handleNewBannerFileSelected}
                />

                <div
                  onClick={() => addBannerFileInputRef.current?.click()}
                  className="aspect-16/9 w-full rounded-xl border-2 border-dashed border-stone-300 hover:border-[#B91C1C] bg-stone-50 hover:bg-stone-100 flex flex-col items-center justify-center p-4 transition-all cursor-pointer relative overflow-hidden"
                >
                  {newBannerPreview ? (
                    <img
                      src={newBannerPreview}
                      alt="Selected Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-center space-y-2">
                      <div className="w-10 h-10 rounded-full bg-stone-200 text-stone-600 flex items-center justify-center">
                        <Upload className="w-5 h-5 text-[#B91C1C]" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-stone-800">
                          Tap to Select Photo from Gallery / Device
                        </span>
                        <p className="text-[11px] text-stone-400 mt-0.5">
                          Recommended wide image (JPG, PNG, WebP, HEIC)
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => addBannerFileInputRef.current?.click()}
                    className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl border border-stone-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Gallery / Device</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addBannerCameraInputRef.current?.click()}
                    className="py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl border border-stone-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Take Photo</span>
                  </button>
                </div>

                {newBannerFile && (
                  <p className="text-xs text-emerald-700 mt-1 font-medium">
                    ✓ Selected: {newBannerFile.name} ({(newBannerFile.size / 1024).toFixed(0)} KB)
                  </p>
                )}
              </div>

              {/* 3. Heading */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Banner Heading (Large text on banner)
                </label>
                <input
                  type="text"
                  value={newBannerData.title}
                  onChange={(e) => setNewBannerData({ ...newBannerData, title: e.target.value })}
                  placeholder="e.g. NEW SEASONAL DROP 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>

              {/* 4. Description */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={newBannerData.description}
                  onChange={(e) => setNewBannerData({ ...newBannerData, description: e.target.value })}
                  placeholder="e.g. Handcrafted ready-to-wear luxury ensembles in rich seasonal fabrics."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>

              {/* 5. Button Text & Link */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={newBannerData.buttonText}
                    onChange={(e) => setNewBannerData({ ...newBannerData, buttonText: e.target.value })}
                    placeholder="e.g. SHOP NOW"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Button Link
                  </label>
                  <select
                    value={newBannerData.buttonLink}
                    onChange={(e) => setNewBannerData({ ...newBannerData, buttonLink: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                  >
                    {COMMON_PAGE_LINKS.map((link) => (
                      <option key={link.value} value={link.value}>
                        {link.label} ({link.value})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 6. Special Offer Tag */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Special Offer Tag (Optional)
                </label>
                <input
                  type="text"
                  value={newBannerData.offerHighlight}
                  onChange={(e) => setNewBannerData({ ...newBannerData, offerHighlight: e.target.value })}
                  placeholder="e.g. FLAT 20% OFF · USE CODE: ROSHI20"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C]"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isAddingBanner}
                onClick={handleSaveNewBanner}
                className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold rounded-xl shadow-md cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                {isAddingBanner ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving Banner...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Banner</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
