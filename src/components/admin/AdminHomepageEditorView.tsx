import React, { useState } from 'react';
import {
  Monitor,
  Edit2,
  Image as ImageIcon,
  Check,
  X,
  Sparkles,
  ExternalLink,
  Layers,
  ShoppingBag,
  Droplets,
  Star,
  ShieldCheck,
  Megaphone,
  Plus,
  Trash2,
  RefreshCw,
  Eye,
  ArrowUp,
  ArrowDown,
  Upload,
  ChevronRight,
  Sliders,
  CheckCircle2,
  HelpCircle,
  Smartphone,
  LayoutTemplate,
} from 'lucide-react';
import { Product, StoreSettings, HomepageTopBanner } from '../../types';
import { BrandLogo } from '../common/BrandLogo';
import { CategoryImageUploader } from './CategoryImageUploader';
import { useStore } from '../../context/StoreContext';
import {
  MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
  resolveMainCategoryRepresentativeImage,
} from '../../data/categoryRepresentativeImages';

interface AdminHomepageEditorViewProps {
  settings: StoreSettings;
  onUpdateSettings: (settings: Partial<StoreSettings>) => void;
  products: Product[];
  onSelectTab: (tab: any) => void;
}

type EditingSectionId =
  | 'logo'
  | 'announcement'
  | 'hero-slider'
  | 'categories'
  | 'new-arrivals'
  | 'collections'
  | 'bestsellers'
  | 'herbal-essence'
  | 'why-roshis'
  | 'reviews-instagram'
  | null;

