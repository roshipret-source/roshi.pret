import React, { useState, useEffect, useMemo } from 'react';
import { useStore, FilterState } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product, ProductCategory } from '../../types';
import { WOMEN_FABRIC_OPTIONS } from '../../data/mockData';
import { APPROVED_WOMEN_CATEGORIES } from '../../data/womenCategories';
import { DEFAULT_MEN_CATEGORY_ITEMS, MEN_EXACT_CATEGORIES, resolveMenCategoryActiveImage } from '../../data/menCategories';
import { DEFAULT_WESTERN_CATEGORY_ITEMS, WESTERN_EXACT_CATEGORIES, resolveWesternCategoryActiveImage } from '../../data/westernCategories';
import { DEFAULT_KIDS_CATEGORY_ITEMS, KIDS_EXACT_CATEGORIES } from '../../data/kidsCategories';
import { DEFAULT_HAIR_CARE_CATEGORY_ITEMS, HAIR_CARE_EXACT_CATEGORIES } from '../../data/hairCareCategories';
import { DEFAULT_ACCESSORY_CATEGORY_ITEMS, ACCESSORIES_EXACT_CATEGORIES, getAccessoryGenderTiles, AccessoryCategoryItem } from '../../data/accessoriesCategories';
import { MenComingSoonBanner } from './MenComingSoonBanner';
import { CategoryComingSoonView } from './CategoryComingSoonView';
import {
  resolveMainCategoryRepresentativeImage,
  resolveSubcategoryRepresentativeImage,
} from '../../data/categoryRepresentativeImages';
import {
  Filter,
  X,
  ChevronDown,
  Check,
  SlidersHorizontal,
  ArrowUpDown,
  ChevronLeft,
  Sparkles,
  ArrowRight,
  ArrowLeftRight,
  Film,
  Play,
  Video,
  Droplets,
  Feather,
  Zap,
  Layers,
  ShieldCheck,
  Image as ImageIcon,
} from 'lucide-react';

const getHairCareCategoryIcon = (idOrName: string) => {
  const norm = (idOrName || '').toLowerCase().replace(/[\s-]+/g, '');
  if (norm.includes('oil')) return Droplets;
  if (norm.includes('shampoo')) return Sparkles;
  if (norm.includes('conditioner')) return Feather;
  if (norm.includes('serum')) return Zap;
  if (norm.includes('mask')) return Layers;
  if (norm.includes('protein')) return ShieldCheck;
  return Sparkles;
};

// Women’s Categories in exact approved order: Kurta & Kurtis, Two-Piece, Three-Piece, Western, Cord Set, Inner Wear, Bottom
export const WOMEN_CATEGORIES = APPROVED_WOMEN_CATEGORIES.map((c) => ({
  id: c.id,
  name: c.name,
  tagline: c.tagline,
  image: c.image || c.defaultImage,
  symbol: c.symbol,
}));

export const WOMEN_BOTTOM_SUBCATEGORIES = [
  {
    id: 'trousers',
    name: 'Trousers',
    tagline: 'Raw Silk & Cigarette Pants',
    symbol: 'TR',
    image: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80',
    description: 'Tailored raw silk cigarette pants, embroidered organza hem trousers, and classic cotton shalwars designed to complement Eastern pret.',
  },
  {
    id: 'jeans',
    name: 'Jeans',
    tagline: 'Comfort Stretch & Wide-Leg Denim',
    symbol: 'JN',
    image: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    description: 'High-rise wide-leg cuts, premium comfort-stretch denim, and vintage wash straight jeans tailored for effortless styling with pret.',
  },
  {
    id: 'palazzos',
    name: 'Palazzos',
    tagline: 'Flared Georgette & Festive Silk',
    symbol: 'PL',
    image: 'https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?auto=format&fit=crop&w=800&q=80',
    description: 'Flowing raw silk festive palazzos, tiered floral chiffon flared bottoms, and accordion pleated georgette wide-leg pants.',
  },
  {
    id: 'leggings',
    name: 'Leggings',
    tagline: 'Churidar Tights & Shimmer Bottoms',
    symbol: 'LG',
    image: 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=800&q=80',
    description: 'Ultra-soft combed cotton churidar leggings, seamless high-waist ankle tights, and metallic shimmer festive bottoms.',
  },
] as const;

export const getProductGender = (p: Product): 'men' | 'women' | 'unisex' => {
  if (p.category === 'women') return 'women';
  if (p.category === 'men') return 'men';
  if (p.gender) return p.gender;
  if (p.tags) {
    const lowerTags = p.tags.map((t) => t.toLowerCase());
    if (lowerTags.includes('men') || lowerTags.includes("men's") || lowerTags.includes('mens')) return 'men';
    if (lowerTags.includes('women') || lowerTags.includes("women's") || lowerTags.includes('womens')) return 'women';
  }
  if (p.sku?.startsWith('RSH-M-') || p.sku?.includes('-M')) return 'men';
  if (p.sku?.startsWith('RSH-W-') || p.sku?.includes('-W')) return 'women';
  const text = (p.name + ' ' + (p.description || '') + ' ' + (p.shortDescription || '')).toLowerCase();
  if (text.includes("men's") || text.includes('for men') || text.includes('gentleman') || text.includes('gentlemen')) return 'men';
  if (text.includes("women's") || text.includes('for women') || text.includes('ladies') || text.includes('bridal') || text.includes('choker') || text.includes('jhumk')) return 'women';
  return 'unisex';
};

export const matchAccessorySubcategory = (pSubcategory: string | undefined, filterName: string): boolean => {
  if (!pSubcategory) return false;
  const pSub = pSubcategory.trim().toLowerCase();
  const f = filterName.trim().toLowerCase();
  if (pSub === f) return true;
  if ((f === 'jewelry' || f === 'jewellery') && (pSub === 'jewellery' || pSub === 'jewelry')) return true;
  if ((f === 'watches' || f === 'watch') && (pSub === 'watch' || pSub === 'watches' || pSub === 'timepieces')) return true;
  if ((f === 'bags' || f === 'handbags' || f === 'bag') && (pSub === 'bags' || pSub === 'handbag' || pSub === 'bag' || pSub === 'handbags' || pSub === 'potli' || pSub === 'clutch')) return true;
  if ((f === 'belts' || f === 'belt') && (pSub === 'belt' || pSub === 'belts')) return true;
  if ((f === 'wallets' || f === 'wallet') && (pSub === 'wallet' || pSub === 'wallets')) return true;
  if ((f === 'sunglasses' || f === 'eyewear') && (pSub === 'sunglasses' || pSub === 'eyewear' || pSub === 'glasses')) return true;
  if ((f === 'ties' || f === 'ties & cufflinks' || f === 'tie and cufflinks' || f === 'ties and cufflinks' || f === 'cufflinks') && (pSub === 'ties' || pSub === 'cufflinks' || pSub === 'necktie' || pSub === "men's accents" || pSub === 'men’s accents' || pSub === 'ties & cufflinks' || pSub === 'tie and cufflinks' || pSub === 'ties and cufflinks')) return true;
  if ((f === 'shawls & stoles' || f === 'shawls and stoles' || f === 'shawls' || f === 'stoles') && (pSub === 'shawls & stoles' || pSub === 'shawls and stoles' || pSub === 'shawls' || pSub === 'stoles' || pSub === 'stole' || pSub === 'shawl' || pSub === 'doshala')) return true;
  if ((f === 'fragrance' || f === 'fragrances' || f === 'perfume') && (pSub === 'fragrance' || pSub === 'fragrances' || pSub === 'perfume' || pSub === 'oud' || pSub === 'attar')) return true;
  if ((f === 'shoes' || f === 'footwear') && (pSub === 'shoes' || pSub === 'loafers' || pSub === 'footwear' || pSub === 'khussa' || pSub === 'jutti')) return true;
  return false;
};

export const matchHairCareSubcategory = (pSubcategory: string | undefined, filterName: string): boolean => {
  if (!pSubcategory) return false;
  const pSub = pSubcategory.trim().toLowerCase();
  const f = filterName.trim().toLowerCase();
  if (pSub === f) return true;
  const pSlug = pSub.replace(/[\s-]+/g, '');
  const fSlug = f.replace(/[\s-]+/g, '');
  if (pSlug === fSlug) return true;
  if ((f === 'hair oil' || f === 'oil') && (pSub === 'hair oil' || pSub === 'oil' || pSub.includes('hair oil'))) return true;
  if ((f === 'shampoo') && pSub.includes('shampoo')) return true;
  if ((f === 'conditioner') && pSub.includes('conditioner')) return true;
  if ((f === 'serum' || f === 'hair serum') && (pSub === 'serum' || pSub === 'hair serum' || pSub.includes('serum'))) return true;
  if ((f === 'hair mask' || f === 'mask') && (pSub === 'hair mask' || pSub === 'mask' || pSub.includes('mask'))) return true;
  if ((f === 'hair protein' || f === 'protein') && (pSub === 'hair protein' || pSub === 'protein' || pSub.includes('protein'))) return true;
  return false;
};

interface ShopViewProps {
  forcedCategory?: ProductCategory;
}

export const ShopView: React.FC<ShopViewProps> = ({ forcedCategory }) => {
  const {
    products,
    collections,
    categories,
    filters,
    setFilters,
    resetFilters,
    searchQuery,
    setSearchQuery,
    womenCategoryVisuals,
    menCategoryVisuals,
    mainCategoryImages,
    storeSettings,
    subcategoryImages,
    hairCareSubcategories,
    accessorySubcategories,
    mainCategoryComingSoon,
    isCategoryComingSoon,
    navigate,
    showToast,
    compareProductIds,
    setIsCompareModalOpen,
  } = useStore();

  const subcategoryResolverSources = {
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  };

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [womenCategoryFilter, setWomenCategoryFilter] = useState<string | null>(null);
  const [bottomSubcategoryFilter, setBottomSubcategoryFilter] = useState<'trousers' | 'jeans' | 'palazzos' | 'leggings' | null>(null);
  const [westernCategoryFilter, setWesternCategoryFilter] = useState<string | null>(null);
  const [menCategoryFilter, setMenCategoryFilter] = useState<string | null>(null);
  const [kidsCategoryFilter, setKidsCategoryFilter] = useState<string | null>(null);
  const [hairCareCategoryFilter, setHairCareCategoryFilter] = useState<string | null>(null);
  const [hairCareLightboxMedia, setHairCareLightboxMedia] = useState<{
    type: 'image' | 'video';
    url: string;
    title: string;
  } | null>(null);
  const [accessoryCategoryFilter, setAccessoryCategoryFilter] = useState<string | null>(null);
  const [accessoryGenderFilter, setAccessoryGenderFilter] = useState<'men' | 'women' | null>(null);
  const [urlVersion, setUrlVersion] = useState(0);

  // Track browser Back/Forward (mobile swipe back & desktop history) so subcategory state always matches URL
  useEffect(() => {
    const syncFromHistory = () => setUrlVersion((v) => v + 1);
    window.addEventListener('popstate', syncFromHistory);
    window.addEventListener('hashchange', syncFromHistory);
    return () => {
      window.removeEventListener('popstate', syncFromHistory);
      window.removeEventListener('hashchange', syncFromHistory);
    };
  }, []);

  const pushHashUrl = (targetHash: string) => {
    try {
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    } catch {
      // Ignore if iframe restricts history API
    }
  };

  // Active accessory categories from store or fallback
  const activeAccessoryItems: AccessoryCategoryItem[] = useMemo(() => {
    return accessorySubcategories && accessorySubcategories.length >= 10
      ? (accessorySubcategories as AccessoryCategoryItem[])
      : DEFAULT_ACCESSORY_CATEGORY_ITEMS;
  }, [accessorySubcategories]);

  // Sync forcedCategory if viewing /women, /men, /kids, /herbal-oil, or /accessories
  const activeCategory = forcedCategory || (filters.category !== 'all' ? filters.category : undefined);

  // Active subcategory and Coming Soon resolution
  const currentSubcategory =
    westernCategoryFilter ||
    menCategoryFilter ||
    kidsCategoryFilter ||
    accessoryCategoryFilter ||
    hairCareCategoryFilter ||
    womenCategoryFilter ||
    filters.subcategory ||
    null;

  const isCurrentCategoryComingSoon = Boolean(
    activeCategory && isCategoryComingSoon(activeCategory, currentSubcategory)
  );
  const isCurrentMainComingSoon = Boolean(
    activeCategory && mainCategoryComingSoon[activeCategory]
  );

  // Sync accessoryCategoryFilter with filters.subcategory or URL when viewing accessories collection
  useEffect(() => {
    if (activeCategory === 'accessories') {
      const hash = decodeURIComponent(window.location.hash || '').toLowerCase();
      const path = decodeURIComponent(window.location.pathname || '').toLowerCase();
      const raw = hash + ' ' + path;

      // Sync gender if present in URL (strict matching to prevent 'women' matching 'men')
      const isWomen = /(?:^|[/#_ -])women(?:\b|[/#_ -]|$)/i.test(raw);
      const isMen = !isWomen && /(?:^|[/#_ -])men(?:\b|[/#_ -]|$)/i.test(raw);

      if (isWomen) {
        setAccessoryGenderFilter('women');
      } else if (isMen) {
        setAccessoryGenderFilter('men');
      } else {
        setAccessoryGenderFilter(null);
      }

      const accMatch = raw.match(/accessories\/([^/?#\s]+)/i);
      const urlSubSlug = accMatch && accMatch[1] && accMatch[1] !== 'all' ? accMatch[1].trim() : null;
      const effectiveSub = urlSubSlug || filters.subcategory?.toLowerCase().trim() || null;

      if (effectiveSub) {
        const found = activeAccessoryItems.find(
          (c: AccessoryCategoryItem) =>
            c.name.toLowerCase() === effectiveSub ||
            c.id.toLowerCase() === effectiveSub ||
            c.name.toLowerCase().replace(/\s+/g, '-') === effectiveSub ||
            matchAccessorySubcategory(c.name, effectiveSub) ||
            ((effectiveSub === 'jewellery' || effectiveSub === 'jewelry') &&
              (c.id.includes('jewel') || c.name.toLowerCase().includes('jewel'))) ||
            ((effectiveSub === 'fragrance' || effectiveSub === 'fragrances') &&
              (c.id.includes('fragran') || c.name.toLowerCase().includes('fragran')))
        );
        if (found) {
          setAccessoryCategoryFilter(found.name);
          return;
        }
      }
      setAccessoryCategoryFilter(null);
    }
  }, [activeCategory, filters.subcategory, activeAccessoryItems, urlVersion]);

  // Sync westernCategoryFilter with filters.subcategory or URL when viewing western wear collection
  useEffect(() => {
    if (activeCategory === 'western-wear') {
      const hash = decodeURIComponent(window.location.hash || '').toLowerCase();
      const path = decodeURIComponent(window.location.pathname || '').toLowerCase();
      const raw = hash + ' ' + path;
      const westMatch = raw.match(/(?:western-wear|western)\/([^/?#\s]+)/i);
      const urlSub = westMatch && westMatch[1] ? westMatch[1].trim() : null;
      const effectiveSub = urlSub || filters.subcategory?.toLowerCase().trim() || null;

      if (effectiveSub) {
        const found = DEFAULT_WESTERN_CATEGORY_ITEMS.find(
          (c) =>
            c.name.toLowerCase() === effectiveSub ||
            c.id.toLowerCase() === effectiveSub ||
            c.name.toLowerCase().replace(/\s+/g, '-') === effectiveSub ||
            (c.id === 'ww-blazers-jackets' && effectiveSub.includes('blazer')) ||
            (c.id === 'ww-dresses-jumpsuits' && (effectiveSub.includes('dress') || effectiveSub.includes('jumpsuit'))) ||
            (c.id === 'ww-tops-shirts' && (effectiveSub.includes('top') || effectiveSub.includes('shirt'))) ||
            (c.id === 'ww-co-ord-sets' && effectiveSub.includes('co-ord')) ||
            (c.id === 'ww-pants-trousers' && (effectiveSub.includes('pant') || effectiveSub.includes('trouser'))) ||
            (c.id === 'ww-skirts' && effectiveSub.includes('skirt'))
        );
        setWesternCategoryFilter(found ? found.name : (filters.subcategory || null));
      } else {
        setWesternCategoryFilter(null);
      }
    }
  }, [activeCategory, filters.subcategory, urlVersion]);

  // Sync menCategoryFilter with filters.subcategory or URL when viewing men's collection
  useEffect(() => {
    if (activeCategory === 'men') {
      const hash = decodeURIComponent(window.location.hash || '').toLowerCase();
      const path = decodeURIComponent(window.location.pathname || '').toLowerCase();
      const raw = hash + ' ' + path;
      const menMatch = raw.match(/(?:^|\/|#\/)men\/([^/?#\s]+)/i);
      const urlSub = menMatch && menMatch[1] ? menMatch[1].trim() : null;
      const effectiveSub = urlSub || filters.subcategory?.toLowerCase().trim() || null;

      if (effectiveSub) {
        const matched = MEN_EXACT_CATEGORIES.find(
          (c) =>
            c.toLowerCase() === effectiveSub ||
            c.toLowerCase().replace(/\s+/g, '-') === effectiveSub
        );
        setMenCategoryFilter(matched || null);
      } else {
        setMenCategoryFilter(null);
      }
    }
  }, [activeCategory, filters.subcategory, urlVersion]);

  // Sync kidsCategoryFilter with filters.subcategory or URL when viewing kids collection
  useEffect(() => {
    if (activeCategory === 'kids') {
      const hash = decodeURIComponent(window.location.hash || '').toLowerCase();
      const path = decodeURIComponent(window.location.pathname || '').toLowerCase();
      const raw = hash + ' ' + path;
      const kidsMatch = raw.match(/(?:^|\/|#\/)kids\/([^/?#\s]+)/i);
      const urlSub = kidsMatch && kidsMatch[1] ? kidsMatch[1].trim() : null;
      const effectiveSub = urlSub || filters.subcategory?.toLowerCase().trim() || null;

      if (effectiveSub) {
        const matched = KIDS_EXACT_CATEGORIES.find(
          (c) =>
            c.toLowerCase() === effectiveSub ||
            c.toLowerCase().replace(/\s+/g, '-') === effectiveSub
        );
        setKidsCategoryFilter(matched || null);
      } else {
        setKidsCategoryFilter(null);
      }
    }
  }, [activeCategory, filters.subcategory, urlVersion]);

  // Sync hairCareCategoryFilter with filters.subcategory or URL when viewing hair care collection
  useEffect(() => {
    if (activeCategory === 'herbal-oil') {
      const hash = decodeURIComponent(window.location.hash || '').toLowerCase();
      const path = decodeURIComponent(window.location.pathname || '').toLowerCase();
      const raw = hash + ' ' + path;
      const hcMatch = raw.match(/(?:hair-care|herbal-oil|haircare)\/([^/?#\s]+)/i);
      const urlSub = hcMatch && hcMatch[1] ? hcMatch[1].trim() : null;
      const effectiveSub = urlSub || filters.subcategory?.toLowerCase().trim() || null;

      if (!effectiveSub) {
        setHairCareCategoryFilter(null);
      } else if (effectiveSub.includes('hair-oil') || effectiveSub === 'oil' || effectiveSub === 'hair oil') {
        setHairCareCategoryFilter('Hair Oil');
      } else if (effectiveSub.includes('shampoo')) {
        setHairCareCategoryFilter('Shampoo');
      } else if (effectiveSub.includes('conditioner')) {
        setHairCareCategoryFilter('Conditioner');
      } else if (effectiveSub.includes('serum')) {
        setHairCareCategoryFilter('Serum');
      } else if (effectiveSub.includes('mask')) {
        setHairCareCategoryFilter('Hair Mask');
      } else if (effectiveSub.includes('protein')) {
        setHairCareCategoryFilter('Hair Protein');
      } else {
        const matched = HAIR_CARE_EXACT_CATEGORIES.find(
          (c) => c.toLowerCase() === effectiveSub || c.toLowerCase().replace(/\s+/g, '-') === effectiveSub
        );
        setHairCareCategoryFilter(matched || null);
      }
    }
  }, [activeCategory, filters.subcategory, urlVersion]);

  // Sync womenCategoryFilter and bottomSubcategoryFilter with filters.subcategory or URL path/hash
  useEffect(() => {
    if (activeCategory === 'women') {
      const hash = decodeURIComponent(window.location.hash || '').toLowerCase();
      const path = decodeURIComponent(window.location.pathname || '').toLowerCase();
      const raw = hash + ' ' + path;
      const womenMatch = raw.match(/(?:^|\/|#\/)women\/([^?#\s]+)/i);
      const urlSubPath = womenMatch && womenMatch[1] ? womenMatch[1].trim() : null;
      const urlSegments = urlSubPath ? urlSubPath.split('/').filter(Boolean) : [];
      const firstSeg = urlSegments[0] || null;
      const secondSeg = urlSegments[1] || null;
      const effectiveSub = firstSeg || filters.subcategory?.toLowerCase().trim() || null;

      if (!effectiveSub) {
        setWomenCategoryFilter(null);
        setBottomSubcategoryFilter(null);
      } else if (
        effectiveSub === 'inner-wear' ||
        effectiveSub === 'innerwear' ||
        effectiveSub === 'inner wear'
      ) {
        setWomenCategoryFilter('inner-wear');
        setBottomSubcategoryFilter(null);
      } else if (effectiveSub === 'bottom' || effectiveSub === 'bottoms') {
        setWomenCategoryFilter('bottom');
        if (secondSeg?.includes('trouser')) {
          setBottomSubcategoryFilter('trousers');
        } else if (secondSeg?.includes('jean')) {
          setBottomSubcategoryFilter('jeans');
        } else if (secondSeg?.includes('palazzo')) {
          setBottomSubcategoryFilter('palazzos');
        } else if (secondSeg?.includes('legging')) {
          setBottomSubcategoryFilter('leggings');
        } else {
          setBottomSubcategoryFilter(null);
        }
      } else {
        const match = WOMEN_CATEGORIES.find(
          (c) =>
            c.id === effectiveSub ||
            c.name.toLowerCase() === effectiveSub ||
            c.name.toLowerCase().replace(/\s+/g, '-') === effectiveSub ||
            (c.id === 'kurtas-and-kurtis' && (effectiveSub === 'eastern-pret' || effectiveSub.includes('kurti') || effectiveSub.includes('kurta'))) ||
            (c.id === 'cord-set' && (effectiveSub === 'co-ord-sets' || effectiveSub.includes('co-ord') || effectiveSub.includes('cord'))) ||
            (c.id === 'inner-wear' && (effectiveSub === 'innerwear' || effectiveSub.includes('inner')))
        );
        if (match) {
          setWomenCategoryFilter(match.id);
          if (match.id !== 'bottom') {
            setBottomSubcategoryFilter(null);
          }
        } else {
          setWomenCategoryFilter(null);
          setBottomSubcategoryFilter(null);
        }
      }
    }
  }, [activeCategory, filters.subcategory, urlVersion]);

  const handleSelectWomenCategory = (catId: string) => {
    const nextVal = womenCategoryFilter === catId ? null : catId;
    setWomenCategoryFilter(nextVal);
    if (nextVal !== 'bottom') {
      setBottomSubcategoryFilter(null);
    }
    const catObj = WOMEN_CATEGORIES.find((c) => c.id === nextVal);
    setFilters((prev) => ({ ...prev, subcategory: catObj ? catObj.name : null, fabric: null }));
    if (nextVal) {
      pushHashUrl(`#/women/${nextVal}`);
    } else {
      pushHashUrl('#/women');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectBottomSubcategory = (subId: 'trousers' | 'jeans' | 'palazzos' | 'leggings' | null) => {
    const nextVal = bottomSubcategoryFilter === subId ? null : subId;
    setBottomSubcategoryFilter(nextVal);
    if (nextVal) {
      pushHashUrl(`#/women/bottom/${nextVal}`);
    } else {
      pushHashUrl('#/women/bottom');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearWomenCategory = () => {
    setWomenCategoryFilter(null);
    setBottomSubcategoryFilter(null);
    setFilters((prev) => ({ ...prev, subcategory: null, fabric: null }));
    pushHashUrl('#/women');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectWesternCategory = (categoryName: string) => {
    setWesternCategoryFilter(categoryName);
    setFilters((prev) => ({ ...prev, subcategory: categoryName }));
    const slug = encodeURIComponent(categoryName.toLowerCase());
    pushHashUrl(`#/western-wear/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearWesternCategory = () => {
    setWesternCategoryFilter(null);
    setFilters((prev) => ({ ...prev, subcategory: null }));
    pushHashUrl('#/western-wear');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectMenCategory = (categoryName: string | null) => {
    if (!categoryName) {
      handleClearMenCategory();
      return;
    }
    setMenCategoryFilter(categoryName);
    setFilters((prev) => ({ ...prev, subcategory: categoryName }));
    const slug = encodeURIComponent(categoryName.toLowerCase().replace(/\s+/g, '-'));
    pushHashUrl(`#/men/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearMenCategory = () => {
    setMenCategoryFilter(null);
    setFilters((prev) => ({ ...prev, subcategory: null }));
    pushHashUrl('#/men');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectKidsCategory = (categoryName: string) => {
    setKidsCategoryFilter(categoryName);
    setFilters((prev) => ({ ...prev, subcategory: categoryName }));
    const slug = encodeURIComponent(categoryName.toLowerCase().replace(/\s+/g, '-'));
    pushHashUrl(`#/kids/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearKidsCategory = () => {
    setKidsCategoryFilter(null);
    setFilters((prev) => ({ ...prev, subcategory: null }));
    pushHashUrl('#/kids');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectHairCareCategory = (categoryName: string) => {
    setHairCareCategoryFilter(categoryName);
    setFilters((prev) => ({ ...prev, subcategory: categoryName }));
    const slug = encodeURIComponent(categoryName.toLowerCase().replace(/\s+/g, '-'));
    pushHashUrl(`#/hair-care/${slug}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHairCareCategory = () => {
    setHairCareCategoryFilter(null);
    setFilters((prev) => ({ ...prev, subcategory: null }));
    pushHashUrl('#/hair-care');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAccessoryCategory = (categoryName: string, gender: 'men' | 'women' | null = null) => {
    setAccessoryCategoryFilter(categoryName);
    setFilters((prev) => ({ ...prev, subcategory: categoryName }));
    setAccessoryGenderFilter(gender);
    const slug = encodeURIComponent(categoryName.toLowerCase().replace(/\s+/g, '-'));
    if (gender) {
      pushHashUrl(`#/accessories/${slug}/${gender}`);
    } else {
      pushHashUrl(`#/accessories/${slug}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearAccessoryCategory = () => {
    setAccessoryCategoryFilter(null);
    setAccessoryGenderFilter(null);
    setFilters((prev) => ({ ...prev, subcategory: null }));
    pushHashUrl('#/accessories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAccessoryGender = (gender: 'men' | 'women' | null) => {
    setAccessoryGenderFilter(gender);
    const catSlug = accessoryCategoryFilter ? encodeURIComponent(accessoryCategoryFilter.toLowerCase().replace(/\s+/g, '-')) : '';
    if (catSlug) {
      if (gender) {
        pushHashUrl(`#/accessories/${catSlug}/${gender}`);
      } else {
        pushHashUrl(`#/accessories/${catSlug}`);
      }
    } else {
      if (gender) {
        pushHashUrl(`#/accessories/all/${gender}`);
      } else {
        pushHashUrl('#/accessories');
      }
    }
  };

  // Filter products
  const filteredProducts = products.filter((p) => {
    if (p.isArchived) return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchDesc = p.description.toLowerCase().includes(q);
      const matchCategory = p.category.toLowerCase().includes(q);
      const matchSub = p.subcategory.toLowerCase().includes(q);
      const matchCollection = p.collection.toLowerCase().includes(q);
      const matchTags = p.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchDesc && !matchCategory && !matchSub && !matchCollection && !matchTags) {
        return false;
      }
    }

    // Category
    if (activeCategory && p.category !== activeCategory) {
      return false;
    }

    // Women’s Subcategory Filter (Kurta & Kurtis | Two-Piece | Three-Piece | Western | Cord Set | Inner Wear | Bottom)
    if (activeCategory === 'women' && womenCategoryFilter) {
      if (womenCategoryFilter === 'inner-wear' || womenCategoryFilter === 'innerwear') {
        const isInnerwear =
          p.subcategory?.trim().toLowerCase() === 'inner wear' ||
          p.subcategory?.trim().toLowerCase() === 'innerwear' ||
          p.tags?.some((t) => t.toLowerCase() === 'innerwear' || t.toLowerCase() === 'inner wear') ||
          p.name.toLowerCase().includes('innerwear') ||
          p.name.toLowerCase().includes('inner wear') ||
          p.name.toLowerCase().includes('camisole') ||
          p.name.toLowerCase().includes('underslip');
        if (!isInnerwear) return false;
      } else if (womenCategoryFilter === 'kurtas-and-kurtis' || womenCategoryFilter === 'eastern-pret') {
        if (p.subcategory?.trim().toLowerCase() === 'innerwear' || p.subcategory?.trim().toLowerCase() === 'inner wear') return false;
        const sub = (p.subcategory || '').toLowerCase();
        if (
          sub.includes('2-piece') ||
          sub.includes('two-piece') ||
          sub.includes('3-piece') ||
          sub.includes('three-piece') ||
          sub.includes('co-ord') ||
          sub.includes('cord set') ||
          sub.includes('bottom') ||
          sub.includes('trouser') ||
          sub.includes('pant') ||
          sub.includes('jean') ||
          sub.includes('palazzo') ||
          sub.includes('legging')
        ) {
          return false;
        }
        const isKurta =
          p.subcategory === 'Kurta & Kurtis' ||
          p.subcategory === 'Kurtas and Kurtis' ||
          p.subcategory === 'Kurtas & Shirts' ||
          p.subcategory === 'Kaftans & Tunics' ||
          p.subcategory === 'Eastern Pret' ||
          p.name.toLowerCase().includes('kurti') ||
          p.name.toLowerCase().includes('kurta') ||
          p.name.toLowerCase().includes('tunic') ||
          p.tags?.some((t) => ['Pret', 'Kurta', 'Kurti', 'Eastern', 'Tunic', 'Daily Wear'].map((k) => k.toLowerCase()).includes(t.toLowerCase()));
        if (!isKurta) return false;
      } else if (womenCategoryFilter === 'two-piece') {
        if (p.subcategory?.trim().toLowerCase() === 'innerwear' || p.subcategory?.trim().toLowerCase() === 'inner wear') return false;
        const isTwoPiece =
          p.subcategory === 'Two-Piece' ||
          p.subcategory === 'Two-piece' ||
          p.subcategory === 'Two-Piece Suits' ||
          p.subcategory === '2-Piece Suits' ||
          p.subcategory === '2-Piece' ||
          p.name.toLowerCase().includes('2-piece') ||
          p.name.toLowerCase().includes('two-piece') ||
          p.tags?.some((t) => t.toLowerCase().includes('2-piece') || t.toLowerCase().includes('two-piece'));
        if (!isTwoPiece) return false;
      } else if (womenCategoryFilter === 'three-piece') {
        if (p.subcategory?.trim().toLowerCase() === 'innerwear' || p.subcategory?.trim().toLowerCase() === 'inner wear') return false;
        const isThreePiece =
          p.subcategory === 'Three-Piece' ||
          p.subcategory === 'Three-piece' ||
          p.subcategory === 'Three-Piece Suits' ||
          p.subcategory === '3-Piece Suits' ||
          p.subcategory === '3-Piece' ||
          p.name.toLowerCase().includes('3-piece') ||
          p.name.toLowerCase().includes('three-piece') ||
          p.tags?.some((t) => t.toLowerCase().includes('3-piece') || t.toLowerCase().includes('three-piece'));
        if (!isThreePiece) return false;
      } else if (womenCategoryFilter === 'western') {
        if (p.subcategory?.trim().toLowerCase() === 'innerwear' || p.subcategory?.trim().toLowerCase() === 'inner wear') return false;
        const isWestern =
          p.category === 'western-wear' ||
          p.subcategory === 'Western' ||
          p.subcategory === 'Dresses' ||
          p.subcategory === 'Tops' ||
          p.subcategory === 'Blazers & Jackets' ||
          p.subcategory === 'Dresses & Jumpsuits' ||
          p.subcategory === 'Tops & Shirts' ||
          p.name.toLowerCase().includes('western') ||
          p.name.toLowerCase().includes('dress') ||
          p.name.toLowerCase().includes('blazer') ||
          p.name.toLowerCase().includes('jumpsuit') ||
          p.tags?.some((t) => ['western', 'dress', 'top', 'blazer', 'jumpsuit'].some((k) => t.toLowerCase().includes(k)));
        if (!isWestern) return false;
      } else if (womenCategoryFilter === 'cord-set') {
        if (p.subcategory?.trim().toLowerCase() === 'innerwear' || p.subcategory?.trim().toLowerCase() === 'inner wear') return false;
        const isCordSet =
          p.subcategory === 'Cord set' ||
          p.subcategory === 'Cord Set' ||
          p.subcategory === 'Co-ord Sets' ||
          p.subcategory === 'Co-ord' ||
          p.subcategory === 'Coord' ||
          p.name.toLowerCase().includes('cord') ||
          p.name.toLowerCase().includes('co-ord') ||
          p.name.toLowerCase().includes('coord') ||
          p.tags?.some((t) => t.toLowerCase().includes('cord') || t.toLowerCase().includes('co-ord'));
        if (!isCordSet) return false;
      } else if (womenCategoryFilter === 'new-arrivals') {
        const isNew = p.newArrival === true || p.badge === 'NEW';
        if (!isNew) return false;
      } else if (womenCategoryFilter === 'sale') {
        const isSale = p.salePrice !== undefined || p.badge === 'SALE';
        if (!isSale) return false;
      } else if (womenCategoryFilter === 'bottom') {
        // Must be women's product, strictly not men's
        const isWomenProd =
          (p.category === 'women' || p.gender === 'women' || getProductGender(p) === 'women') &&
          p.category !== 'men' &&
          p.gender !== 'men';
        if (!isWomenProd) return false;

        // Exclude Innerwear, Tops, Kurtas, Dresses
        if (
          p.subcategory === 'Innerwear' ||
          p.subcategory === 'Kurtas & Shirts' ||
          p.subcategory === 'Tops' ||
          p.subcategory === 'Dresses'
        ) {
          return false;
        }
        const lowerName = p.name.toLowerCase();
        if (lowerName.includes('kurti') || lowerName.includes('kurta') || lowerName.includes('tunic')) {
          return false;
        }

        const sub = (p.subcategory || '').toLowerCase();
        const isBottomCategory =
          sub === 'bottom' ||
          sub === 'bottoms' ||
          sub === 'trousers' ||
          sub === 'trouser' ||
          sub === 'jeans' ||
          sub === 'palazzos' ||
          sub === 'palazzo' ||
          sub === 'leggings' ||
          sub === 'legging';
        const isBottomTagOrName =
          p.tags?.some((t) =>
            [
              'bottom',
              'bottoms',
              'trouser',
              'trousers',
              'pants',
              'shalwar',
              'tulip',
              'culottes',
              'jeans',
              'denim',
              'palazzo',
              'palazzos',
              'legging',
              'leggings',
              'churidar',
              'tights',
            ].includes(t.toLowerCase())
          ) ||
          lowerName.includes('bottom') ||
          lowerName.includes('trouser') ||
          lowerName.includes('pant') ||
          lowerName.includes('shalwar') ||
          lowerName.includes('culotte') ||
          lowerName.includes('jean') ||
          lowerName.includes('palazzo') ||
          lowerName.includes('legging') ||
          lowerName.includes('tights');

        if (!isBottomCategory && !isBottomTagOrName) return false;

        // Subcategory-specific filtering: Trousers, Jeans, Palazzos, Leggings
        if (bottomSubcategoryFilter === 'trousers') {
          const isJeans = sub === 'jeans' || p.tags?.some((t) => t.toLowerCase() === 'jeans') || lowerName.includes('jean');
          const isPalazzo = sub === 'palazzos' || sub === 'palazzo' || p.tags?.some((t) => t.toLowerCase() === 'palazzo' || t.toLowerCase() === 'palazzos') || lowerName.includes('palazzo');
          const isLeggings = sub === 'leggings' || sub === 'legging' || p.tags?.some((t) => t.toLowerCase() === 'legging' || t.toLowerCase() === 'leggings' || t.toLowerCase() === 'churidar' || t.toLowerCase() === 'tights') || lowerName.includes('legging') || lowerName.includes('tights');
          if (isJeans || isPalazzo || isLeggings) return false;
        } else if (bottomSubcategoryFilter === 'jeans') {
          const isJeans = sub === 'jeans' || p.tags?.some((t) => t.toLowerCase() === 'jeans') || lowerName.includes('jean');
          if (!isJeans) return false;
        } else if (bottomSubcategoryFilter === 'palazzos') {
          const isPalazzo = sub === 'palazzos' || sub === 'palazzo' || p.tags?.some((t) => t.toLowerCase() === 'palazzo' || t.toLowerCase() === 'palazzos') || lowerName.includes('palazzo');
          if (!isPalazzo) return false;
        } else if (bottomSubcategoryFilter === 'leggings') {
          const isLeggings = sub === 'leggings' || sub === 'legging' || p.tags?.some((t) => t.toLowerCase() === 'legging' || t.toLowerCase() === 'leggings' || t.toLowerCase() === 'churidar' || t.toLowerCase() === 'tights') || lowerName.includes('legging') || lowerName.includes('tights');
          if (!isLeggings) return false;
        } else {
          // Bottom landing page shows only the 4 graphical category cards - no products until selected
          return false;
        }
      }
    }

    // Western Wear Category Filter (Strictly matches only products assigned to the selected category: 6 categories)
    if (activeCategory === 'western-wear') {
      if (!westernCategoryFilter) {
        // Main Western Wear landing page strictly shows NO products until a category is selected (matching Men's collection)
        return false;
      }
      const targetName = westernCategoryFilter.trim().toLowerCase();
      const pSub = (p.subcategory || '').trim().toLowerCase();
      const matchBlazer = targetName.includes('blazer') && (pSub.includes('blazer') || pSub.includes('jacket'));
      const matchDress = targetName.includes('dress') && (pSub.includes('dress') || pSub.includes('jumpsuit'));
      const matchTop = targetName.includes('top') && (pSub.includes('top') || pSub.includes('shirt'));
      const matchCoord = (targetName.includes('co-ord') || targetName.includes('cord')) && (pSub.includes('co-ord') || pSub.includes('cord'));
      const matchPant = (targetName.includes('pant') || targetName.includes('trouser')) && (pSub.includes('pant') || pSub.includes('trouser'));
      const matchSkirt = targetName.includes('skirt') && pSub.includes('skirt');
      if (pSub !== targetName && !matchBlazer && !matchDress && !matchTop && !matchCoord && !matchPant && !matchSkirt) {
        return false;
      }
    }

    // Men’s Category Filter (Strictly matches products assigned to the selected category)
    if (activeCategory === 'men' && menCategoryFilter) {
      const targetName = menCategoryFilter.trim().toLowerCase();
      const pSub = (p.subcategory || '').trim().toLowerCase();
      const matchDenim = (targetName.includes('denim') || targetName.includes('jean')) && (pSub.includes('denim') || pSub.includes('jean'));
      const matchShalwar = (targetName.includes('shalwar') || targetName.includes('kameez')) && (pSub.includes('shalwar') || pSub.includes('kameez'));
      if (pSub !== targetName && !matchDenim && !matchShalwar) {
        return false;
      }
    }

    // Kids Category Filter (Strictly matches only products assigned to the selected category: Girls, Boys, Unisex)
    if (activeCategory === 'kids') {
      if (!kidsCategoryFilter) {
        // Main Kids page strictly shows NO products
        return false;
      }
      const targetName = kidsCategoryFilter.trim().toLowerCase();
      const pSub = (p.subcategory || '').trim().toLowerCase();
      if (pSub !== targetName) {
        return false;
      }
    }

    // Hair Care Category Filter (Strictly matches only products assigned to the selected category: 6 categories)
    if (activeCategory === 'herbal-oil') {
      if (!hairCareCategoryFilter) {
        // Main Hair Care page strictly shows NO products
        return false;
      }
      if (!matchHairCareSubcategory(p.subcategory, hairCareCategoryFilter)) {
        return false;
      }
    }

    // Accessories Category Filter & Gender Sub-Category Filter (Jewelry, Watches, Bags, Belts, Wallets, Sunglasses, Ties & Cufflinks, Shawls & Stoles, Fragrance, Shoes)
    if (activeCategory === 'accessories') {
      if (!accessoryCategoryFilter) {
        return false;
      }
      if (!matchAccessorySubcategory(p.subcategory, accessoryCategoryFilter)) {
        return false;
      }
      if (accessoryGenderFilter) {
        const resolvedGender = getProductGender(p);
        if (resolvedGender !== accessoryGenderFilter && resolvedGender !== 'unisex') {
          return false;
        }
      }
    }

    // Subcategory (for non-men/non-kids/non-hair-care/non-accessories/non-women/non-western categories or when specific category filter is not active)
    if (activeCategory !== 'men' && activeCategory !== 'kids' && activeCategory !== 'herbal-oil' && activeCategory !== 'accessories' && activeCategory !== 'women' && activeCategory !== 'western-wear' && filters.subcategory && p.subcategory !== filters.subcategory) {
      return false;
    }

    // Collection (not applied to Kids, Hair Care, Accessories, or Western Wear to prevent side filters)
    if (activeCategory !== 'kids' && activeCategory !== 'herbal-oil' && activeCategory !== 'accessories' && activeCategory !== 'western-wear' && filters.collection && p.collection !== filters.collection) {
      return false;
    }

    // Fabric filter (specifically for Women’s Ready to Wear, disabled for Kids, Hair Care, Accessories, Western Wear & Bottoms)
    if (activeCategory !== 'kids' && activeCategory !== 'herbal-oil' && activeCategory !== 'accessories' && activeCategory !== 'western-wear' && womenCategoryFilter !== 'bottom' && filters.fabric) {
      const targetFabric = filters.fabric.toLowerCase();
      const matchFabric =
        p.fabric?.toLowerCase().includes(targetFabric) ||
        p.tags?.some((t) => t.toLowerCase() === targetFabric || t.toLowerCase().includes(targetFabric)) ||
        p.name.toLowerCase().includes(targetFabric) ||
        p.description.toLowerCase().includes(targetFabric);
      if (!matchFabric) return false;
    }

    // Sizes (not applied to Accessories, Western Wear, or Bottoms)
    if (activeCategory !== 'accessories' && activeCategory !== 'western-wear' && womenCategoryFilter !== 'bottom' && filters.sizes.length > 0) {
      const hasSize = p.sizes.some((s) =>
        filters.sizes.some((selectedSize) =>
          s === selectedSize || s.startsWith(selectedSize) || s.includes(selectedSize)
        )
      );
      if (!hasSize) return false;
    }

    // Colors (not applied to Accessories, Western Wear, or Bottoms)
    if (activeCategory !== 'accessories' && activeCategory !== 'western-wear' && womenCategoryFilter !== 'bottom' && filters.colors.length > 0) {
      const hasColor = p.colors.some((c) => filters.colors.includes(c.name));
      if (!hasColor) return false;
    }

    // Price
    const effectivePrice = p.salePrice ?? p.price;
    if (effectivePrice < filters.minPrice || effectivePrice > filters.maxPrice) {
      return false;
    }

    // Availability
    if (filters.availability === 'in_stock' && p.stock <= 0) {
      return false;
    }

    return true;
  });

  // Sorting
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    const priceA = a.salePrice ?? a.price;
    const priceB = b.salePrice ?? b.price;

    if (filters.sortBy === 'price-low') {
      return priceA - priceB;
    }
    if (filters.sortBy === 'price-high') {
      return priceB - priceA;
    }
    if (filters.sortBy === 'newest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (filters.sortBy === 'bestseller') {
      return (b.bestseller ? 1 : 0) - (a.bestseller ? 1 : 0);
    }
    // 'featured'
    return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
  });

  // Extract distinct subcategories, sizes, and colors for filter controls
  const subcategories = Array.from(
    new Set(
      products
        .filter((p) => !activeCategory || p.category === activeCategory)
        .map((p) => p.subcategory)
    )
  );

  const availableSizes = Array.from(
    new Set(
      products
        .filter((p) => !activeCategory || p.category === activeCategory)
        .flatMap((p) => p.sizes)
    )
  ).slice(0, 10);

  const availableColors = Array.from(
    new Map(
      products
        .filter((p) => !activeCategory || p.category === activeCategory)
        .flatMap((p) => p.colors)
        .map((c) => [c.name, c])
    ).values()
  ).slice(0, 10);

  const toggleSizeFilter = (size: string) => {
    setFilters((prev) => {
      const exists = prev.sizes.includes(size);
      return {
        ...prev,
        sizes: exists ? prev.sizes.filter((s) => s !== size) : [...prev.sizes, size],
      };
    });
  };

  const toggleColorFilter = (colorName: string) => {
    setFilters((prev) => {
      const exists = prev.colors.includes(colorName);
      return {
        ...prev,
        colors: exists ? prev.colors.filter((c) => c !== colorName) : [...prev.colors, colorName],
      };
    });
  };

  // Editorial banner header text
  const categoryHeadlines = {
    women: {
      title: "Women’s Ready to Wear",
      subtitle: "",
    },
    'western-wear': {
      title: "Western Wear",
      subtitle: "Contemporary Pakistani Styles, Crafted for Modern Elegance",
    },
    men: {
      title: "Men’s Collection",
      subtitle: "Contemporary Pakistani Styles, Crafted for Every Occasion",
    },
    kids: {
      title: "KIDS COLLECTION",
      subtitle: "Where Style Meets Elegance · Contemporary Pret & Festive Attire for Little Ones",
    },
    'herbal-oil': {
      title: "HAIR CARE",
      subtitle: "100% Organic cold-pressed botanical hair therapy infused with rosemary, amla, bhringraj, and pure argan oil.",
    },
    accessories: {
      title: "Other Accessories",
      subtitle: "Handcrafted jewelry, pure silk stoles, leather accessories, and luxury accents.",
    },
    all: {
      title: "THE ROSHI’S CATALOG",
      subtitle: "Modern ready-made Pakistani clothing for women, men, and kids, plus botanical hair care & accessories.",
    },
  };

  const currentHeadline = activeCategory
    ? categoryHeadlines[activeCategory]
    : categoryHeadlines.all;

  const hasActiveFilters =
    filters.subcategory !== null ||
    filters.collection !== null ||
    filters.fabric !== null ||
    womenCategoryFilter !== null ||
    westernCategoryFilter !== null ||
    menCategoryFilter !== null ||
    accessoryCategoryFilter !== null ||
    accessoryGenderFilter !== null ||
    filters.sizes.length > 0 ||
    filters.colors.length > 0 ||
    filters.minPrice > 0 ||
    filters.maxPrice < 25000 ||
    filters.availability !== 'all' ||
    searchQuery.trim().length > 0;

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-24">
      {/* Category Hero Banner */}
      <div className="bg-[#F5EFE6] border-b border-[#211C1D]/10 py-10 sm:py-14">
        <div className={`mx-auto px-4 sm:px-6 lg:px-8 text-center ${activeCategory === 'women' || activeCategory === 'men' || activeCategory === 'western-wear' || activeCategory === 'accessories' ? 'max-w-5xl' : 'max-w-3xl'}`}>
          {activeCategory !== 'women' && activeCategory !== 'men' && activeCategory !== 'western-wear' && activeCategory !== 'accessories' && (
            <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-2 block">
              {activeCategory 
                ? `${activeCategory.toUpperCase()} COLLECTION`
                : 'READY-TO-WEAR'}
            </span>
          )}
          {/* Headline & Breadcrumbs for Women, Men, Western Wear, Kids, and Departments */}
          {!(activeCategory === 'herbal-oil' && hairCareCategoryFilter) && !(activeCategory === 'accessories' && accessoryCategoryFilter) && (
            <>
              {/* Breadcrumb & Subcategory Horizontal Navigation for Women */}
              {activeCategory === 'women' && womenCategoryFilter && (
                <div className="mb-4 pb-3 border-b border-[#211C1D]/10 max-w-4xl mx-auto text-left">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                      <button
                        onClick={() => navigate('home')}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        Home
                      </button>
                      <span className="text-stone-400">&gt;</span>
                      <button
                        onClick={handleClearWomenCategory}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                      >
                        Women
                      </button>
                      <span className="text-stone-400">&gt;</span>
                      <span className="text-[#B91C1C] font-semibold">
                        {WOMEN_CATEGORIES.find((c) => c.id === womenCategoryFilter)?.name || womenCategoryFilter}
                      </span>
                      {bottomSubcategoryFilter && (
                        <>
                          <span className="text-stone-400">&gt;</span>
                          <span className="text-[#B91C1C] font-semibold capitalize">
                            {WOMEN_BOTTOM_SUBCATEGORIES.find((s) => s.id === bottomSubcategoryFilter)?.name || bottomSubcategoryFilter}
                          </span>
                        </>
                      )}
                    </nav>

                    <button
                      onClick={handleClearWomenCategory}
                      className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>All Women’s Categories</span>
                    </button>
                  </div>

                  {/* Single-line Horizontal Navigation Menu for remaining 6 Women subcategories */}
                  <div className="w-full overflow-x-auto scrollbar-none mt-2.5 pt-2 border-t border-stone-200/60">
                    <div className="flex items-center gap-2 sm:gap-2.5 text-xs font-sans whitespace-nowrap min-w-max">
                      {WOMEN_CATEGORIES.filter((c) => c.id !== womenCategoryFilter).map((c, idx, arr) => (
                        <React.Fragment key={c.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectWomenCategory(c.id)}
                            className="text-stone-700 hover:text-[#B91C1C] font-medium transition-colors cursor-pointer text-xs"
                          >
                            {c.name}
                          </button>
                          {idx < arr.length - 1 && (
                            <span className="text-stone-300 font-light select-none">|</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Breadcrumb & Subcategory Horizontal Navigation for Men */}
              {activeCategory === 'men' && menCategoryFilter && (
                <div className="mb-4 pb-3 border-b border-[#211C1D]/10 max-w-4xl mx-auto text-left">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                      <button
                        onClick={() => navigate('home')}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        Home
                      </button>
                      <span className="text-stone-400">&gt;</span>
                      <button
                        onClick={handleClearMenCategory}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                      >
                        Men
                      </button>
                      <span className="text-stone-400">&gt;</span>
                      <span className="text-[#B91C1C] font-semibold">
                        {DEFAULT_MEN_CATEGORY_ITEMS.find((c) => c.name.toLowerCase() === menCategoryFilter.toLowerCase())?.name || menCategoryFilter}
                      </span>
                    </nav>

                    <button
                      onClick={handleClearMenCategory}
                      className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>All Men’s Categories</span>
                    </button>
                  </div>

                  {/* Single-line Horizontal Navigation Menu for remaining Men subcategories */}
                  <div className="w-full overflow-x-auto scrollbar-none mt-2.5 pt-2 border-t border-stone-200/60">
                    <div className="flex items-center gap-2 sm:gap-2.5 text-xs font-sans whitespace-nowrap min-w-max">
                      {DEFAULT_MEN_CATEGORY_ITEMS.filter((c) => c.name.toLowerCase() !== menCategoryFilter.toLowerCase()).map((c, idx, arr) => (
                        <React.Fragment key={c.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectMenCategory(c.name)}
                            className="text-stone-700 hover:text-[#B91C1C] font-medium transition-colors cursor-pointer text-xs"
                          >
                            {c.name}
                          </button>
                          {idx < arr.length - 1 && (
                            <span className="text-stone-300 font-light select-none">|</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Breadcrumb & Subcategory Horizontal Navigation for Western Wear */}
              {activeCategory === 'western-wear' && westernCategoryFilter && (
                <div className="mb-4 pb-3 border-b border-[#211C1D]/10 max-w-4xl mx-auto text-left">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                      <button
                        onClick={() => navigate('home')}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        Home
                      </button>
                      <span className="text-stone-400">&gt;</span>
                      <button
                        onClick={handleClearWesternCategory}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                      >
                        Western Wear
                      </button>
                      <span className="text-stone-400">&gt;</span>
                      <span className="text-[#B91C1C] font-semibold">
                        {DEFAULT_WESTERN_CATEGORY_ITEMS.find((c) => c.name.toLowerCase() === westernCategoryFilter.toLowerCase())?.name || westernCategoryFilter}
                      </span>
                    </nav>

                    <button
                      onClick={handleClearWesternCategory}
                      className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>All Western Categories</span>
                    </button>
                  </div>

                  {/* Single-line Horizontal Navigation Menu for remaining Western subcategories */}
                  <div className="w-full overflow-x-auto scrollbar-none mt-2.5 pt-2 border-t border-stone-200/60">
                    <div className="flex items-center gap-2 sm:gap-2.5 text-xs font-sans whitespace-nowrap min-w-max">
                      {DEFAULT_WESTERN_CATEGORY_ITEMS.filter((c) => c.name.toLowerCase() !== westernCategoryFilter.toLowerCase()).map((c, idx, arr) => (
                        <React.Fragment key={c.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectWesternCategory(c.name)}
                            className="text-stone-700 hover:text-[#B91C1C] font-medium transition-colors cursor-pointer text-xs"
                          >
                            {c.name}
                          </button>
                          {idx < arr.length - 1 && (
                            <span className="text-stone-300 font-light select-none">|</span>
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <h1 className="font-serif text-3xl sm:text-5xl text-[#211C1D] font-medium tracking-tight">
                {activeCategory === 'women' && (womenCategoryFilter === 'inner-wear' || womenCategoryFilter === 'innerwear')
                  ? 'Inner Wear'
                  : activeCategory === 'women' && womenCategoryFilter === 'bottom'
                  ? (bottomSubcategoryFilter ? `Bottoms · ${WOMEN_BOTTOM_SUBCATEGORIES.find((s) => s.id === bottomSubcategoryFilter)?.name}` : 'Bottom')
                  : activeCategory === 'women' && womenCategoryFilter
                  ? WOMEN_CATEGORIES.find((c) => c.id === womenCategoryFilter)?.name || currentHeadline.title
                  : activeCategory === 'men' && menCategoryFilter
                  ? (DEFAULT_MEN_CATEGORY_ITEMS.find((c) => c.name.toLowerCase() === menCategoryFilter.toLowerCase())?.name || menCategoryFilter)
                  : activeCategory === 'western-wear' && westernCategoryFilter
                  ? (DEFAULT_WESTERN_CATEGORY_ITEMS.find((c) => c.name.toLowerCase() === westernCategoryFilter.toLowerCase())?.name || westernCategoryFilter)
                  : currentHeadline.title}
              </h1>
              {currentHeadline.subtitle || (activeCategory === 'men' && menCategoryFilter) || (activeCategory === 'western-wear' && westernCategoryFilter) ? (
                <p className="font-sans text-xs sm:text-sm text-stone-600 leading-relaxed mt-3">
                  {activeCategory === 'women' && (womenCategoryFilter === 'inner-wear' || womenCategoryFilter === 'innerwear')
                    ? 'Premium essentials, breathable cotton camisoles, pure silk slips, and invisible shaping inner garments tailored for everyday comfort and flawless silhouettes under Eastern pret.'
                    : activeCategory === 'women' && (womenCategoryFilter === 'kurtas-and-kurtis' || womenCategoryFilter === 'eastern-pret')
                    ? 'Graceful single pret kurtas, kurtis, and artisanal tunics tailored in pure lawn, chanderi, and jacquard for effortless daily and occasion styling.'
                    : activeCategory === 'women' && womenCategoryFilter === 'western'
                    ? 'Contemporary Western silhouettes, tailored blazers, flowing dresses, and chic tops crafted with modern elegance.'
                    : activeCategory === 'women' && womenCategoryFilter === 'cord-set'
                    ? 'Monochrome and printed coordinated pairs designed for contemporary effortless ease.'
                    : activeCategory === 'women' && womenCategoryFilter === 'two-piece'
                    ? 'Harmonious ready-to-wear shirt and trouser pairings crafted in premium breathable seasonal fabrics.'
                    : activeCategory === 'women' && womenCategoryFilter === 'three-piece'
                    ? 'Full formal and semi-formal ensembles with embellished shirts, trousers, and organza or silk dupattas.'
                    : activeCategory === 'women' && womenCategoryFilter === 'bottom'
                    ? bottomSubcategoryFilter === 'trousers'
                      ? 'Tailored raw silk trousers, embroidered organza hem pants, classic cotton shalwars, and contemporary cigarette pants designed to complement Eastern pret.'
                      : bottomSubcategoryFilter === 'jeans'
                      ? 'Premium comfort-stretch denim, high-rise wide-leg cuts, and straight-fit vintage wash jeans tailored for effortless styling with pret.'
                      : bottomSubcategoryFilter === 'palazzos'
                      ? 'Flowing raw silk festive palazzos, tiered floral chiffon flared bottoms, and accordion pleated georgette wide-leg pants.'
                      : bottomSubcategoryFilter === 'leggings'
                      ? 'Ultra-soft combed cotton churidar leggings, seamless high-waist ankle tights, and metallic gold shimmer festive leggings.'
                      : 'Tailored raw silk trousers, denim jeans, flowing palazzos, and comfortable churidar leggings designed to complement Eastern pret.'
                    : activeCategory === 'men' && menCategoryFilter
                    ? (DEFAULT_MEN_CATEGORY_ITEMS.find((c) => c.name.toLowerCase() === menCategoryFilter.toLowerCase())?.defaultDescription || 'Contemporary Pakistani menswear crafted for every occasion.')
                    : activeCategory === 'western-wear' && westernCategoryFilter
                    ? (DEFAULT_WESTERN_CATEGORY_ITEMS.find((c) => c.name.toLowerCase() === westernCategoryFilter.toLowerCase())?.defaultDescription || 'Contemporary Pakistani Western silhouettes crafted for modern elegance.')
                    : currentHeadline.subtitle}
                </p>
              ) : null}
            </>
          )}

          {/* Women’s Categories Section: Eastern Pret | Two-Piece | Three-Piece | Innerwear | New Arrivals | Sale | Bottom */}
          {activeCategory === 'women' ? (
            isCurrentMainComingSoon ? (
              <CategoryComingSoonView
                title="Women’s Collection"
                subtitle="ROSHI’S WOMEN’S PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description="Our atelier is preparing our new season women's prêt, luxury formal ensembles, and artisanal two-piece edits. Check back soon for the official launch."
                coverImage={resolveMainCategoryRepresentativeImage('women', mainCategoryImages, storeSettings?.categoryVisuals)}
              />
            ) : womenCategoryFilter && isCategoryComingSoon('women', womenCategoryFilter) ? (
              <div className="mt-4 max-w-5xl mx-auto text-left">
                <CategoryComingSoonView
                  title={WOMEN_CATEGORIES.find((c) => c.id === womenCategoryFilter)?.name || womenCategoryFilter}
                  subtitle="ROSHI’S WOMEN’S PREVIEW"
                  tagline="STAY CONNECTED · COMING SOON"
                  description={`Our atelier is currently putting the finishing touches on new designs for ${WOMEN_CATEGORIES.find((c) => c.id === womenCategoryFilter)?.name || womenCategoryFilter}. Sign up for early access.`}
                  coverImage={resolveSubcategoryRepresentativeImage('women', womenCategoryFilter, subcategoryResolverSources)}
                  onBackToAll={handleClearWomenCategory}
                  backLabel="All Women’s Categories"
                />
              </div>
            ) : !womenCategoryFilter ? (
              /* Main Women Category Page: Display all 7 existing subcategory cards exactly as they currently appear */
              <div className="mt-7 max-w-6xl mx-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3">
                  {WOMEN_CATEGORIES.map((cat) => {
                    const isSelected = womenCategoryFilter === cat.id;
                    const activeImageUrl = resolveSubcategoryRepresentativeImage('women', cat.id, subcategoryResolverSources);
                    const hasImage = Boolean(activeImageUrl && activeImageUrl.trim() !== '');
                    const isBottom = cat.id === 'bottom';

                    return (
                      <button
                        key={cat.id}
                        onClick={() => handleSelectWomenCategory(cat.id)}
                        className={`group flex ${
                          isBottom
                            ? 'col-span-2 sm:col-span-1 flex-col sm:flex-row items-center justify-center sm:justify-start text-center sm:text-left gap-1.5 sm:gap-2.5 p-2.5 sm:p-2.5'
                            : 'col-span-1 flex-row items-center justify-start text-left gap-2.5 p-2 sm:p-2.5'
                        } rounded-sm border transition-all bg-white shadow-2xs hover:shadow-xs hover:border-stone-400 cursor-pointer ${
                          isSelected
                            ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/20 bg-[#FCFAF7]'
                            : 'border-stone-200'
                        }`}
                      >
                        {/* Small, Prominent, Elegant Visual Mini-Image / Icon */}
                        <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden shrink-0 border border-stone-200 bg-stone-100 ring-1 ring-black/5 shadow-2xs flex items-center justify-center">
                          {hasImage ? (
                            <>
                              <img
                                src={activeImageUrl}
                                alt={cat.name}
                                className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-300"
                              />
                              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#211C1D]/85 text-white flex items-center justify-center text-[8px] font-mono leading-none backdrop-blur-xs">
                                {cat.symbol}
                              </span>
                            </>
                          ) : (
                            <span className="font-serif font-bold text-[#B91C1C] text-sm">
                              {cat.symbol}
                            </span>
                          )}
                        </div>

                        <div className={`min-w-0 ${isBottom ? 'sm:flex-1 text-center sm:text-left' : 'flex-1 text-left'}`}>
                          <span
                            className={`font-serif text-xs sm:text-[13px] font-semibold tracking-normal leading-tight block truncate ${
                              isSelected ? 'text-[#B91C1C]' : 'text-[#211C1D] group-hover:text-[#B91C1C]'
                            }`}
                          >
                            {cat.name}
                          </span>
                          <span className="text-[10px] text-stone-500 font-sans block truncate mt-0.5">
                            {cat.tagline}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* When a Women subcategory is selected: display compact Bottom sub-filters if Bottom is selected, otherwise directly display products */
              womenCategoryFilter === 'bottom' ? (
                <div className="mt-5 pt-3 border-t border-[#211C1D]/10">
                  <div className="flex items-center justify-center gap-2 overflow-x-auto scrollbar-none whitespace-nowrap pb-1">
                    <button
                      type="button"
                      onClick={() => handleSelectBottomSubcategory(null)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        !bottomSubcategoryFilter
                          ? 'bg-[#B91C1C] text-white shadow-xs font-semibold'
                          : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                      }`}
                    >
                      All Bottoms
                    </button>
                    {WOMEN_BOTTOM_SUBCATEGORIES.map((sub) => {
                      const isActive = bottomSubcategoryFilter === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleSelectBottomSubcategory(sub.id)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                            isActive
                              ? 'bg-[#B91C1C] text-white shadow-xs font-semibold'
                              : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                          }`}
                        >
                          {sub.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null
            )
          ) : activeCategory === 'western-wear' ? (
            isCurrentMainComingSoon ? (
              <CategoryComingSoonView
                title="Western Wear"
                subtitle="ROSHI’S WESTERN PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description="Our atelier and styling studio are tailoring our signature Western collection — contemporary power blazers, chic fluid dresses, modern tops, and sleek co-ord sets."
                coverImage={resolveMainCategoryRepresentativeImage('western-wear', mainCategoryImages, storeSettings?.categoryVisuals)}
              />
            ) : westernCategoryFilter && isCategoryComingSoon('western-wear', westernCategoryFilter) ? (
              <CategoryComingSoonView
                title={westernCategoryFilter}
                subtitle="ROSHI’S WESTERN PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description={`New ${westernCategoryFilter} styles are arriving soon. Reserve your priority preview for ROSHI’S signature Western collection.`}
                onBackToAll={handleClearWesternCategory}
                backLabel="All Western Categories"
                coverImage={resolveSubcategoryRepresentativeImage(
                  'western-wear',
                  westernCategoryFilter,
                  subcategoryResolverSources
                )}
              />
            ) : westernCategoryFilter ? null : (
              /* Western Wear Official 6 Categories Section in Exact Specified Order (Hub View) */
              <div className="mt-8 max-w-6xl mx-auto">
                {/* Category Grid Section Header */}
                <div className="text-center mb-6">
                  <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-1">
                    OFFICIAL WESTERN EDITS
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium tracking-wide">
                    Explore by Category
                  </h2>
                  <p className="text-xs text-stone-600 max-w-lg mx-auto mt-1 font-sans">
                    Contemporary Pakistani silhouettes crafted for modern elegance — select any category below to open its dedicated collection.
                  </p>
                </div>

                {/* The 6 Category Cards Grid: 2 columns on mobile, 3 columns on tablet/desktop */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                  {DEFAULT_WESTERN_CATEGORY_ITEMS.map((cat, idx) => {
                    const activeImageUrl = resolveWesternCategoryActiveImage(
                      cat.id,
                      cat.name,
                      subcategoryImages,
                      categories
                    );
                    const hasImage = Boolean(activeImageUrl && activeImageUrl.trim() !== '');
                    const isSubComingSoon = isCategoryComingSoon('western-wear', cat.name);

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectWesternCategory(cat.name)}
                        className="group relative overflow-hidden rounded-xs border text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] bg-[#181213] shadow-xs hover:shadow-xl border-stone-200 hover:border-[#C9AA72]"
                      >
                        {/* Category Background Image */}
                        {hasImage ? (
                          <img
                            src={activeImageUrl}
                            alt={cat.name}
                            className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-[#251A1C] flex items-center justify-center">
                            <span className="font-serif text-3xl text-[#C9AA72] font-semibold">{cat.symbol}</span>
                          </div>
                        )}

                        {/* Editorial Vignette & Gradients for High Readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15 pointer-events-none" />
                        <div className="absolute inset-0 bg-[#B91C1C]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                        {/* Top Badges: Sequence & Symbol */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                          <span className="text-[10px] font-mono font-medium text-white/80 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-white/10">
                            0{idx + 1}
                          </span>
                          {isSubComingSoon && (
                            <span className="text-[9px] font-sans font-bold tracking-wider text-amber-200 bg-[#B91C1C]/90 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-amber-300/40">
                              COMING SOON
                            </span>
                          )}
                          <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/60 backdrop-blur-xs px-1.5 py-0.5 rounded-xs border border-[#C9AA72]/30">
                            {cat.symbol}
                          </span>
                        </div>

                        {/* Bottom Typography & Category Identity */}
                        <div className="relative z-10 p-3.5 sm:p-5 w-full">
                          <span className="text-[9px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-0.5 truncate">
                            {cat.tagline}
                          </span>
                          <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-medium text-white leading-snug drop-shadow-xs group-hover:text-[#F5EFE6] transition-colors">
                            {cat.name}
                          </h3>

                          <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] sm:text-xs text-stone-300 font-sans">
                            <span className="text-stone-300 group-hover:text-white font-medium">
                              {isSubComingSoon ? 'Coming Soon Preview' : 'View Collection'}
                            </span>
                            <span className="opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                              →
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          ) : activeCategory === 'men' ? (
            isCurrentMainComingSoon ? (
              <CategoryComingSoonView
                title="Men’s Collection"
                subtitle="ROSHI’S MENSWEAR PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description="Our atelier is tailoring our signature menswear collection — classic kameez shalwar, modern kurta trousers, tailored waistcoats, and casual wear. Check back soon for the official launch."
                coverImage={resolveMainCategoryRepresentativeImage('men', mainCategoryImages, storeSettings?.categoryVisuals)}
              />
            ) : menCategoryFilter && isCategoryComingSoon('men', menCategoryFilter) ? (
              <CategoryComingSoonView
                title={menCategoryFilter}
                subtitle="ROSHI’S MENSWEAR PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description={`New ${menCategoryFilter} styles are arriving soon. Reserve your priority preview for ROSHI’S signature menswear.`}
                onBackToAll={handleClearMenCategory}
                backLabel="All Men’s Categories"
                coverImage={resolveSubcategoryRepresentativeImage(
                  'men',
                  menCategoryFilter,
                  subcategoryResolverSources
                )}
              />
            ) : menCategoryFilter ? null : (
              /* Men’s Official 10 Categories Section in Exact Specified Order (Hub View) */
              <div className="mt-8 max-w-6xl mx-auto">
                {/* Category Grid Section Header */}
                <div className="text-center mb-6">
                  <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-1">
                    OFFICIAL MENSWEAR EDITS
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium tracking-wide">
                    Explore by Category
                  </h2>
                  <p className="text-xs text-stone-600 max-w-lg mx-auto mt-1 font-sans">
                    Crafted for the modern Pakistani gentleman — select any category below to open its dedicated collection.
                  </p>
                </div>

                {/* The 10 Category Cards Grid: 2 columns on mobile, 3 columns on tablet/desktop */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                  {DEFAULT_MEN_CATEGORY_ITEMS.map((cat, idx) => {
                    const activeImageUrl = resolveMenCategoryActiveImage(
                      cat.id,
                      cat.name,
                      menCategoryVisuals,
                      categories
                    );
                    const hasImage = Boolean(activeImageUrl && activeImageUrl.trim() !== '');
                    const isSubComingSoon = isCategoryComingSoon('men', cat.name);

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectMenCategory(cat.name)}
                        className="group relative overflow-hidden rounded-xs border text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] bg-[#181213] shadow-xs hover:shadow-xl border-stone-200 hover:border-[#C9AA72]"
                      >
                        {/* Category Background Image */}
                        {hasImage ? (
                          <img
                            src={activeImageUrl}
                            alt={cat.name}
                            className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-[#251A1C] flex items-center justify-center">
                            <span className="font-serif text-3xl text-[#C9AA72] font-semibold">{cat.symbol}</span>
                          </div>
                        )}

                        {/* Editorial Vignette & Gradients for High Readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15 pointer-events-none" />
                        <div className="absolute inset-0 bg-[#B91C1C]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                        {/* Top Badges: Sequence & Symbol */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                          <span className="text-[10px] font-mono font-medium text-white/80 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-white/10">
                            {idx < 9 ? `0${idx + 1}` : `${idx + 1}`}
                          </span>
                          {isSubComingSoon && (
                            <span className="text-[9px] font-sans font-bold tracking-wider text-amber-200 bg-[#B91C1C]/90 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-amber-300/40">
                              COMING SOON
                            </span>
                          )}
                          <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/60 backdrop-blur-xs px-1.5 py-0.5 rounded-xs border border-[#C9AA72]/30">
                            {cat.symbol}
                          </span>
                        </div>

                        {/* Bottom Typography & Category Identity */}
                        <div className="relative z-10 p-3.5 sm:p-5 w-full">
                          <span className="text-[9px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-0.5 truncate">
                            {cat.tagline}
                          </span>
                          <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-medium text-white leading-snug drop-shadow-xs group-hover:text-[#F5EFE6] transition-colors">
                            {cat.name}
                          </h3>

                          <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] sm:text-xs text-stone-300 font-sans">
                            <span className="text-stone-300 group-hover:text-white font-medium">
                              {isSubComingSoon ? 'Coming Soon Preview' : 'View Collection'}
                            </span>
                            <span className="opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                              →
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* “STAY CONNECTED — COMING SOON” Section (Strictly displayed ONLY when enabled in Admin Panel) */}
                {Boolean(mainCategoryComingSoon['men']) && <MenComingSoonBanner />}
              </div>
            )
          ) : activeCategory === 'kids' ? (
            isCurrentMainComingSoon ? (
              <CategoryComingSoonView
                title="Kids Collection"
                subtitle="ROSHI’S KIDS PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description="Our vibrant kids festive pret, gentle pure fabrics, and celebratory styles are currently being crafted. Check back soon for the official launch."
                coverImage={resolveMainCategoryRepresentativeImage('kids', mainCategoryImages, storeSettings?.categoryVisuals)}
              />
            ) : kidsCategoryFilter && isCategoryComingSoon('kids', kidsCategoryFilter) ? (
              <CategoryComingSoonView
                title={kidsCategoryFilter}
                subtitle="ROSHI’S KIDS PREVIEW"
                tagline="STAY CONNECTED · COMING SOON"
                description={`New styles for ${kidsCategoryFilter} are arriving soon. Sign up to get notified when the collection drops.`}
                onBackToAll={handleClearKidsCategory}
                backLabel="All Kids Categories"
                coverImage={resolveSubcategoryRepresentativeImage('kids', kidsCategoryFilter, subcategoryResolverSources)}
              />
            ) : kidsCategoryFilter ? (
              /* Dedicated Kids Category Collection Page Header */
              <div className="mt-4 max-w-5xl mx-auto text-left">
                {/* Breadcrumbs & Back Navigation */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#211C1D]/10">
                  <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                    <button
                      onClick={() => navigate('home')}
                      className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                    >
                      Home
                    </button>
                    <span>/</span>
                    <button
                      onClick={handleClearKidsCategory}
                      className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                    >
                      Kids Collection
                    </button>
                    <span>/</span>
                    <span className="text-[#B91C1C] font-semibold">{kidsCategoryFilter}</span>
                  </nav>

                  <button
                    onClick={handleClearKidsCategory}
                    className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>All Kids Categories</span>
                  </button>
                </div>

                {/* Sophisticated Category Banner Card */}
                {(() => {
                  const catMeta = DEFAULT_KIDS_CATEGORY_ITEMS.find(
                    (c) => c.name.toLowerCase() === kidsCategoryFilter.toLowerCase()
                  );
                  const catIdx = DEFAULT_KIDS_CATEGORY_ITEMS.findIndex(
                    (c) => c.name.toLowerCase() === kidsCategoryFilter.toLowerCase()
                  );
                  const activeImg = resolveSubcategoryRepresentativeImage('kids', catMeta?.id || kidsCategoryFilter, subcategoryResolverSources);

                  return (
                    <div className="relative overflow-hidden rounded-xs border border-[#C9AA72]/40 shadow-xl bg-[#171213] mb-6">
                      {/* Ambient background with category image */}
                      {activeImg && (
                        <img
                          src={activeImg}
                          alt={kidsCategoryFilter}
                          className="absolute inset-0 w-full h-full object-cover object-top opacity-35 filter brightness-90"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/80 to-black/50 pointer-events-none" />
                      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9AA72]/60 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#B91C1C]/40 to-transparent" />

                      <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-3xl">
                        {/* Overline badge */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-[10px] sm:text-xs uppercase tracking-[0.25em] text-[#C9AA72] font-semibold">
                            {catMeta?.tagline || 'ROSHI’S KIDS COLLECTION'}
                          </span>
                        </div>

                        {/* Category Name */}
                        <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-white font-medium tracking-wide drop-shadow-sm leading-tight uppercase">
                          {kidsCategoryFilter}
                        </h1>

                        {/* Category Description */}
                        {catMeta?.defaultDescription && (
                          <p className="font-sans text-xs sm:text-sm text-stone-300 max-w-xl leading-relaxed mt-3">
                            {catMeta.defaultDescription}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              /* Kids Main Page — ONLY the 3 Graphical Category Cards (No duplicate tabs) */
              <div className="mt-8 max-w-5xl mx-auto">
                {/* Category Grid Section Header */}
                <div className="text-center mb-8">
                  <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-1">
                    OFFICIAL KIDS EDITS
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium tracking-wide">
                    Explore by Category
                  </h2>
                  <p className="text-xs text-stone-600 max-w-lg mx-auto mt-1 font-sans">
                    Gentle, breathable fabrics and celebratory festive pret — select a category below to open its dedicated collection.
                  </p>
                </div>

                {/* The 3 Primary Graphical Category Cards Grid: Girls, Boys, Unisex (Single row on mobile & desktop) */}
                <div className="grid grid-cols-3 gap-2 sm:gap-4 md:gap-6">
                  {DEFAULT_KIDS_CATEGORY_ITEMS.map((cat) => {
                    const activeImageUrl = resolveSubcategoryRepresentativeImage('kids', cat.id, subcategoryResolverSources);
                    const hasImage = Boolean(activeImageUrl && activeImageUrl.trim() !== '');

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectKidsCategory(cat.name)}
                        className="group relative overflow-hidden rounded-xs border text-center sm:text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[3/4] sm:aspect-[3/4] bg-[#181213] shadow-xs hover:shadow-xl border-stone-200 hover:border-[#C9AA72]"
                      >
                        {/* Category Background Image */}
                        {hasImage ? (
                          <img
                            src={activeImageUrl}
                            alt={cat.name}
                            className="absolute inset-0 w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-[#251A1C] flex items-center justify-center">
                            <span className="font-serif text-2xl sm:text-3xl text-[#C9AA72] font-semibold">{cat.symbol}</span>
                          </div>
                        )}

                        {/* Editorial Vignette & Gradients for High Readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15 pointer-events-none" />
                        <div className="absolute inset-0 bg-[#B91C1C]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                        {/* Top Badge: Category Symbol */}
                        <div className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 flex items-center pointer-events-none">
                          <span className="text-[8px] sm:text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/60 backdrop-blur-xs px-1.5 sm:px-2 py-0.5 rounded-xs border border-[#C9AA72]/30">
                            {cat.symbol}
                          </span>
                        </div>

                        {/* Bottom Typography & Category Identity */}
                        <div className="relative z-10 p-2 sm:p-4 md:p-5 w-full">
                          <span className="text-[8px] sm:text-[10px] md:text-[11px] font-sans uppercase tracking-[0.15em] sm:tracking-[0.2em] text-[#C9AA72] font-semibold block mb-0.5 truncate">
                            {cat.tagline}
                          </span>
                          <h3 className="font-serif text-xs sm:text-xl md:text-2xl font-medium text-white leading-tight sm:leading-snug drop-shadow-xs group-hover:text-[#F5EFE6] transition-colors uppercase truncate">
                            {cat.name}
                          </h3>

                          {/* Mobile Compact Sub-Action */}
                          <span className="sm:hidden text-[9px] text-stone-300 font-sans font-medium block mt-1 truncate">
                            Shop →
                          </span>

                          {/* Desktop Full Sub-Action */}
                          <div className="hidden sm:flex mt-2.5 pt-2 border-t border-white/15 items-center justify-between text-xs text-stone-300 font-sans">
                            <span className="text-stone-300 group-hover:text-white font-medium truncate">
                              View {cat.name} Collection
                            </span>
                            <span className="opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all shrink-0 ml-1">
                              →
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Premium Brand Reassurance Footer Banner */}
                <div className="mt-10 p-6 sm:p-8 bg-[#F5EFE6]/60 border border-[#C9AA72]/30 text-center rounded-xs">
                  <div className="inline-flex items-center gap-2 mb-2">
                    <span className="w-6 h-[1px] bg-[#C9AA72]" />
                    <span className="font-serif tracking-[0.2em] text-xs font-semibold uppercase text-[#211C1D]">
                      ROSHI’S · WHERE STYLE MEETS ELEGANCE
                    </span>
                    <span className="w-6 h-[1px] bg-[#C9AA72]" />
                  </div>
                  <p className="font-serif italic text-xs sm:text-sm text-stone-600 max-w-xl mx-auto">
                    Pure breathable cottons, anti-scratch inner linings, and festive silhouettes tailored with love in Lahore. Select a category above to view available designs.
                  </p>
                </div>
              </div>
            )
          ) : activeCategory === 'herbal-oil' ? (
            (() => {
              const effectiveHairCareCategories =
                hairCareSubcategories && hairCareSubcategories.length >= 6
                  ? hairCareSubcategories
                  : DEFAULT_HAIR_CARE_CATEGORY_ITEMS;

              return (
                <div className="mt-4 max-w-6xl mx-auto text-left">
                  {hairCareCategoryFilter ? (
                    /* DEDICATED SUBCATEGORY VIEW FOR CLICKED CATEGORY */
                    (() => {
                      const target = (hairCareCategoryFilter || '').toLowerCase().trim();
                      const catMeta = effectiveHairCareCategories.find((c) => {
                        const cName = c.name.toLowerCase().trim();
                        const cId = c.id.toLowerCase().trim();
                        const cSlug = cName.replace(/[\s-]+/g, '');
                        const targetSlug = target.replace(/[\s-]+/g, '');
                        return cName === target || cId === target || cSlug === targetSlug;
                      });
                      const CategoryIcon = getHairCareCategoryIcon(catMeta?.name || hairCareCategoryFilter);
                      const activeImg = resolveSubcategoryRepresentativeImage(
                        'herbal-oil',
                        catMeta?.id || hairCareCategoryFilter,
                        subcategoryResolverSources
                      );
                      const extraImages = (catMeta?.images && catMeta.images.length > 0)
                        ? catMeta.images.slice(0, 20)
                        : (activeImg ? [activeImg] : []);
                      const extraVideos = (catMeta?.videos || []).slice(0, 5);

                      return (
                        <div className="space-y-6">
                          {/* Top Navigation & Breadcrumbs */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#211C1D]/10">
                            <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                              <button
                                onClick={() => navigate('home')}
                                className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                              >
                                Home
                              </button>
                              <span>→</span>
                              <button
                                onClick={handleClearHairCareCategory}
                                className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                              >
                                Hair Care
                              </button>
                              <span>→</span>
                              <span className="text-[#B91C1C] font-semibold">{hairCareCategoryFilter}</span>
                            </nav>

                            <button
                              type="button"
                              onClick={handleClearHairCareCategory}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs text-[#B91C1C] hover:text-white hover:bg-[#B91C1C] border border-[#B91C1C]/40 font-medium tracking-wide uppercase transition-all cursor-pointer shadow-2xs"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>Back to All 6 Categories</span>
                            </button>
                          </div>

                          {/* Quick Category Switcher Tabs */}
                          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                            {effectiveHairCareCategories.map((cat) => {
                              const isSelected =
                                hairCareCategoryFilter?.toLowerCase() === cat.name.toLowerCase();
                              const Icon = getHairCareCategoryIcon(cat.name);
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  onClick={() => handleSelectHairCareCategory(cat.name)}
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                                    isSelected
                                      ? 'bg-[#B91C1C] text-white shadow-xs font-semibold'
                                      : 'bg-stone-100 text-[#211C1D] hover:bg-stone-200 border border-stone-200'
                                  }`}
                                >
                                  {cat.iconImage ? (
                                    <img src={cat.iconImage} alt={cat.name} className="w-3.5 h-3.5 object-contain" />
                                  ) : (
                                    <Icon className="w-3.5 h-3.5 text-[#C9AA72]" />
                                  )}
                                  <span>{cat.name}</span>
                                </button>
                              );
                            })}
                          </div>

                          {/* Category Hero Banner */}
                          <div className="relative overflow-hidden rounded-2xl border border-[#C9AA72]/40 shadow-xl bg-[#171213]">
                            {activeImg && (
                              <img
                                src={activeImg}
                                alt={hairCareCategoryFilter}
                                className="absolute inset-0 w-full h-full object-cover object-center opacity-30 filter brightness-90"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/80 to-black/50 pointer-events-none" />
                            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9AA72]/60 to-transparent" />
                            <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#B91C1C]/40 to-transparent" />

                            <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-3xl">
                              <div className="flex items-center gap-2.5 mb-3">
                                <div className="w-9 h-9 rounded-xl bg-black/60 border border-[#C9AA72]/60 flex items-center justify-center text-[#C9AA72] shadow-xs">
                                  {catMeta?.iconImage ? (
                                    <img src={catMeta.iconImage} alt={catMeta.name} className="w-5 h-5 object-contain" />
                                  ) : (
                                    <CategoryIcon className="w-4 h-4 text-[#C9AA72]" />
                                  )}
                                </div>
                                <span className="text-[10px] sm:text-xs uppercase tracking-[0.25em] text-[#C9AA72] font-semibold">
                                  {catMeta?.tagline || 'ROSHI’S BOTANICAL HAIR CARE'}
                                </span>
                              </div>

                              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-white font-medium tracking-wide drop-shadow-sm leading-tight uppercase">
                                {hairCareCategoryFilter}
                              </h1>

                              {catMeta?.defaultDescription && (
                                <p className="font-sans text-xs sm:text-sm text-stone-300 max-w-xl leading-relaxed mt-3">
                                  {catMeta.defaultDescription}
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-white/10 text-xs text-stone-300 font-mono">
                                <span className="flex items-center gap-1.5 text-[#E6C987]">
                                  <ImageIcon className="w-3.5 h-3.5" />
                                  <span>{extraImages.length} of 20 Photos Available</span>
                                </span>
                                <span className="flex items-center gap-1.5 text-stone-300">
                                  <Film className="w-3.5 h-3.5 text-[#C9AA72]" />
                                  <span>{extraVideos.length} of 5 Videos Available</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* PURCHASABLE HAIR CARE PRODUCTS (Buy Now & Add to Cart on real products only — never on cover images, gallery photos, or videos) */}
                          {sortedProducts.length > 0 && (
                            <div className="p-5 sm:p-7 bg-white rounded-2xl border border-stone-200 shadow-xs">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5 pb-3 border-b border-stone-100">
                                <div>
                                  <span className="text-[10px] uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-1">
                                    Shop {hairCareCategoryFilter}
                                  </span>
                                  <h2 className="font-serif text-xl sm:text-2xl text-stone-900 font-bold">
                                    Available {hairCareCategoryFilter} Products
                                  </h2>
                                </div>
                                <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-stone-100 text-stone-700 border border-stone-200 w-fit">
                                  {sortedProducts.length} {sortedProducts.length === 1 ? 'Product' : 'Products'}
                                </span>
                              </div>
                              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                                {sortedProducts.map((product) => (
                                  <ProductCard key={product.id} product={product} />
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 1. UP TO 20 PHOTOS GALLERY (FOR THIS SPECIFIC CATEGORY) */}
                          <div className="p-5 sm:p-7 bg-white rounded-2xl border border-stone-200 shadow-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5 pb-3 border-b border-stone-100">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <ImageIcon className="w-4 h-4 text-[#B91C1C]" />
                                  <h2 className="font-serif text-xl sm:text-2xl text-stone-900 font-bold">
                                    {hairCareCategoryFilter} Photos
                                  </h2>
                                </div>
                                <p className="text-xs text-stone-500 font-sans">
                                  High-resolution formulation &amp; botanical photography (Up to 20 images). Click any photo to enlarge.
                                </p>
                              </div>
                              <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-stone-100 text-stone-700 border border-stone-200 w-fit">
                                {extraImages.length} / 20 Photos
                              </span>
                            </div>

                            {extraImages.length > 0 ? (
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                                {extraImages.map((img, iIdx) => (
                                  <button
                                    key={iIdx}
                                    type="button"
                                    onClick={() =>
                                      setHairCareLightboxMedia({
                                        type: 'image',
                                        url: img,
                                        title: `${hairCareCategoryFilter} · Photo #${iIdx + 1}`,
                                      })
                                    }
                                    className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-stone-200 bg-stone-100 shadow-2xs hover:shadow-md hover:border-[#C9AA72] transition-all cursor-zoom-in text-left"
                                    aria-label={`View photo ${iIdx + 1} of ${hairCareCategoryFilter}`}
                                  >
                                    <img
                                      src={img}
                                      alt={`${hairCareCategoryFilter} photo ${iIdx + 1}`}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                      loading="lazy"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-white font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                                      <span className="bg-black/70 px-1.5 py-0.5 rounded">#{iIdx + 1}</span>
                                      <span className="text-[#C9AA72] font-sans font-medium">Zoom 🔍</span>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <div className="py-12 text-center text-stone-500 text-sm">
                                <ImageIcon className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                                <p>No photos uploaded yet for {hairCareCategoryFilter}.</p>
                              </div>
                            )}
                          </div>

                          {/* 2. UP TO 5 VIDEOS UNDERNEATH (FOR THIS SPECIFIC CATEGORY ONLY) */}
                          <div className="p-5 sm:p-7 bg-[#161213] rounded-2xl border border-[#C9AA72]/40 shadow-xl">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5 pb-3 border-b border-stone-800">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <Film className="w-4 h-4 text-[#C9AA72]" />
                                  <h2 className="font-serif text-xl sm:text-2xl text-white font-bold">
                                    {hairCareCategoryFilter} Video Reels
                                  </h2>
                                </div>
                                <p className="text-xs text-stone-400 font-sans">
                                  Application routines, texture demonstration, and customer results (Up to 5 videos, ≤ 90s each).
                                </p>
                              </div>
                              <span className="text-xs font-mono font-semibold px-3 py-1 rounded-full bg-black/60 text-amber-300 border border-[#C9AA72]/40 w-fit">
                                {extraVideos.length} / 5 Videos
                              </span>
                            </div>

                            {extraVideos.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                                {extraVideos.map((vid, vIdx) => (
                                  <div
                                    key={vIdx}
                                    className="aspect-video bg-black rounded-xl overflow-hidden border border-stone-700 shadow-md relative group flex flex-col justify-end"
                                  >
                                    <video
                                      src={vid}
                                      controls
                                      playsInline
                                      preload="metadata"
                                      className="w-full h-full object-contain bg-black"
                                    />
                                    <div className="absolute top-2 left-2 pointer-events-none flex items-center gap-1.5 bg-black/85 backdrop-blur-xs px-2 py-0.5 rounded-full border border-[#C9AA72]/40">
                                      <Film className="w-2.5 h-2.5 text-[#C9AA72]" />
                                      <span className="text-[9px] font-mono text-amber-300 font-semibold uppercase">
                                        {hairCareCategoryFilter} #{vIdx + 1}
                                      </span>
                                    </div>
                                    <div className="absolute top-2 right-2 pointer-events-none bg-black/80 px-1.5 py-0.5 rounded text-[9px] font-mono text-stone-300 border border-white/10">
                                      ≤ 90s
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="py-12 text-center text-stone-400 text-sm">
                                <Film className="w-8 h-8 text-stone-600 mx-auto mb-2" />
                                <p>No video reels uploaded yet for {hairCareCategoryFilter}.</p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    /* MAIN HAIR CARE LANDING PAGE: SHOW ONLY THE 6 CLICKABLE CATEGORY CARDS WITH PROPER ICONS */
                    <div>
                      {/* Section Header */}
                      <div className="text-center mb-8">
                        <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-1">
                          ORGANIC BOTANICAL BEAUTY
                        </span>
                        <h2 className="font-serif text-2xl sm:text-4xl text-[#211C1D] font-medium tracking-wide">
                          Explore Hair Care by Category
                        </h2>
                        <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto mt-2 font-sans">
                          Select any category below to view up to 20 high-resolution photos, 5 video reels, and formulations.
                        </p>
                      </div>

                      {/* Exactly 6 Clickable Category Cards Grid: 3 columns x 2 rows on mobile, responsive on desktop */}
                      <div className="grid grid-cols-3 gap-2 sm:gap-5 lg:gap-6">
                        {effectiveHairCareCategories.map((cat) => {
                          const Icon = getHairCareCategoryIcon(cat.name);
                          const activeImageUrl = resolveSubcategoryRepresentativeImage('herbal-oil', cat.id, subcategoryResolverSources);
                          const hasImage = Boolean(activeImageUrl && activeImageUrl.trim() !== '');
                          const imgCount = (cat.images && cat.images.length) || (hasImage ? 1 : 0);
                          const vidCount = (cat.videos && cat.videos.length) || 0;

                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => handleSelectHairCareCategory(cat.name)}
                              className="group relative overflow-hidden rounded-xl sm:rounded-2xl border text-center sm:text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[3/4] sm:aspect-[4/5] bg-[#181213] shadow-xs hover:shadow-2xl border-stone-200 hover:border-[#C9AA72]"
                            >
                              {/* Background Image */}
                              {hasImage ? (
                                <img
                                  src={activeImageUrl}
                                  alt={cat.name}
                                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                                />
                              ) : (
                                <div className="absolute inset-0 bg-[#251A1C] flex items-center justify-center">
                                  <Icon className="w-10 h-10 sm:w-16 sm:h-16 text-[#C9AA72]/40" />
                                </div>
                              )}

                              {/* Luxury Gradients */}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10 pointer-events-none" />
                              <div className="absolute inset-0 bg-[#B91C1C]/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                              {/* Top Icon Badge: Centered on mobile, top-left on desktop */}
                              <div className="absolute top-1.5 inset-x-0 sm:inset-x-auto sm:top-4 sm:left-4 z-10 flex justify-center sm:justify-start pointer-events-none">
                                <div className="w-7 h-7 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-black/80 border border-[#C9AA72]/60 backdrop-blur-md flex items-center justify-center text-[#C9AA72] shadow-md group-hover:scale-110 group-hover:border-[#C9AA72] transition-all">
                                  {cat.iconImage ? (
                                    <img src={cat.iconImage} alt={cat.name} className="w-3.5 h-3.5 sm:w-6 sm:h-6 object-contain" />
                                  ) : (
                                    <Icon className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#C9AA72]" />
                                  )}
                                </div>
                              </div>

                              {/* Media Counts Badge: Desktop only */}
                              <div className="hidden sm:flex absolute top-4 right-4 z-10 items-center gap-1.5 pointer-events-none">
                                <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/75 backdrop-blur-md px-2.5 py-1 rounded-full border border-[#C9AA72]/40">
                                  {imgCount} Photos &bull; {vidCount} Videos
                                </span>
                              </div>

                              {/* Bottom Category Info */}
                              <div className="relative z-10 p-2 sm:p-5 lg:p-6 w-full text-center sm:text-left">
                                <span className="text-[7px] sm:text-[10px] lg:text-[11px] font-sans uppercase tracking-wider sm:tracking-[0.2em] text-[#C9AA72] font-semibold block mb-0.5 truncate">
                                  {cat.tagline || 'Botanical Formula'}
                                </span>
                                <h3 className="font-serif text-[11px] sm:text-2xl lg:text-3xl font-medium text-white leading-tight sm:leading-snug drop-shadow-xs group-hover:text-[#F5EFE6] transition-colors uppercase tracking-wide truncate">
                                  {cat.name}
                                </h3>

                                {/* Mobile Compact Action */}
                                <span className="sm:hidden text-[9px] text-stone-300 font-sans font-medium block mt-0.5 truncate">
                                  Explore →
                                </span>

                                {/* Desktop Full Action */}
                                <div className="hidden sm:flex mt-3 pt-2.5 border-t border-white/20 items-center justify-between text-xs text-stone-300 font-sans">
                                  <span className="text-stone-300 group-hover:text-white font-medium">
                                    Open {cat.name} Gallery &amp; Products
                                  </span>
                                  <span className="text-[#C9AA72] group-hover:translate-x-1 transition-transform font-bold text-base">
                                    →
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Brand Guarantee Bar */}
                      <div className="mt-10 p-5 sm:p-6 bg-white border border-[#C9AA72]/30 text-center rounded-2xl shadow-2xs">
                        <div className="inline-flex items-center gap-2 mb-1.5">
                          <span className="w-5 h-[1px] bg-[#C9AA72]" />
                          <span className="font-serif tracking-[0.2em] text-xs font-semibold uppercase text-[#211C1D]">
                            100% PURE &amp; COLD-PRESSED BOTANICALS
                          </span>
                          <span className="w-5 h-[1px] bg-[#C9AA72]" />
                        </div>
                        <p className="font-sans text-xs text-stone-500 max-w-lg mx-auto">
                          Zero sulfates, zero parabens, and clinically tested natural herbs harvested and bottled fresh.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()
          ) : activeCategory === 'accessories' ? (
            accessoryCategoryFilter ? (
              !accessoryGenderFilter ? (
                /* SCREEN 2: Accessory Sub-Category Header + Exactly TWO Graphical Category Cards (MEN & WOMEN) side-by-side */
                <div className="mt-4 max-w-5xl mx-auto text-left">
                  {/* Breadcrumbs & Back Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-3 border-b border-[#211C1D]/10">
                    <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                      <button
                        onClick={() => navigate('home')}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        Home
                      </button>
                      <span>/</span>
                      <button
                        onClick={handleClearAccessoryCategory}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                      >
                        Other Accessories
                      </button>
                      <span>/</span>
                      <span className="text-[#B91C1C] font-semibold">{accessoryCategoryFilter}</span>
                    </nav>

                    <button
                      onClick={handleClearAccessoryCategory}
                      className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>All Accessories Categories</span>
                    </button>
                  </div>

                  {/* Editorial Section Introduction */}
                  {(() => {
                    const catMeta = activeAccessoryItems.find(
                      (c) => c.name.toLowerCase() === accessoryCategoryFilter.toLowerCase()
                    );
                    const catIdx = activeAccessoryItems.findIndex(
                      (c) => c.name.toLowerCase() === accessoryCategoryFilter.toLowerCase()
                    );
                    const tiles = getAccessoryGenderTiles(accessoryCategoryFilter);

                    return (
                      <div>
                        {/* Sub-Category Title & Overview Header */}
                        <div className="text-center mb-8">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <span className="text-[10px] font-mono tracking-widest text-stone-500 bg-black/5 px-2 py-0.5 rounded-xs border border-stone-200">
                              0{catIdx >= 0 ? (catIdx + 1 < 10 ? '0' + (catIdx + 1) : catIdx + 1) : '01'} / 10
                            </span>
                            <span className="w-6 h-[1px] bg-[#C9AA72]" />
                            <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase">
                              {catMeta?.tagline || 'ROSHI’S LUXURY ACCESSORIES'}
                            </span>
                          </div>
                          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-[#211C1D] font-medium tracking-wide uppercase mb-2">
                            {accessoryCategoryFilter}
                          </h1>
                          <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto font-sans leading-relaxed">
                            Select <strong>Men</strong> or <strong>Women</strong> to explore our dedicated {accessoryCategoryFilter.toLowerCase()} styles.
                          </p>
                        </div>

                        {/* EXACTLY TWO GRAPHICAL CARDS: MEN & WOMEN SIDE-BY-SIDE (Matching Men's page graphical style) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-8 max-w-4xl mx-auto mb-10">
                          {/* 1. MEN GRAPHICAL CARD */}
                          <button
                            type="button"
                            onClick={() => handleSelectAccessoryGender('men')}
                            className="group relative overflow-hidden rounded-xs border text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] bg-[#181213] shadow-md hover:shadow-2xl border-stone-200 hover:border-[#C9AA72]"
                          >
                            <img
                              src={tiles.men.image}
                              alt={tiles.men.fullTitle}
                              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                            />
                            {/* Editorial Vignette & Luxury Gradients */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15 pointer-events-none" />
                            <div className="absolute inset-0 bg-[#B91C1C]/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                            {/* Top Badges */}
                            <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                              <span className="text-[10px] font-mono font-medium text-white/90 bg-black/70 backdrop-blur-xs px-2.5 py-0.5 rounded-xs border border-white/10">
                                01 / MEN
                              </span>
                              <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/70 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-[#C9AA72]/40">
                                {tiles.men.symbol}
                              </span>
                            </div>

                            {/* Bottom Identity & Call to Action */}
                            <div className="relative z-10 p-5 sm:p-6 w-full">
                              <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-1 truncate">
                                {tiles.men.tagline}
                              </span>
                              <h2 className="font-serif text-3xl sm:text-4xl text-white font-medium leading-tight drop-shadow-sm group-hover:text-[#F5EFE6] transition-colors">
                                MEN
                              </h2>
                              <p className="font-sans text-xs text-stone-300 mt-2 line-clamp-2 leading-relaxed opacity-90">
                                {tiles.men.description}
                              </p>

                              <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-xs text-stone-200 font-sans">
                                <span className="text-stone-200 group-hover:text-white font-medium uppercase tracking-wider text-[11px]">
                                  {tiles.men.buttonText}
                                </span>
                                <span className="opacity-80 group-hover:opacity-100 group-hover:translate-x-1.5 transition-all text-[#C9AA72] font-bold text-sm">
                                  →
                                </span>
                              </div>
                            </div>
                          </button>

                          {/* 2. WOMEN GRAPHICAL CARD */}
                          <button
                            type="button"
                            onClick={() => handleSelectAccessoryGender('women')}
                            className="group relative overflow-hidden rounded-xs border text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] bg-[#181213] shadow-md hover:shadow-2xl border-stone-200 hover:border-[#C9AA72]"
                          >
                            <img
                              src={tiles.women.image}
                              alt={tiles.women.fullTitle}
                              className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                            />
                            {/* Editorial Vignette & Luxury Gradients */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15 pointer-events-none" />
                            <div className="absolute inset-0 bg-[#B91C1C]/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                            {/* Top Badges */}
                            <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
                              <span className="text-[10px] font-mono font-medium text-white/90 bg-black/70 backdrop-blur-xs px-2.5 py-0.5 rounded-xs border border-white/10">
                                02 / WOMEN
                              </span>
                              <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/70 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-[#C9AA72]/40">
                                {tiles.women.symbol}
                              </span>
                            </div>

                            {/* Bottom Identity & Call to Action */}
                            <div className="relative z-10 p-5 sm:p-6 w-full">
                              <span className="text-[10px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-1 truncate">
                                {tiles.women.tagline}
                              </span>
                              <h2 className="font-serif text-3xl sm:text-4xl text-white font-medium leading-tight drop-shadow-sm group-hover:text-[#F5EFE6] transition-colors">
                                WOMEN
                              </h2>
                              <p className="font-sans text-xs text-stone-300 mt-2 line-clamp-2 leading-relaxed opacity-90">
                                {tiles.women.description}
                              </p>

                              <div className="mt-4 pt-3 border-t border-white/20 flex items-center justify-between text-xs text-stone-200 font-sans">
                                <span className="text-stone-200 group-hover:text-white font-medium uppercase tracking-wider text-[11px]">
                                  {tiles.women.buttonText}
                                </span>
                                <span className="opacity-80 group-hover:opacity-100 group-hover:translate-x-1.5 transition-all text-[#C9AA72] font-bold text-sm">
                                  →
                                </span>
                              </div>
                            </div>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                /* SCREEN 3: Selected Gender's Collection Page (e.g. Accessories → Jewelry → Men) */
                <div className="mt-4 max-w-5xl mx-auto text-left">
                  {/* Breadcrumbs & Back Navigation */}
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#211C1D]/10">
                    <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
                      <button
                        onClick={() => navigate('home')}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        Home
                      </button>
                      <span>/</span>
                      <button
                        onClick={handleClearAccessoryCategory}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                      >
                        Other Accessories
                      </button>
                      <span>/</span>
                      <button
                        onClick={() => handleSelectAccessoryGender(null)}
                        className="hover:text-[#B91C1C] transition-colors cursor-pointer font-medium"
                      >
                        {accessoryCategoryFilter}
                      </button>
                      <span>/</span>
                      <span className="text-[#B91C1C] font-semibold capitalize">
                        {accessoryGenderFilter}
                      </span>
                    </nav>

                    <button
                      onClick={() => handleSelectAccessoryGender(null)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Back to {accessoryCategoryFilter} (Men / Women)</span>
                    </button>
                  </div>

                  {/* Sophisticated Category Banner Card */}
                  {(() => {
                    const tiles = getAccessoryGenderTiles(accessoryCategoryFilter);
                    const selectedTile = accessoryGenderFilter === 'men' ? tiles.men : tiles.women;
                    const otherGender = accessoryGenderFilter === 'men' ? 'women' : 'men';
                    const catIdx = activeAccessoryItems.findIndex(
                      (c) => c.name.toLowerCase() === accessoryCategoryFilter.toLowerCase()
                    );

                    return (
                      <div className="relative overflow-hidden rounded-xs border border-[#C9AA72]/40 shadow-xl bg-[#171213] mb-6">
                        {selectedTile.image && (
                          <img
                            src={selectedTile.image}
                            alt={selectedTile.fullTitle}
                            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 filter brightness-90"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/80 to-black/50 pointer-events-none" />
                        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9AA72]/60 to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#B91C1C]/40 to-transparent" />

                        <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-3xl">
                          {/* Overline badge */}
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-[10px] font-mono tracking-widest text-[#E8DCC4] bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-[#C9AA72]/40 uppercase">
                              {accessoryGenderFilter} · 0{catIdx >= 0 ? (catIdx + 1 < 10 ? '0' + (catIdx + 1) : catIdx + 1) : '01'} / 10
                            </span>
                            <span className="w-6 h-[1px] bg-[#C9AA72]" />
                            <span className="text-[10px] sm:text-xs uppercase tracking-[0.25em] text-[#C9AA72] font-semibold">
                              {selectedTile.tagline}
                            </span>
                          </div>

                          {/* Category Name */}
                          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-white font-medium tracking-wide drop-shadow-sm leading-tight uppercase">
                            {selectedTile.fullTitle}
                          </h1>

                          {/* Category Description */}
                          <p className="font-sans text-xs sm:text-sm text-stone-300 max-w-xl leading-relaxed mt-3">
                            {selectedTile.description}
                          </p>

                          {/* Switch to Other Gender Quick Link */}
                          <div className="mt-5 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleSelectAccessoryGender(otherGender)}
                              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xs bg-white/10 hover:bg-white/20 text-[#E8DCC4] hover:text-white border border-white/20 text-xs font-sans uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                            >
                              <span>Switch to {otherGender === 'men' ? 'Men’s' : 'Women’s'} {accessoryCategoryFilter}</span>
                              <span>⇄</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectAccessoryGender(null)}
                              className="text-xs text-stone-400 hover:text-white font-sans underline cursor-pointer"
                            >
                              View Men & Women Cards
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Quick 10-Category Switcher Horizontal Pill Bar */}
                  <div className="pt-2 pb-1">
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                      <span className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold whitespace-nowrap mr-1 hidden sm:inline">
                        Accessories Edits:
                      </span>
                      <button
                        type="button"
                        onClick={handleClearAccessoryCategory}
                        className="px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C] transition-all cursor-pointer"
                      >
                        <span>All Accessories</span>
                      </button>
                      {activeAccessoryItems.map((cat, idx) => {
                        const isActive = accessoryCategoryFilter.toLowerCase() === cat.name.toLowerCase();
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleSelectAccessoryCategory(cat.name)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                              isActive
                                ? 'bg-[#B91C1C] text-white shadow-xs ring-2 ring-[#C9AA72]/50 font-semibold'
                                : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                            }`}
                          >
                            <span className="text-[10px] opacity-75 font-mono">
                              {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                            </span>
                            <span>{cat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )
            ) : (
              /* SCREEN 1: Accessories Official 10 Categories Section (Hub View matching Men's page) */
              <div className="mt-8 max-w-6xl mx-auto">
                <div className="text-center mb-6">
                  <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-1">
                    OFFICIAL ACCESSORIES EDITS
                  </span>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium tracking-wide">
                    Explore by Category
                  </h2>
                  <p className="text-xs text-stone-600 max-w-lg mx-auto mt-1 font-sans">
                    Select any accessory category below to view its Men & Women collections.
                  </p>
                </div>

                {/* 10 Category Cards Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
                  {activeAccessoryItems.map((cat, idx) => {
                    const activeImageUrl = resolveSubcategoryRepresentativeImage('accessories', cat.id, subcategoryResolverSources);
                    const hasImage = Boolean(activeImageUrl && activeImageUrl.trim() !== '');

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelectAccessoryCategory(cat.name)}
                        className="group relative overflow-hidden rounded-xs border text-left transition-all duration-500 cursor-pointer flex flex-col justify-end aspect-[4/5] sm:aspect-[3/4] bg-[#181213] shadow-xs hover:shadow-xl border-stone-200 hover:border-[#C9AA72]"
                      >
                        {/* Category Background Image */}
                        {hasImage ? (
                          <img
                            src={activeImageUrl}
                            alt={cat.name}
                            className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-[#251A1C] flex items-center justify-center">
                            <span className="font-serif text-3xl text-[#C9AA72] font-semibold">{cat.symbol}</span>
                          </div>
                        )}

                        {/* Editorial Vignette & Gradients for High Readability */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15 pointer-events-none" />
                        <div className="absolute inset-0 bg-[#B91C1C]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                        {/* Top Badges: Sequence & Symbol */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
                          <span className="text-[10px] font-mono font-medium text-white/80 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-xs border border-white/10">
                            {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                          </span>
                          <span className="text-[9px] font-mono tracking-wider text-[#E8DCC4] bg-black/60 backdrop-blur-xs px-1.5 py-0.5 rounded-xs border border-[#C9AA72]/30">
                            {cat.symbol}
                          </span>
                        </div>

                        {/* Bottom Typography & Category Identity */}
                        <div className="relative z-10 p-3.5 sm:p-5 w-full">
                          <span className="text-[9px] sm:text-[11px] font-sans uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-0.5 truncate">
                            {cat.tagline}
                          </span>
                          <h3 className="font-serif text-base sm:text-xl lg:text-2xl font-medium text-white leading-snug drop-shadow-xs group-hover:text-[#F5EFE6] transition-colors">
                            {cat.name}
                          </h3>

                          <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] sm:text-xs text-stone-300 font-sans">
                            <span className="text-stone-300 group-hover:text-white font-medium">
                              View Men & Women
                            </span>
                            <span className="opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                              →
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          ) : (
            /* Quick Subcategories horizontal strip for other departments */
            subcategories.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setFilters((prev) => ({ ...prev, subcategory: null }))}
                  className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-medium transition-colors ${
                    filters.subcategory === null
                      ? 'bg-[#B91C1C] text-white shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-400'
                  }`}
                >
                  All {activeCategory || 'Items'}
                </button>
                {subcategories.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setFilters((prev) => ({ ...prev, subcategory: sub }))}
                    className={`px-3.5 py-1.5 text-xs uppercase tracking-wider font-medium transition-colors ${
                      filters.subcategory === sub
                        ? 'bg-[#B91C1C] text-white shadow-xs'
                        : 'bg-white border border-stone-200 text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {/* Main Filter & Grid Container - Hidden on top-level landing hubs until a subcategory is selected (Hair Care renders its purchasable product grid inside its dedicated subcategory layout above) */}
      {!(activeCategory === 'men' && !menCategoryFilter) &&
        !(activeCategory === 'western-wear' && !westernCategoryFilter) &&
        !(activeCategory === 'kids' && !kidsCategoryFilter) &&
        activeCategory !== 'herbal-oil' &&
        !(activeCategory === 'accessories' && !accessoryCategoryFilter) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
          {/* Top Control Bar: Active filters, result count & Sorting */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-[#211C1D]/10 gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Mobile Filter Toggle (only for categories with a sidebar) */}
              {activeCategory !== 'women' && activeCategory !== 'men' && activeCategory !== 'kids' && activeCategory !== 'accessories' && activeCategory !== 'western-wear' && (
                <button
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden flex items-center gap-2 py-2 px-3 bg-white border border-[#211C1D]/20 text-xs uppercase tracking-wider font-medium text-[#211C1D]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span>Filters ({hasActiveFilters ? 'Active' : 'All'})</span>
                </button>
              )}

              <span className="text-xs text-stone-500 font-sans">
                Showing <strong className="text-[#211C1D]">{sortedProducts.length}</strong> styles
                {activeCategory === 'women' && womenCategoryFilter === 'bottom' && bottomSubcategoryFilter && (
                  <> in <strong className="text-[#B91C1C] capitalize">{WOMEN_BOTTOM_SUBCATEGORIES.find((s) => s.id === bottomSubcategoryFilter)?.name || bottomSubcategoryFilter}</strong></>
                )}
                {activeCategory === 'men' && menCategoryFilter && (
                  <> in <strong className="text-[#B91C1C]">{menCategoryFilter}</strong></>
                )}
                {activeCategory === 'western-wear' && westernCategoryFilter && (
                  <> in <strong className="text-[#B91C1C]">{westernCategoryFilter}</strong></>
                )}
                {activeCategory === 'kids' && kidsCategoryFilter && (
                  <> in <strong className="text-[#B91C1C]">{kidsCategoryFilter}</strong></>
                )}
                {activeCategory === 'accessories' && (
                  accessoryCategoryFilter ? (
                    <> in <strong className="text-[#B91C1C]">{accessoryCategoryFilter}</strong>{accessoryGenderFilter ? <> · <strong className="text-[#B91C1C] capitalize">{accessoryGenderFilter}</strong></> : null}</>
                  ) : (
                    <> in <strong className="text-[#B91C1C]">Other Accessories</strong>{accessoryGenderFilter ? <> · <strong className="text-[#B91C1C] capitalize">{accessoryGenderFilter}</strong></> : null}</>
                  )
                )}
              </span>

              {/* Active Women's Category Badge */}
              {womenCategoryFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#211C1D]/10 border border-[#211C1D]/20 text-[#211C1D] text-xs font-medium rounded-full">
                  <span>Category: {WOMEN_CATEGORIES.find((c) => c.id === womenCategoryFilter)?.name}</span>
                  {bottomSubcategoryFilter && (
                    <>
                      <span className="text-stone-400">/</span>
                      <span className="text-[#B91C1C] font-semibold">{WOMEN_BOTTOM_SUBCATEGORIES.find((s) => s.id === bottomSubcategoryFilter)?.name || bottomSubcategoryFilter}</span>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setWomenCategoryFilter(null);
                      setBottomSubcategoryFilter(null);
                    }}
                    className="hover:text-[#B91C1C] p-0.5 rounded-full hover:bg-stone-200 transition-colors cursor-pointer"
                    aria-label="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Men's Category Badge */}
              {menCategoryFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#211C1D]/10 border border-[#211C1D]/20 text-[#211C1D] text-xs font-medium rounded-full">
                  <span>Category: {menCategoryFilter}</span>
                  <button
                    onClick={handleClearMenCategory}
                    className="hover:text-[#B91C1C] p-0.5 rounded-full hover:bg-stone-200 transition-colors"
                    aria-label="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Western Wear Category Badge */}
              {westernCategoryFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#211C1D]/10 border border-[#211C1D]/20 text-[#211C1D] text-xs font-medium rounded-full">
                  <span>Category: {westernCategoryFilter}</span>
                  <button
                    onClick={handleClearWesternCategory}
                    className="hover:text-[#B91C1C] p-0.5 rounded-full hover:bg-stone-200 transition-colors cursor-pointer"
                    aria-label="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Kids Category Badge */}
              {kidsCategoryFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#211C1D]/10 border border-[#211C1D]/20 text-[#211C1D] text-xs font-medium rounded-full">
                  <span>Category: {kidsCategoryFilter}</span>
                  <button
                    onClick={handleClearKidsCategory}
                    className="hover:text-[#B91C1C] p-0.5 rounded-full hover:bg-stone-200 transition-colors cursor-pointer"
                    aria-label="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Hair Care Category Badge */}
              {hairCareCategoryFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#211C1D]/10 border border-[#211C1D]/20 text-[#211C1D] text-xs font-medium rounded-full">
                  <span>Category: {hairCareCategoryFilter}</span>
                  <button
                    onClick={handleClearHairCareCategory}
                    className="hover:text-[#B91C1C] p-0.5 rounded-full hover:bg-stone-200 transition-colors cursor-pointer"
                    aria-label="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Accessories Category Badge */}
              {accessoryCategoryFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#211C1D]/10 border border-[#211C1D]/20 text-[#211C1D] text-xs font-medium rounded-full">
                  <span>Category: {accessoryCategoryFilter}</span>
                  <button
                    onClick={handleClearAccessoryCategory}
                    className="hover:text-[#B91C1C] p-0.5 rounded-full hover:bg-stone-200 transition-colors cursor-pointer"
                    aria-label="Remove category filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Accessories Gender Sub-Category Badge */}
              {activeCategory === 'accessories' && accessoryGenderFilter && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#B91C1C]/10 border border-[#B91C1C]/30 text-[#B91C1C] text-xs font-medium rounded-full">
                  <span className="capitalize">Sub-Category: {accessoryGenderFilter}</span>
                  <button
                    onClick={() => handleSelectAccessoryGender(null)}
                    className="hover:text-[#7F1D1D] p-0.5 rounded-full hover:bg-[#B91C1C]/20 transition-colors cursor-pointer"
                    aria-label="Remove gender filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {/* Active Fabric Badge */}
              {filters.fabric && womenCategoryFilter !== 'bottom' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#B91C1C]/10 border border-[#B91C1C]/30 text-[#B91C1C] text-xs font-medium rounded-full">
                  <span>Fabric: {filters.fabric}</span>
                  <button
                    onClick={() => setFilters((prev) => ({ ...prev, fabric: null }))}
                    className="hover:text-[#7F1D1D] p-0.5 rounded-full hover:bg-[#B91C1C]/20 transition-colors cursor-pointer"
                    aria-label="Remove fabric filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {hasActiveFilters && (
                <button
                  onClick={() => {
                    resetFilters();
                    setWomenCategoryFilter(null);
                    handleClearMenCategory();
                    handleClearKidsCategory();
                    handleClearHairCareCategory();
                    handleClearAccessoryCategory();
                    setAccessoryGenderFilter(null);
                  }}
                  className="text-xs text-[#B91C1C] hover:underline flex items-center gap-1 font-medium ml-2 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

          {/* Controls: Fabric Filter Dropdown (in Women's Ready to Wear) & Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Fabric Dropdown */}
            {(activeCategory === 'women' || (!activeCategory && filters.category === 'women')) && womenCategoryFilter !== 'bottom' && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-stone-500 font-sans hidden sm:inline">Fabric:</span>
                <div className="relative">
                  <select
                    value={filters.fabric || ''}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        fabric: e.target.value ? e.target.value : null,
                      }))
                    }
                    className="py-2 pl-3 pr-8 bg-white border border-[#211C1D]/20 text-xs font-medium text-[#211C1D] focus:outline-none focus:border-[#B91C1C] appearance-none"
                  >
                    <option value="">All Fabrics ({WOMEN_FABRIC_OPTIONS.length})</option>
                    {WOMEN_FABRIC_OPTIONS.map((fab) => (
                      <option key={fab} value={fab}>
                        {fab}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            )}

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-500 font-sans hidden sm:inline">Sort by:</span>
              <div className="relative">
                <select
                  value={filters.sortBy}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sortBy: e.target.value as FilterState['sortBy'],
                    }))
                  }
                  className="py-2 pl-3 pr-8 bg-white border border-[#211C1D]/20 text-xs font-medium text-[#211C1D] focus:outline-none focus:border-[#B91C1C] appearance-none"
                >
                  <option value="featured">Featured Pret</option>
                  <option value="newest">New Arrivals</option>
                  <option value="bestseller">Customer Favorites</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Compare Button in Category Toolbar */}
            <button
              type="button"
              onClick={() => setIsCompareModalOpen(true)}
              className={`py-2 px-3 sm:px-3.5 border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                compareProductIds.length > 0
                  ? 'bg-[#211C1D] text-white border-[#211C1D] shadow-xs'
                  : 'bg-white text-stone-700 border-[#211C1D]/20 hover:border-[#211C1D]'
              }`}
              title="Compare up to 3 selected items side-by-side"
            >
              <ArrowLeftRight className={`w-3.5 h-3.5 ${compareProductIds.length > 0 ? 'text-[#C9AA72]' : 'text-stone-500'}`} />
              <span>Compare</span>
              {compareProductIds.length > 0 && (
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 bg-[#B91C1C] text-white rounded-full">
                  {compareProductIds.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Content Layout: Full Width for Women’s, Men’s, Western, Kids, and Accessories, Sidebar Layout for other categories */}
        {activeCategory === 'women' || activeCategory === 'men' || activeCategory === 'western-wear' || activeCategory === 'kids' || activeCategory === 'accessories' ? (
          /* Full-width product layout with generous whitespace and 4-column desktop grid */
          <div className="pt-8">
            <main className="w-full">
              {sortedProducts.length === 0 ? (
                activeCategory === 'western-wear' && westernCategoryFilter ? (
                  <div className="py-16 sm:py-24 px-4 text-center max-w-lg mx-auto bg-[#F5EFE6]/40 border border-[#C9AA72]/30 p-8 sm:p-12 my-4 shadow-xs">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full border border-[#C9AA72] flex items-center justify-center bg-white shadow-2xs">
                      <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-[#B91C1C]" />
                    </div>
                    <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-2">
                      {westernCategoryFilter}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-4xl text-[#211C1D] font-medium mb-3">
                      Coming Soon
                    </h2>
                    <p className="font-serif italic text-sm sm:text-base text-stone-600 mb-6 leading-relaxed">
                      New styles are arriving soon. Stay connected with ROSHI’S.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Thank you! You are on the priority list for new arrivals in ' + westernCategoryFilter + '.', 'success')
                        }
                        className="w-full sm:w-auto px-6 py-3 bg-[#B91C1C] text-white text-xs uppercase tracking-widest font-semibold hover:bg-[#7F1D1D] transition-colors shadow-xs cursor-pointer"
                      >
                        Stay Tuned
                      </button>
                      <button
                        type="button"
                        onClick={handleClearWesternCategory}
                        className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                      >
                        View All Categories
                      </button>
                    </div>
                  </div>
                ) : activeCategory === 'men' && menCategoryFilter ? (
                  <div className="py-16 sm:py-24 px-4 text-center max-w-lg mx-auto bg-[#F5EFE6]/40 border border-[#C9AA72]/30 p-8 sm:p-12 my-4 shadow-xs">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full border border-[#C9AA72] flex items-center justify-center bg-white shadow-2xs">
                      <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-[#B91C1C]" />
                    </div>
                    <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-2">
                      {menCategoryFilter}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-4xl text-[#211C1D] font-medium mb-3">
                      Coming Soon
                    </h2>
                    <p className="font-serif italic text-sm sm:text-base text-stone-600 mb-6 leading-relaxed">
                      New styles are arriving soon. Stay connected with ROSHI’S.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Thank you! You are on the priority list for new arrivals in ' + menCategoryFilter + '.', 'success')
                        }
                        className="w-full sm:w-auto px-6 py-3 bg-[#B91C1C] text-white text-xs uppercase tracking-widest font-semibold hover:bg-[#7F1D1D] transition-colors shadow-xs cursor-pointer"
                      >
                        Stay Tuned
                      </button>
                      <button
                        type="button"
                        onClick={handleClearMenCategory}
                        className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                      >
                        View All Categories
                      </button>
                    </div>
                  </div>
                ) : activeCategory === 'kids' && kidsCategoryFilter ? (
                  <div className="py-16 sm:py-24 px-4 text-center max-w-lg mx-auto bg-[#F5EFE6]/40 border border-[#C9AA72]/30 p-8 sm:p-12 my-4 shadow-xs">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full border border-[#C9AA72] flex items-center justify-center bg-white shadow-2xs">
                      <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-[#B91C1C]" />
                    </div>
                    <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-2">
                      {kidsCategoryFilter}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-4xl text-[#211C1D] font-medium mb-3">
                      COMING SOON
                    </h2>
                    <p className="font-serif italic text-sm sm:text-base text-stone-600 mb-6 leading-relaxed">
                      New styles are arriving soon. Stay connected with ROSHI’S.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Thank you! You are on the priority list for new arrivals in ' + kidsCategoryFilter + '.', 'success')
                        }
                        className="w-full sm:w-auto px-6 py-3 bg-[#B91C1C] text-white text-xs uppercase tracking-widest font-semibold hover:bg-[#7F1D1D] transition-colors shadow-xs cursor-pointer"
                      >
                        Stay Tuned
                      </button>
                      <button
                        type="button"
                        onClick={handleClearKidsCategory}
                        className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                      >
                        All Kids Categories
                      </button>
                    </div>
                  </div>
                ) : activeCategory === 'accessories' && accessoryCategoryFilter ? (
                  <div className="py-16 sm:py-24 px-4 text-center max-w-lg mx-auto bg-[#F5EFE6]/40 border border-[#C9AA72]/30 p-8 sm:p-12 my-4 shadow-xs">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full border border-[#C9AA72] flex items-center justify-center bg-white shadow-2xs">
                      <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-[#B91C1C]" />
                    </div>
                    <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-2">
                      {accessoryCategoryFilter} {accessoryGenderFilter ? `· ${accessoryGenderFilter.toUpperCase()}` : ''}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-4xl text-[#211C1D] font-medium mb-3">
                      Coming Soon
                    </h2>
                    <p className="font-serif italic text-sm sm:text-base text-stone-600 mb-6 leading-relaxed">
                      New luxury styles for {accessoryGenderFilter === 'men' ? "Men" : accessoryGenderFilter === 'women' ? "Women" : "this collection"} are arriving soon. Stay connected with ROSHI’S.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Thank you! You are on the priority list for new arrivals in ' + accessoryCategoryFilter + '.', 'success')
                        }
                        className="w-full sm:w-auto px-6 py-3 bg-[#B91C1C] text-white text-xs uppercase tracking-widest font-semibold hover:bg-[#7F1D1D] transition-colors shadow-xs cursor-pointer"
                      >
                        Stay Tuned
                      </button>
                      {accessoryGenderFilter && (
                        <button
                          type="button"
                          onClick={() => handleSelectAccessoryGender(null)}
                          className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                        >
                          View Men & Women Cards
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleClearAccessoryCategory}
                        className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                      >
                        All Accessories Categories
                      </button>
                    </div>
                  </div>
                ) : activeCategory === 'women' && (womenCategoryFilter === 'inner-wear' || womenCategoryFilter === 'innerwear') ? (
                  <div className="py-16 sm:py-24 px-4 text-center max-w-lg mx-auto bg-[#F5EFE6]/40 border border-[#C9AA72]/30 p-8 sm:p-12 my-4 shadow-xs">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full border border-[#C9AA72] flex items-center justify-center bg-white shadow-2xs">
                      <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-[#B91C1C]" />
                    </div>
                    <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-2">
                      Women’s Inner Wear
                    </span>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium mb-3">
                      No products available in this category yet.
                    </h2>
                    <p className="font-serif italic text-sm sm:text-base text-stone-600 mb-6 leading-relaxed">
                      Check back soon for new arrivals in our Women’s Innerwear collection.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Thank you! You are on the priority list for new arrivals in Innerwear.', 'success')
                        }
                        className="w-full sm:w-auto px-6 py-3 bg-[#B91C1C] text-white text-xs uppercase tracking-widest font-semibold hover:bg-[#7F1D1D] transition-colors shadow-xs cursor-pointer"
                      >
                        Stay Tuned
                      </button>
                      <button
                        type="button"
                        onClick={handleClearWomenCategory}
                        className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                      >
                        All Women’s Categories
                      </button>
                    </div>
                  </div>
                ) : activeCategory === 'women' && womenCategoryFilter ? (
                  <div className="py-16 sm:py-24 px-4 text-center max-w-lg mx-auto bg-[#F5EFE6]/40 border border-[#C9AA72]/30 p-8 sm:p-12 my-4 shadow-xs">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-5 rounded-full border border-[#C9AA72] flex items-center justify-center bg-white shadow-2xs">
                      <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-[#B91C1C]" />
                    </div>
                    <span className="text-[11px] font-sans font-semibold tracking-[0.25em] text-[#B91C1C] uppercase block mb-2">
                      {WOMEN_CATEGORIES.find((c) => c.id === womenCategoryFilter)?.name || womenCategoryFilter}
                    </span>
                    <h2 className="font-serif text-2xl sm:text-4xl text-[#211C1D] font-medium mb-3">
                      Coming Soon
                    </h2>
                    <p className="font-serif italic text-sm sm:text-base text-stone-600 mb-6 leading-relaxed">
                      New styles are arriving soon. Stay connected with ROSHI’S.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          showToast('Thank you! You are on the priority list for new arrivals.', 'success')
                        }
                        className="w-full sm:w-auto px-6 py-3 bg-[#B91C1C] text-white text-xs uppercase tracking-widest font-semibold hover:bg-[#7F1D1D] transition-colors shadow-xs cursor-pointer"
                      >
                        Stay Tuned
                      </button>
                      <button
                        type="button"
                        onClick={handleClearWomenCategory}
                        className="w-full sm:w-auto px-6 py-3 bg-white border border-[#211C1D]/20 text-[#211C1D] text-xs uppercase tracking-widest font-semibold hover:border-black transition-colors cursor-pointer"
                      >
                        All Women’s Categories
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-20 bg-[#F5EFE6]/50 border border-[#211C1D]/10 p-8">
                    <h3 className="font-serif text-2xl text-[#211C1D] mb-2">No matching styles found</h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto mb-6">
                      We could not find any garments matching your current filter selections. Try relaxing your filters.
                    </p>
                    <button
                      onClick={() => {
                        resetFilters();
                        setWomenCategoryFilter(null);
                        setMenCategoryFilter(null);
                        setKidsCategoryFilter(null);
                        setHairCareCategoryFilter(null);
                      }}
                      className="py-2.5 px-6 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold hover:bg-[#7F1D1D] transition-colors cursor-pointer"
                    >
                      Clear All Filters
                    </button>
                  </div>
                )
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 sm:gap-8">
                  {sortedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </main>
          </div>
        ) : (
          /* Other Categories Layout: Left Sidebar Filters + Right Product Grid */
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-8">
            {/* Desktop Left Sidebar Filter Controls */}
            <aside className="hidden lg:block space-y-8 pr-4 border-r border-[#211C1D]/10">
              {/* Category selection if not forced */}
              {!forcedCategory && (
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold mb-3">
                    Department
                  </h4>
                  <div className="space-y-1 text-xs">
                    {[
                      { key: 'all', label: 'All Departments' },
                      { key: 'men', label: 'Men’s Essentials' },
                      { key: 'women', label: 'Women’s Pret' },
                      { key: 'western-wear', label: 'Western Wear' },
                      { key: 'kids', label: 'Kids Collection' },
                      { key: 'herbal-oil', label: 'Herbal Essence Oil' },
                      { key: 'accessories', label: 'Other Accessories' },
                    ].map((dept) => (
                      <button
                        key={dept.key}
                        onClick={() => {
                          if (dept.key === 'accessories') {
                            navigate('accessories', undefined, 'accessories');
                          } else if (dept.key === 'men') {
                            navigate('men', undefined, 'men');
                          } else if (dept.key === 'women') {
                            navigate('women', undefined, 'women');
                          } else if (dept.key === 'western-wear') {
                            navigate('western-wear', undefined, 'western-wear');
                          } else if (dept.key === 'kids') {
                            navigate('kids', undefined, 'kids');
                          } else if (dept.key === 'herbal-oil') {
                            navigate('herbal-oil', undefined, 'herbal-oil');
                          } else {
                            setFilters((prev) => ({
                              ...prev,
                              category: 'all',
                              subcategory: null,
                            }));
                          }
                        }}
                        className={`block w-full text-left py-1 transition-colors ${
                          filters.category === dept.key
                            ? 'text-[#B91C1C] font-semibold'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {dept.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Fabric Filter (for all/other departments) */}
              <div className="border-b border-[#211C1D]/10 pb-6">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold flex items-center gap-1.5">
                    <span>Fabric</span>
                    {filters.fabric && (
                      <span className="text-[10px] bg-[#B91C1C] text-white px-1.5 py-0.2 rounded-full font-mono font-normal">
                        1
                      </span>
                    )}
                  </h4>
                  {filters.fabric && (
                    <button
                      onClick={() => setFilters((prev) => ({ ...prev, fabric: null }))}
                      className="text-[11px] text-[#B91C1C] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="space-y-1 max-h-64 overflow-y-auto pr-1 text-xs">
                  <button
                    onClick={() => setFilters((prev) => ({ ...prev, fabric: null }))}
                    className={`block w-full text-left py-1.5 px-2 rounded transition-colors ${
                      filters.fabric === null
                        ? 'text-[#B91C1C] font-semibold bg-[#B91C1C]/5'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    All Fabrics ({WOMEN_FABRIC_OPTIONS.length})
                  </button>
                  {WOMEN_FABRIC_OPTIONS.map((fab) => {
                    const isSelected = filters.fabric === fab;
                    return (
                      <button
                        key={fab}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            fabric: prev.fabric === fab ? null : fab,
                          }))
                        }
                        className={`w-full flex items-center justify-between py-1.5 px-2 rounded transition-colors ${
                          isSelected
                            ? 'bg-[#B91C1C] text-white font-medium shadow-2xs'
                            : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                        }`}
                      >
                        <span>{fab}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Collection Filter */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold mb-3">
                  Collection
                </h4>
                <div className="space-y-1 text-xs">
                  <button
                    onClick={() => setFilters((prev) => ({ ...prev, collection: null }))}
                    className={`block w-full text-left py-1 transition-colors ${
                      filters.collection === null
                        ? 'text-[#B91C1C] font-semibold'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    All Collections
                  </button>
                  {collections.map((col) => (
                    <button
                      key={col.id}
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          collection: filters.collection === col.title ? null : col.title,
                        }))
                      }
                      className={`block w-full text-left py-1 transition-colors ${
                        filters.collection === col.title
                          ? 'text-[#B91C1C] font-semibold'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {col.title}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sizes */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold mb-3">
                  Size
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {availableSizes.map((size) => {
                    const isSelected = filters.sizes.includes(size);
                    return (
                      <button
                        key={size}
                        onClick={() => toggleSizeFilter(size)}
                        className={`px-2.5 py-1 text-xs font-mono font-medium border transition-colors ${
                          isSelected
                            ? 'bg-[#B91C1C] border-[#B91C1C] text-white'
                            : 'bg-white border-stone-300 text-stone-700 hover:border-stone-400'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Color Palette */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold mb-3">
                  Color
                </h4>
                <div className="flex flex-wrap gap-2">
                  {availableColors.map((color) => {
                    const isSelected = filters.colors.includes(color.name);
                    return (
                      <button
                        key={color.name}
                        onClick={() => toggleColorFilter(color.name)}
                        className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                          isSelected ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/30' : 'border-stone-300'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={color.name}
                        aria-label={color.name}
                      >
                        {isSelected && (
                          <Check
                            className={`w-3 h-3 ${
                              color.hex.toLowerCase() === '#fcfaf7' || color.hex.toLowerCase() === '#f5efe6'
                                ? 'text-[#211C1D]'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Filter */}
              <div>
                <h4 className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold mb-3">
                  Price (PKR)
                </h4>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="2000"
                    max="20000"
                    step="500"
                    value={filters.maxPrice}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, maxPrice: Number(e.target.value) }))
                    }
                    className="w-full accent-[#B91C1C]"
                  />
                  <div className="flex justify-between text-xs text-stone-600 font-mono">
                    <span>PKR {filters.minPrice.toLocaleString()}</span>
                    <span>PKR {filters.maxPrice.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Availability */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-[#211C1D]">
                  <input
                    type="checkbox"
                    checked={filters.availability === 'in_stock'}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        availability: e.target.checked ? 'in_stock' : 'all',
                      }))
                    }
                    className="rounded border-stone-300 text-[#B91C1C] focus:ring-[#B91C1C]"
                  />
                  <span>In Stock items only</span>
                </label>
              </div>
            </aside>

            {/* Right Product Grid */}
            <main className="lg:col-span-3">
              {sortedProducts.length === 0 ? (
                <div className="text-center py-20 bg-[#F5EFE6]/50 border border-[#211C1D]/10 p-8">
                  <h3 className="font-serif text-2xl text-[#211C1D] mb-2">No matching styles found</h3>
                  <p className="text-xs text-stone-500 max-w-sm mx-auto mb-6">
                    We could not find any garments matching your current filter selections. Try relaxing your filters.
                  </p>
                  <button
                    onClick={() => {
                      resetFilters();
                      setWomenCategoryFilter(null);
                      setMenCategoryFilter(null);
                    }}
                    className="py-2.5 px-6 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold hover:bg-[#7F1D1D] transition-colors"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
                  {sortedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </main>
          </div>
        )}
      </div>
      )}

      {/* Mobile Filters Slide-over */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-[#FCFAF7] h-full shadow-2xl p-6 overflow-y-auto z-10 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-[#211C1D]/10 mb-6">
              <h3 className="font-serif text-lg text-[#211C1D] font-medium">Filter Catalog</h3>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 text-stone-500 hover:text-stone-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Filters Content */}
            <div className="space-y-6 flex-1">
              <div>
                <h4 className="text-xs uppercase tracking-wider font-semibold mb-2">Department</h4>
                <div className="space-y-1 text-xs">
                  {['all', 'women', 'men', 'kids'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          category: cat as ProductCategory | 'all',
                        }))
                      }
                      className={`block w-full text-left py-1 capitalize ${
                        filters.category === cat ? 'text-[#B91C1C] font-bold' : 'text-stone-600'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Fabric Filter */}
              {(activeCategory === 'women' || (!activeCategory && filters.category === 'women') || filters.category === 'all') && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs uppercase tracking-wider font-semibold">Fabric</h4>
                    {filters.fabric && (
                      <button
                        onClick={() => setFilters((prev) => ({ ...prev, fabric: null }))}
                        className="text-[11px] text-[#B91C1C] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-1 text-xs">
                    <button
                      onClick={() => setFilters((prev) => ({ ...prev, fabric: null }))}
                      className={`block w-full text-left py-1.5 px-2 rounded ${
                        filters.fabric === null
                          ? 'text-[#B91C1C] font-bold bg-[#B91C1C]/5'
                          : 'text-stone-600'
                      }`}
                    >
                      All Fabrics ({WOMEN_FABRIC_OPTIONS.length})
                    </button>
                    {WOMEN_FABRIC_OPTIONS.map((fab) => {
                      const isSelected = filters.fabric === fab;
                      return (
                        <button
                          key={fab}
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              fabric: prev.fabric === fab ? null : fab,
                            }))
                          }
                          className={`w-full flex items-center justify-between py-1.5 px-2 rounded transition-colors ${
                            isSelected ? 'bg-[#B91C1C] text-white font-medium' : 'text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          <span>{fab}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-xs uppercase tracking-wider font-semibold mb-2">Max Price</h4>
                <input
                  type="range"
                  min="2000"
                  max="20000"
                  step="500"
                  value={filters.maxPrice}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, maxPrice: Number(e.target.value) }))
                  }
                  className="w-full accent-[#B91C1C]"
                />
                <span className="text-xs font-mono text-stone-600 block mt-1">
                  Up to PKR {filters.maxPrice.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#211C1D]/10 flex gap-2">
              <button
                onClick={() => {
                  resetFilters();
                  setMobileFilterOpen(false);
                }}
                className="w-1/2 py-2.5 border border-stone-300 text-xs uppercase tracking-wider text-stone-700"
              >
                Reset
              </button>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-1/2 py-2.5 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hair Care Media Gallery Lightbox Modal */}
      {hairCareLightboxMedia && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs animate-in fade-in"
          onClick={() => setHairCareLightboxMedia(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] bg-[#171213] border border-[#C9AA72]/50 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-black/60">
              <span className="text-xs uppercase tracking-widest text-[#C9AA72] font-semibold">
                {hairCareLightboxMedia.title}
              </span>
              <button
                type="button"
                onClick={() => setHairCareLightboxMedia(null)}
                className="p-1 rounded-full text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close media preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto flex items-center justify-center p-4 bg-black/40">
              {hairCareLightboxMedia.type === 'video' ? (
                <video
                  src={hairCareLightboxMedia.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[75vh] w-auto max-w-full rounded-lg"
                />
              ) : (
                <img
                  src={hairCareLightboxMedia.url}
                  alt={hairCareLightboxMedia.title}
                  className="max-h-[75vh] w-auto max-w-full object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