export const AdminHomepageEditorView: React.FC<AdminHomepageEditorViewProps> = ({
  settings,
  onUpdateSettings,
  products,
  onSelectTab,
}) => {
  const {
    showToast,
    homepageTopBanners,
    updateHomepageTopBanner,
    addHomepageTopBanner,
    collections,
    updateCollection,
    herbalEssenceSettings,
    updateHerbalEssenceSettings,
    mainCategoryImages,
    updateMainCategoryImage,
    navigate,
  } = useStore();

  // Active modal/editor state
  const [activeSection, setActiveSection] = useState<EditingSectionId>(null);
  const [searchFilter, setSearchFilter] = useState<string>('all');

  // --- 1. Logo & Branding Form State ---
  const [logoUrl, setLogoUrl] = useState<string>(settings.customBrandLogoUrl || '');
  const [brandTagline, setBrandTagline] = useState<string>(settings.brandTagline || 'READY TO WEAR');
  const [logoHeight, setLogoHeight] = useState<number>(settings.customBrandLogoHeight || 44);

  // --- 2. Announcement Bar Form State ---
  const [announcementText, setAnnouncementText] = useState<string>(
    settings.announcementText || 'Complimentary Shipping Across Pakistan on Orders Above PKR 5,000'
  );
  const [announcementEnabled, setAnnouncementEnabled] = useState<boolean>(
    settings.announcementEnabled ?? true
  );
  const [announcementBadge, setAnnouncementBadge] = useState<string>(
    settings.announcementBadge || 'COMPLIMENTARY SHIPPING'
  );
  const [announcementLink, setAnnouncementLink] = useState<string>(
    settings.announcementLink || 'shop'
  );

  // --- 3. Hero Slider Slide Editor State ---
  const [editingSlideIndex, setEditingSlideIndex] = useState<number | null>(null);
  const [heroSlides, setHeroSlides] = useState<HomepageTopBanner[]>(() =>
    homepageTopBanners && homepageTopBanners.length > 0
      ? [...homepageTopBanners]
      : [
          {
            id: 'slide-default-1',
            order: 1,
            enabled: true,
            badgeText: 'NEW DROP 2026',
            title: 'ROSHI’S READY TO WEAR',
            description: 'Explore contemporary luxury pret silhouettes and festive ensembles.',
            offerHighlight: 'FLAT 25% OFF',
            buttonText: 'SHOP THE COLLECTION',
            buttonLink: 'shop',
            imageUrl:
              'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
          },
        ]
  );
  const [sliderDisplayOrder, setSliderDisplayOrder] = useState<'admin' | 'random'>(
    settings.heroSliderDisplayOrder || 'admin'
  );

  // --- 4. Category Display Images Form State ---
  const defaultCategoryData: Record<
    string,
    { title: string; tagline: string; badge: string; image: string }
  > = {
    women: {
      title: 'WOMEN',
      tagline: 'Raw Silk, Lawn & Co-ords',
      badge: 'Women’s Pret',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women,
    },
    men: {
      title: 'MEN',
      tagline: 'Modern Essentials · Kurta Pret',
      badge: 'Menswear',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.men,
    },
    'western-wear': {
      title: 'WESTERN WEAR',
      tagline: 'Tops, Blazers, Dresses & Co-ords',
      badge: 'Western Pret',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES['western-wear'],
    },
    kids: {
      title: 'KIDS',
      tagline: 'Festive & Daily Cotton Sets',
      badge: 'Boys & Girls',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.kids,
    },
    'herbal-oil': {
      title: 'HERBAL ESSENCE OIL',
      tagline: '100% Organic Botanical Therapy',
      badge: 'Hair Therapy',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'],
    },
    accessories: {
      title: 'OTHER ACCESSORIES',
      tagline: 'Jewelry, Bags, Watches & Accents',
      badge: 'Accessories',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.accessories,
    },
  };

  const [categoryVisualsForm, setCategoryVisualsForm] = useState<
    Record<string, { title?: string; tagline?: string; badge?: string; image?: string }>
  >(() => {
    const initialized: Record<string, { title?: string; tagline?: string; badge?: string; image?: string }> = {};
    Object.keys(defaultCategoryData).forEach((key) => {
      const base = defaultCategoryData[key];
      const existing = settings.categoryVisuals?.[key] || {};
      initialized[key] = {
        ...base,
        ...existing,
        image: resolveMainCategoryRepresentativeImage(key, mainCategoryImages, settings.categoryVisuals),
      };
    });
    return initialized;
  });
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('women');

  // --- 5. New Arrivals Form State ---
  const [newArrivalsBadge, setNewArrivalsBadge] = useState<string>(
    settings.newArrivalsBadge || 'Fresh Off The Rack'
  );
  const [newArrivalsTitle, setNewArrivalsTitle] = useState<string>(
    settings.newArrivalsTitle || 'NEW ARRIVALS'
  );
  const [newArrivalsSubtitle, setNewArrivalsSubtitle] = useState<string>(
    settings.newArrivalsSubtitle || 'Fresh styles. New season. Made for you.'
  );
  const [newArrivalsBannerImage, setNewArrivalsBannerImage] = useState<string>(
    settings.newArrivalsBannerImage ||
      '/uploads/roshi_new_arrivals_main_1794330239009.jpg'
  );

  // --- 6. Explore Our Collection Form State ---
  const [collectionsBadge, setCollectionsBadge] = useState<string>(
    settings.collectionsBadge || 'Women’s Curated Lines'
  );
  const [collectionsTitle, setCollectionsTitle] = useState<string>(
    settings.collectionsTitle || 'EXPLORE OUR COLLECTION'
  );
  const [collectionsSubtitle, setCollectionsSubtitle] = useState<string>(
    settings.collectionsSubtitle ||
      'Discover signature Pakistani ready-to-wear silhouettes and curated pret ensembles.'
  );
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(
    collections[0]?.id || 'card-1'
  );
  const [editingCollectionCard, setEditingCollectionCard] = useState<{
    id: string;
    title: string;
    tagline: string;
    description: string;
    image: string;
  } | null>(null);

  // --- 7. Bestsellers Form State ---
  const [bestsellersBadge, setBestsellersBadge] = useState<string>(
    settings.bestsellersBadge || 'Customer Favorites'
  );
  const [bestsellersTitle, setBestsellersTitle] = useState<string>(
    settings.bestsellersTitle || 'BESTSELLERS'
  );
  const [bestsellersSubtitle, setBestsellersSubtitle] = useState<string>(
    settings.bestsellersSubtitle ||
      'Loved by our customers. Most-coveted designs and timeless essentials.'
  );
  const [bestsellersBannerImage, setBestsellersBannerImage] = useState<string>(
    settings.bestsellersBannerImage ||
      '/uploads/roshi_bestseller_main_1794330217896.jpg'
  );

  // --- 8. Herbal Essence Oil Form State ---
  const [herbalHeading, setHerbalHeading] = useState<string>(
    herbalEssenceSettings?.heading || 'Botanical Scalp & Hair Therapy'
  );
  const [herbalSubheading, setHerbalSubheading] = useState<string>(
    herbalEssenceSettings?.subheading || '100% Organic Botanical Therapy'
  );
  const [herbalDescription, setHerbalDescription] = useState<string>(
    herbalEssenceSettings?.description ||
      'Formulated with 12 cold-pressed organic botanicals, rosemary extract, and amla essence to strengthen roots, halt hair fall, and restore lustrous density.'
  );
  const [herbalPrice, setHerbalPrice] = useState<number>(
    Number(herbalEssenceSettings?.price) || 2450
  );
  const [herbalOriginalPrice, setHerbalOriginalPrice] = useState<number>(
    Number(herbalEssenceSettings?.originalPrice) || 2850
  );
  const [herbalOfferBadge, setHerbalOfferBadge] = useState<string>(
    herbalEssenceSettings?.offerBadge || 'Save PKR 400'
  );
  const [herbalImage, setHerbalImage] = useState<string>(
    herbalEssenceSettings?.imageUrl ||
      MAIN_CATEGORY_REPRESENTATIVE_IMAGES['herbal-oil']
  );
  const [herbalButtonText, setHerbalButtonText] = useState<string>(
    herbalEssenceSettings?.primaryButtonText || 'Shop Now'
  );

  // --- 9. Why ROSHI'S Form State ---
  const [whyRoshisBadge, setWhyRoshisBadge] = useState<string>(
    settings.whyRoshisBadge || 'The ROSHI’S Standard'
  );
  const [whyRoshisTitle, setWhyRoshisTitle] = useState<string>(
    settings.whyRoshisTitle || 'WHY SHOP ROSHI’S?'
  );

  // Save Handlers
  const handleSaveLogo = () => {
    onUpdateSettings({
      customBrandLogoUrl: logoUrl.trim() || undefined,
      brandTagline: brandTagline.trim() || undefined,
      customBrandLogoHeight: logoHeight,
    });
    showToast('Store logo and branding saved successfully!', 'success');
    setActiveSection(null);
  };

  const handleSaveAnnouncement = () => {
    onUpdateSettings({
      announcementText: announcementText.trim(),
      announcementEnabled,
      announcementBadge: announcementBadge.trim(),
      announcementLink: announcementLink.trim(),
    });
    showToast('Announcement Bar updated successfully!', 'success');
    setActiveSection(null);
  };

  const handleSaveHeroSlider = () => {
    onUpdateSettings({ heroSliderDisplayOrder: sliderDisplayOrder });
    // Update individual banners in store
    heroSlides.forEach((slide) => {
      updateHomepageTopBanner(slide.id, slide);
    });
    showToast('Hero slides and banners updated permanently!', 'success');
    setActiveSection(null);
  };

  const handleSaveCategoryVisuals = async () => {
    onUpdateSettings({
      categoryVisuals: categoryVisualsForm,
    });
    // Keep mainCategoryImages in sync with edited homepage cards
    await Promise.all(
      Object.entries(categoryVisualsForm).map(([deptKey, val]) => {
        if (val?.image && val.image.trim() !== '') {
          return updateMainCategoryImage(deptKey, val.image.trim());
        }
        return Promise.resolve();
      })
    );
    showToast('Category display visuals updated successfully!', 'success');
    setActiveSection(null);
  };

  const handleSaveNewArrivals = () => {
    onUpdateSettings({
      newArrivalsBadge: newArrivalsBadge.trim(),
      newArrivalsTitle: newArrivalsTitle.trim(),
      newArrivalsSubtitle: newArrivalsSubtitle.trim(),
      newArrivalsBannerImage: newArrivalsBannerImage.trim(),
    });
    showToast('New Arrivals section visuals saved!', 'success');
    setActiveSection(null);
  };

  const handleSaveCollections = () => {
    onUpdateSettings({
      collectionsBadge: collectionsBadge.trim(),
      collectionsTitle: collectionsTitle.trim(),
      collectionsSubtitle: collectionsSubtitle.trim(),
    });
    if (editingCollectionCard) {
      updateCollection(editingCollectionCard.id, {
        title: editingCollectionCard.title,
        tagline: editingCollectionCard.tagline,
        description: editingCollectionCard.description,
        image: editingCollectionCard.image,
      });
    }
    showToast('Explore Collections section visuals saved!', 'success');
    setActiveSection(null);
  };

  const handleSaveBestsellers = () => {
    onUpdateSettings({
      bestsellersBadge: bestsellersBadge.trim(),
      bestsellersTitle: bestsellersTitle.trim(),
      bestsellersSubtitle: bestsellersSubtitle.trim(),
      bestsellersBannerImage: bestsellersBannerImage.trim(),
    });
    showToast('Bestsellers section visuals saved!', 'success');
    setActiveSection(null);
  };

  const handleSaveHerbalEssence = () => {
    updateHerbalEssenceSettings({
      heading: herbalHeading,
      subheading: herbalSubheading,
      description: herbalDescription,
      price: herbalPrice,
      originalPrice: herbalOriginalPrice,
      offerBadge: herbalOfferBadge,
      imageUrl: herbalImage,
      primaryButtonText: herbalButtonText,
    });
    showToast('Herbal Essence Oil section saved!', 'success');
    setActiveSection(null);
  };

  const handleSaveWhyRoshis = () => {
    onUpdateSettings({
      whyRoshisBadge: whyRoshisBadge.trim(),
      whyRoshisTitle: whyRoshisTitle.trim(),
    });
    showToast('Why ROSHI’S trust pillars section saved!', 'success');
    setActiveSection(null);
  };

  // Section cards metadata
  const sectionsList = [
    {
      id: 'logo' as EditingSectionId,
      badge: 'Header & Identity',
      title: 'Store Logo & Brand Lockup',
      description:
        'Official ROSHI’S signature emblem or upload your custom high-res logo from device with instant preview.',
      icon: LayoutTemplate,
      status: logoUrl ? 'Custom Logo Active' : 'Default ROSHI’S Monogram',
      category: 'header',
      preview: logoUrl,
    },
    {
      id: 'announcement' as EditingSectionId,
      badge: 'Top of Page',
      title: 'Announcement & Free Shipping Bar',
      description:
        'Top marquee text, promotional badge, store link, and visibility switch across desktop & mobile.',
      icon: Sparkles,
      status: announcementEnabled ? `Active: "${announcementText.slice(0, 38)}..."` : 'Hidden',
      category: 'header',
    },
    {
      id: 'hero-slider' as EditingSectionId,
      badge: 'Hero & Promotions',
      title: 'Mobile Hero Slider & Top Banners',
      description:
        'Manage sliding banners: headlines, captions, offer badges, CTA buttons, and upload photos from your device.',
      icon: ImageIcon,
      status: `${heroSlides.length} Active Slide(s)`,
      category: 'hero',
      preview: heroSlides[0]?.imageUrl,
    },
    {
      id: 'categories' as EditingSectionId,
      badge: 'Departments',
      title: 'Category Display Cards (Shop by Category)',
      description:
        'Custom titles, subtitles, badges, and device photo uploads for Women, Men, Western, Kids, Herbal, & Accessories.',
      icon: Layers,
      status: '6 Main Departments',
      category: 'categories',
      preview: categoryVisualsForm['women']?.image,
    },
    {
      id: 'new-arrivals' as EditingSectionId,
      badge: 'Showcase Drop',
      title: 'New Arrivals ("Fresh Off The Rack")',
      description:
        'Headline, season subtitle, badge, and full-width editorial model campaign banner image.',
      icon: ShoppingBag,
      status: newArrivalsTitle,
      category: 'products',
      preview: newArrivalsBannerImage,
    },
    {
      id: 'collections' as EditingSectionId,
      badge: 'Curated Lines',
      title: 'Explore Our Collection (Four-by-Four Cards)',
      description:
        'Manage 15+ curated collection navigation cards: One-Piece, Two-Piece, Three-Piece, Western, Silk & Seasonal Edits.',
      icon: Sparkles,
      status: `${collections.length || 15} Curated Collection Cards`,
      category: 'categories',
      preview: collections[0]?.image || MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women,
    },
    {
      id: 'bestsellers' as EditingSectionId,
      badge: 'Customer Favorites',
      title: 'Bestsellers Section Visuals',
      description:
        'Section heading, tagline, customer favorites badge, and prominent editorial campaign image.',
      icon: Star,
      status: bestsellersTitle,
      category: 'products',
      preview: bestsellersBannerImage,
    },
    {
      id: 'herbal-essence' as EditingSectionId,
      badge: 'Botanical Hair Care',
      title: 'Herbal Essence Oil Section',
      description:
        'Promotional headline, description, bottle photo upload from device, pricing, offer badge, and instant buy button.',
      icon: Droplets,
      status: `PKR ${herbalPrice.toLocaleString()} (${herbalOfferBadge})`,
      category: 'special',
      preview: herbalImage,
    },
    {
      id: 'why-roshis' as EditingSectionId,
      badge: 'Brand Values',
      title: 'Why ROSHI’S / Trust Pillars Section',
      description:
        'Section heading, badge, and the 6 trust pillars: Pure Fabrics, Master Tailoring, Swift Delivery, Concierge Support.',
      icon: ShieldCheck,
      status: whyRoshisTitle,
      category: 'trust',
    },
  ];

  const filteredSections = sectionsList.filter((s) => {
    if (searchFilter === 'all') return true;
    return s.category === searchFilter;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Top Header Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B91C1C]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#B91C1C]">
              No-Code Storefront Customizer
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            Home Page Visuals & Sections
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans mt-1 max-w-2xl">
            Click on <strong className="text-stone-800">any section below</strong> or its prominent{' '}
            <strong className="text-[#B91C1C]">"Edit Section"</strong> button to open its dedicated
            editing interface. Upload photos directly from your phone or PC, customize headlines,
            captions, and save changes permanently to your live website!
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="py-2.5 px-4 bg-[#FCFAF7] hover:bg-[#211C1D] text-stone-800 hover:text-white border border-[#C9AA72]/60 hover:border-[#C9AA72] rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#C9AA72]" />
            <span>View Live Store</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'all', label: 'All Homepage Sections' },
          { id: 'header', label: 'Header & Branding' },
          { id: 'hero', label: 'Hero & Sliders' },
          { id: 'categories', label: 'Categories & Collections' },
          { id: 'products', label: 'New Arrivals & Bestsellers' },
          { id: 'special', label: 'Herbal Essence Oil' },
          { id: 'trust', label: 'Trust & Pillars' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSearchFilter(tab.id)}
            className={`py-2 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              searchFilter === tab.id
                ? 'bg-[#211C1D] text-white shadow-2xs'
                : 'bg-white hover:bg-stone-100 text-stone-600 border border-stone-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sections Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {filteredSections.map((sec) => {
          const Icon = sec.icon;
          return (
            <div
              key={sec.id}
              onClick={() => setActiveSection(sec.id)}
              className="group bg-white rounded-2xl border border-stone-200 hover:border-[#B91C1C]/60 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                {/* Visual Thumbnail or Icon */}
                {sec.preview ? (
                  <div className="w-16 h-16 rounded-xl bg-stone-100 border border-stone-200 overflow-hidden shrink-0 relative group-hover:border-[#C9AA72] transition-colors">
                    <img
                      src={sec.preview}
                      alt={sec.title}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0 group-hover:bg-[#B91C1C]/10 group-hover:text-[#B91C1C] transition-colors">
                    <Icon className="w-7 h-7" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold text-[#B91C1C] uppercase tracking-wider">
                      {sec.badge}
                    </span>
                    <span className="text-stone-300">·</span>
                    <span className="text-[11px] font-medium text-stone-500 truncate">
                      {sec.status}
                    </span>
                  </div>

                  <h3 className="font-serif font-bold text-lg text-stone-900 group-hover:text-[#B91C1C] transition-colors">
                    {sec.title}
                  </h3>
                  <p className="text-xs text-stone-500 line-clamp-2 mt-1">
                    {sec.description}
                  </p>
                </div>
              </div>

              {/* Action Bar */}
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                <span className="text-[11px] text-stone-400 font-medium flex items-center gap-1 group-hover:text-stone-700 transition-colors">
                  <span>Click to open editor</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveSection(sec.id);
                  }}
                  className="py-2 px-4 bg-stone-900 hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit Section</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 1. EDIT LOGO & BRANDING MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'logo' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#B91C1C] flex items-center justify-center">
                  <LayoutTemplate className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit Store Logo & Branding
                  </h3>
                  <p className="text-xs text-stone-500">
                    Upload your high-res brand logo from your device
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Dual Background Preview */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">
                Live Logo Preview (Light & Dark Storefront Views)
              </label>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#FCFAF7] border border-stone-200 rounded-xl p-4 flex flex-col items-center justify-center min-h-[90px] text-center">
                  <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider mb-2">
                    Light Background (Navbar)
                  </span>
                  <BrandLogo
                    variant="horizontal"
                    size="sm"
                    theme="light"
                    customLogoUrl={logoUrl}
                    tagline={brandTagline}
                  />
                </div>
                <div className="bg-[#211C1D] border border-stone-800 rounded-xl p-4 flex flex-col items-center justify-center min-h-[90px] text-center">
                  <span className="text-[9px] uppercase font-bold text-stone-500 tracking-wider mb-2">
                    Dark Background (Footer)
                  </span>
                  <BrandLogo
                    variant="horizontal"
                    size="sm"
                    theme="dark"
                    customLogoUrl={logoUrl}
                    tagline={brandTagline}
                  />
                </div>
              </div>
            </div>

            {/* Device Media Uploader */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">
                Upload Logo from Device
              </label>
              <CategoryImageUploader
                label="Custom Logo Image"
                subLabel="Click 'Upload from Device' to select PNG with transparent background, JPG, SVG or WEBP"
                imageUrl={logoUrl}
                onChange={(url) => setLogoUrl(url)}
                aspectRatio="aspect-[3/1]"
              />
            </div>

            {/* Brand Tagline Input */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Brand Tagline (Shown below logo)
              </label>
              <input
                type="text"
                value={brandTagline}
                onChange={(e) => setBrandTagline(e.target.value)}
                placeholder="READY TO WEAR"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:border-[#C9AA72] outline-hidden"
              />
              <p className="text-[11px] text-stone-500">
                Default: "READY TO WEAR" with metallic champagne gold accents.
              </p>
            </div>

            {/* Direct Image URL Option (Optional) */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Direct Image URL (Alternative)
              </label>
              <input
                type="url"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                placeholder="https://.../brand-logo.png"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:border-[#C9AA72] outline-hidden"
              />
            </div>

            {/* Reset to Default Button */}
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl('')}
                className="text-xs text-rose-600 hover:text-rose-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset to Official ROSHI’S Signature Monogram</span>
              </button>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveLogo}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Logo Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. EDIT ANNOUNCEMENT BAR MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'announcement' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit Announcement Bar
                  </h3>
                  <p className="text-xs text-stone-500">
                    Top notification ribbon for free shipping & promos
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Banner Preview */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-700">Live Preview</label>
              <div className="bg-[#211C1D] text-white py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-center">
                <span className="px-2 py-0.5 bg-[#B91C1C] text-white font-bold rounded-full text-[10px] tracking-wider uppercase">
                  {announcementBadge || 'OFFER'}
                </span>
                <span className="truncate">{announcementText}</span>
              </div>
            </div>

            {/* Visibility Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-200 rounded-xl">
              <div>
                <span className="text-xs font-bold text-stone-900 block">
                  Show Announcement Bar
                </span>
                <span className="text-[11px] text-stone-500">
                  Display at the top of every page in store
                </span>
              </div>
              <input
                type="checkbox"
                id="toggle-announcement-enabled"
                checked={announcementEnabled}
                onChange={(e) => setAnnouncementEnabled(e.target.checked)}
                className="w-5 h-5 accent-[#B91C1C] cursor-pointer"
              />
            </div>

            {/* Announcement Text */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Announcement Message
              </label>
              <textarea
                rows={2}
                value={announcementText}
                onChange={(e) => setAnnouncementText(e.target.value)}
                placeholder="Complimentary Shipping Across Pakistan on Orders Above PKR 5,000"
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:border-[#C9AA72] outline-hidden resize-none"
              />
            </div>

            {/* Badge Tag */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Highlight Tag / Badge
                </label>
                <input
                  type="text"
                  value={announcementBadge}
                  onChange={(e) => setAnnouncementBadge(e.target.value)}
                  placeholder="FREE SHIPPING"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:border-[#C9AA72] outline-hidden"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Target Store Link
                </label>
                <select
                  value={announcementLink}
                  onChange={(e) => setAnnouncementLink(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm focus:bg-white focus:border-[#C9AA72] outline-hidden cursor-pointer"
                >
                  <option value="shop">Entire Shop</option>
                  <option value="women">Women's Pret</option>
                  <option value="western-wear">Western Wear</option>
                  <option value="men">Menswear</option>
                  <option value="new-arrivals">New Arrivals</option>
                  <option value="collections">Explore Collections</option>
                  <option value="bestsellers">Bestsellers</option>
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAnnouncement}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Announcement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. HERO SLIDER & MOBILE BANNERS MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'hero-slider' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-6 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#B91C1C] flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Mobile Hero Slider & Promotional Banners
                  </h3>
                  <p className="text-xs text-stone-500">
                    Add, edit, reorder slides, and upload high-res images from your device
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Display Order Selection */}
            <div className="flex items-center justify-between p-3.5 bg-stone-50 border border-stone-200 rounded-xl">
              <div>
                <span className="text-xs font-bold text-stone-900 block">
                  Slides Playback Sequence
                </span>
                <span className="text-[11px] text-stone-500">
                  Show in configured order or non-repeating random cycle
                </span>
              </div>
              <select
                value={sliderDisplayOrder}
                onChange={(e) => setSliderDisplayOrder(e.target.value as 'admin' | 'random')}
                className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <option value="admin">Sequential (Admin Order)</option>
                <option value="random">Shuffle All Slides</option>
              </select>
            </div>

            {/* Slides List & Editor */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                  Active Slides ({heroSlides.length})
                </span>

                <button
                  type="button"
                  onClick={() => {
                    const newSlide: HomepageTopBanner = {
                      id: `slide-${Date.now()}`,
                      order: heroSlides.length + 1,
                      enabled: true,
                      badgeText: 'SPECIAL PROMO',
                      title: 'NEW FESTIVE EDIT',
                      description: 'Luxury pret silhouettes crafted for effortless grace.',
                      offerHighlight: 'SAVE 20%',
                      buttonText: 'EXPLORE NOW',
                      buttonLink: 'shop',
                      imageUrl:
                        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=80',
                    };
                    setHeroSlides([...heroSlides, newSlide]);
                    setEditingSlideIndex(heroSlides.length);
                  }}
                  className="py-1.5 px-3 bg-stone-900 hover:bg-[#B91C1C] text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Slide</span>
                </button>
              </div>

              {/* Slides Grid / List */}
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {heroSlides.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className={`p-3.5 rounded-xl border transition-all ${
                      editingSlideIndex === idx
                        ? 'border-[#B91C1C] bg-rose-50/20'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Thumbnail */}
                      <div className="w-16 h-12 rounded-lg bg-stone-100 overflow-hidden border border-stone-200 shrink-0">
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold text-[#B91C1C] uppercase px-1.5 py-0.5 bg-rose-50 rounded">
                            {slide.badgeText || `Slide #${idx + 1}`}
                          </span>
                          <span className="text-xs font-bold text-stone-900 truncate">
                            {slide.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          {slide.description}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingSlideIndex(editingSlideIndex === idx ? null : idx)}
                          className="py-1.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-xs font-semibold cursor-pointer"
                        >
                          {editingSlideIndex === idx ? 'Close Edit' : 'Edit Details'}
                        </button>

                        {heroSlides.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setHeroSlides(heroSlides.filter((_, i) => i !== idx));
                              if (editingSlideIndex === idx) setEditingSlideIndex(null);
                            }}
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                            title="Delete Slide"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Slide Details Editor */}
                    {editingSlideIndex === idx && (
                      <div className="mt-4 pt-4 border-t border-stone-200 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-stone-700">
                              Slide Headline / Title
                            </label>
                            <input
                              type="text"
                              value={slide.title}
                              onChange={(e) => {
                                const up = [...heroSlides];
                                up[idx].title = e.target.value;
                                setHeroSlides(up);
                              }}
                              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-stone-700">
                              Badge Tag (e.g. NEW DROP 2026)
                            </label>
                            <input
                              type="text"
                              value={slide.badgeText || ''}
                              onChange={(e) => {
                                const up = [...heroSlides];
                                up[idx].badgeText = e.target.value;
                                setHeroSlides(up);
                              }}
                              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-stone-700">
                            Subcaption / Description
                          </label>
                          <input
                            type="text"
                            value={slide.description || ''}
                            onChange={(e) => {
                              const up = [...heroSlides];
                              up[idx].description = e.target.value;
                              setHeroSlides(up);
                            }}
                            className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-stone-700">
                              Offer Highlight
                            </label>
                            <input
                              type="text"
                              value={slide.offerHighlight || ''}
                              onChange={(e) => {
                                const up = [...heroSlides];
                                up[idx].offerHighlight = e.target.value;
                                setHeroSlides(up);
                              }}
                              placeholder="FLAT 25% OFF"
                              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-stone-700">
                              CTA Button Label
                            </label>
                            <input
                              type="text"
                              value={slide.buttonText || ''}
                              onChange={(e) => {
                                const up = [...heroSlides];
                                up[idx].buttonText = e.target.value;
                                setHeroSlides(up);
                              }}
                              placeholder="SHOP NOW"
                              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-stone-700">
                              Button Destination
                            </label>
                            <select
                              value={slide.buttonLink || 'shop'}
                              onChange={(e) => {
                                const up = [...heroSlides];
                                up[idx].buttonLink = e.target.value;
                                setHeroSlides(up);
                              }}
                              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs cursor-pointer"
                            >
                              <option value="shop">Entire Shop</option>
                              <option value="women">Women</option>
                              <option value="western-wear">Western</option>
                              <option value="men">Men</option>
                              <option value="new-arrivals">New Arrivals</option>
                              <option value="collections">Collections</option>
                              <option value="bestsellers">Bestsellers</option>
                            </select>
                          </div>
                        </div>

                        {/* Slide Image Device Upload */}
                        <div className="space-y-1 pt-1">
                          <label className="block text-[11px] font-bold text-stone-700">
                            Slide Image (Upload from Device or paste URL)
                          </label>
                          <CategoryImageUploader
                            label={`Slide #${idx + 1} Image`}
                            subLabel="High-resolution banner photo (recommended: 1200x600 or 16:9)"
                            imageUrl={slide.imageUrl}
                            onChange={(url) => {
                              const up = [...heroSlides];
                              up[idx].imageUrl = url;
                              setHeroSlides(up);
                            }}
                            aspectRatio="aspect-[16/7]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveHeroSlider}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Hero Slides
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. CATEGORY DISPLAY IMAGES MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'categories' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Category Display Cards (Shop by Category)
                  </h3>
                  <p className="text-xs text-stone-500">
                    Customize names, captions, badges, and upload photos from your device
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category Tab Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {Object.keys(defaultCategoryData).map((catKey) => {
                const item = categoryVisualsForm[catKey] || defaultCategoryData[catKey];
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setSelectedCategoryTab(catKey)}
                    className={`py-2 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategoryTab === catKey
                        ? 'bg-[#B91C1C] text-white shadow-2xs'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {item.title || catKey.toUpperCase()}
                  </button>
                );
              })}
            </div>

            {/* Selected Category Editor Card */}
            {(() => {
              const currentCat =
                categoryVisualsForm[selectedCategoryTab] ||
                defaultCategoryData[selectedCategoryTab];
              const defaultCat = defaultCategoryData[selectedCategoryTab];

              return (
                <div className="bg-stone-50/60 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-stone-700">
                        Category Title / Department Name
                      </label>
                      <input
                        type="text"
                        value={currentCat.title || ''}
                        onChange={(e) => {
                          setCategoryVisualsForm({
                            ...categoryVisualsForm,
                            [selectedCategoryTab]: {
                              ...currentCat,
                              title: e.target.value,
                            },
                          });
                        }}
                        className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-stone-700">
                        Badge Label (e.g. Women’s Pret, Menswear)
                      </label>
                      <input
                        type="text"
                        value={currentCat.badge || ''}
                        onChange={(e) => {
                          setCategoryVisualsForm({
                            ...categoryVisualsForm,
                            [selectedCategoryTab]: {
                              ...currentCat,
                              badge: e.target.value,
                            },
                          });
                        }}
                        className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-700">
                      Subtitle / Caption
                    </label>
                    <input
                      type="text"
                      value={currentCat.tagline || ''}
                      onChange={(e) => {
                        setCategoryVisualsForm({
                          ...categoryVisualsForm,
                          [selectedCategoryTab]: {
                            ...currentCat,
                            tagline: e.target.value,
                          },
                        });
                      }}
                      className="w-full px-3.5 py-2 bg-white border border-stone-300 rounded-xl text-sm"
                    />
                  </div>

                  {/* Device Media Uploader */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-stone-700">
                      Category Card Picture (Upload from Device or paste URL)
                    </label>
                    <CategoryImageUploader
                      label={`${currentCat.title} Display Image`}
                      subLabel="Select image file from computer or phone memory (aspect ratio 3:4 recommended)"
                      imageUrl={currentCat.image}
                      onChange={(url) => {
                        setCategoryVisualsForm({
                          ...categoryVisualsForm,
                          [selectedCategoryTab]: {
                            ...currentCat,
                            image: url,
                          },
                        });
                      }}
                      aspectRatio="aspect-[3/4]"
                    />
                  </div>

                  {/* Reset to Default */}
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryVisualsForm({
                        ...categoryVisualsForm,
                        [selectedCategoryTab]: {
                          ...defaultCat,
                        },
                      });
                    }}
                    className="text-xs text-stone-500 hover:text-stone-800 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reset this department to default photo and caption</span>
                  </button>
                </div>
              );
            })()}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCategoryVisuals}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Category Cards
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. NEW ARRIVALS MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'new-arrivals' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit New Arrivals Section Visuals
                  </h3>
                  <p className="text-xs text-stone-500">
                    Customize "Fresh Off The Rack" section headings & editorial campaign picture
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Section Headline
                </label>
                <input
                  type="text"
                  value={newArrivalsTitle}
                  onChange={(e) => setNewArrivalsTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Badge Tag
                </label>
                <input
                  type="text"
                  value={newArrivalsBadge}
                  onChange={(e) => setNewArrivalsBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Subtitle / Caption
              </label>
              <input
                type="text"
                value={newArrivalsSubtitle}
                onChange={(e) => setNewArrivalsSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              />
            </div>

            {/* Campaign Banner Device Upload */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Featured Editorial Campaign Banner Image
              </label>
              <CategoryImageUploader
                label="New Arrivals Campaign Banner"
                subLabel="Upload from device (recommended wide banner: 1400x500 or 21:8)"
                imageUrl={newArrivalsBannerImage}
                onChange={(url) => setNewArrivalsBannerImage(url)}
                aspectRatio="aspect-[21/8]"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNewArrivals}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save New Arrivals
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. EXPLORE OUR COLLECTION MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'collections' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-[#C9AA72]" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit Explore Our Collection Cards
                  </h3>
                  <p className="text-xs text-stone-500">
                    Manage four-by-four curated line cards: One-Piece, Two-Piece, Three-Piece, Western, etc.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Section Headline
                </label>
                <input
                  type="text"
                  value={collectionsTitle}
                  onChange={(e) => setCollectionsTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Badge Tag
                </label>
                <input
                  type="text"
                  value={collectionsBadge}
                  onChange={(e) => setCollectionsBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Subtitle / Caption
              </label>
              <input
                type="text"
                value={collectionsSubtitle}
                onChange={(e) => setCollectionsSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              />
            </div>

            {/* Quick Card Selector to Edit Photo */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700">
                Pick a Collection Card to Edit Image & Caption:
              </label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {collections.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => {
                      setSelectedCollectionId(col.id);
                      setEditingCollectionCard({
                        id: col.id,
                        title: col.title,
                        tagline: col.tagline,
                        description: col.description,
                        image: col.image,
                      });
                    }}
                    className={`py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      selectedCollectionId === col.id
                        ? 'bg-[#B91C1C] text-white shadow-2xs'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                    }`}
                  >
                    {col.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Editing Selected Card Details */}
            {editingCollectionCard && (
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-stone-700">
                      Card Title
                    </label>
                    <input
                      type="text"
                      value={editingCollectionCard.title}
                      onChange={(e) =>
                        setEditingCollectionCard({
                          ...editingCollectionCard,
                          title: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-stone-700">
                      Card Tagline / Caption
                    </label>
                    <input
                      type="text"
                      value={editingCollectionCard.tagline}
                      onChange={(e) =>
                        setEditingCollectionCard({
                          ...editingCollectionCard,
                          tagline: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-stone-700">
                    Card Photo (Upload from Device)
                  </label>
                  <CategoryImageUploader
                    label={`${editingCollectionCard.title} Image`}
                    subLabel="High-res portrait or garment photo"
                    imageUrl={editingCollectionCard.image}
                    onChange={(url) =>
                      setEditingCollectionCard({
                        ...editingCollectionCard,
                        image: url,
                      })
                    }
                    aspectRatio="aspect-[3/4]"
                  />
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCollections}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Collections Visuals
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. BESTSELLERS MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'bestsellers' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Star className="w-5 h-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit Bestsellers Section Visuals
                  </h3>
                  <p className="text-xs text-stone-500">
                    Headings, badge, and wide editorial model campaign banner image
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Section Headline
                </label>
                <input
                  type="text"
                  value={bestsellersTitle}
                  onChange={(e) => setBestsellersTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Badge Tag
                </label>
                <input
                  type="text"
                  value={bestsellersBadge}
                  onChange={(e) => setBestsellersBadge(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Subtitle / Caption
              </label>
              <input
                type="text"
                value={bestsellersSubtitle}
                onChange={(e) => setBestsellersSubtitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              />
            </div>

            {/* Campaign Banner Device Upload */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Featured Editorial Campaign Banner Image
              </label>
              <CategoryImageUploader
                label="Bestsellers Campaign Banner"
                subLabel="Upload from device (recommended wide banner: 1400x500 or 21:8)"
                imageUrl={bestsellersBannerImage}
                onChange={(url) => setBestsellersBannerImage(url)}
                aspectRatio="aspect-[21/8]"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveBestsellers}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Bestsellers
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. HERBAL ESSENCE OIL MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'herbal-essence' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center">
                  <Droplets className="w-5 h-5 text-[#B91C1C]" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit Herbal Essence Oil Section
                  </h3>
                  <p className="text-xs text-stone-500">
                    Headings, bottle photo upload from device, pricing & offer badges
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Section Headline
                </label>
                <input
                  type="text"
                  value={herbalHeading}
                  onChange={(e) => setHerbalHeading(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Subheading / Badge
                </label>
                <input
                  type="text"
                  value={herbalSubheading}
                  onChange={(e) => setHerbalSubheading(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Formula Description
              </label>
              <textarea
                rows={3}
                value={herbalDescription}
                onChange={(e) => setHerbalDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Sale Price (PKR)
                </label>
                <input
                  type="number"
                  value={herbalPrice}
                  onChange={(e) => setHerbalPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Original Price
                </label>
                <input
                  type="number"
                  value={herbalOriginalPrice}
                  onChange={(e) => setHerbalOriginalPrice(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700">
                  Offer Highlight
                </label>
                <input
                  type="text"
                  value={herbalOfferBadge}
                  onChange={(e) => setHerbalOfferBadge(e.target.value)}
                  placeholder="Save PKR 400"
                  className="w-full px-3.5 py-2 bg-stone-50 border border-stone-300 rounded-xl text-sm"
                />
              </div>
            </div>

            {/* Bottle Photo Device Upload */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Bottle / Lifestyle Photo (Upload from Device)
              </label>
              <CategoryImageUploader
                label="Herbal Essence Product Photo"
                subLabel="Upload high-res bottle shot from phone or computer"
                imageUrl={herbalImage}
                onChange={(url) => setHerbalImage(url)}
                aspectRatio="aspect-square"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveHerbalEssence}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Herbal Section
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. WHY ROSHI'S TRUST PILLARS MODAL */}
      {/* ========================================================================= */}
      {activeSection === 'why-roshis' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-stone-200 space-y-5 max-h-[92dvh] overflow-y-auto my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-stone-900">
                    Edit Why ROSHI’S Section
                  </h3>
                  <p className="text-xs text-stone-500">
                    The 6 pillars: Quality, Style, Comfort, Confidence, Family Fashion & Protected Checkout
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Section Headline
              </label>
              <input
                type="text"
                value={whyRoshisTitle}
                onChange={(e) => setWhyRoshisTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700">
                Section Badge
              </label>
              <input
                type="text"
                value={whyRoshisBadge}
                onChange={(e) => setWhyRoshisBadge(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              />
            </div>

            <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-stone-800 block">
                6 Built-in Customer Trust Pillars
              </span>
              <ul className="text-xs text-stone-600 space-y-1">
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span><strong>1. QUALITY:</strong> Premium combed cottons, raw silks & georgettes</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span><strong>2. STYLE:</strong> Contemporary Pakistani cuts for milestones</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span><strong>3. COMFORT:</strong> Pre-washed textiles & anti-friction seams</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span><strong>4. CONFIDENCE:</strong> Honest ready-to-wear sizing standard</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span><strong>5. FAMILY FASHION:</strong> Women, Men & Kids curated fashion</span>
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span><strong>6. SECURE SHOPPING:</strong> Swift nationwide delivery & COD</span>
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setActiveSection(null)}
                className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveWhyRoshis}
                className="py-2.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save Why ROSHI’S
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
