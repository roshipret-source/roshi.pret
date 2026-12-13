import { isLegacyOrStaleCategoryImage, resolveSubcategoryRepresentativeImage } from './categoryRepresentativeImages';

export interface WesternCategoryItem {
  id: string;
  name: string;
  tagline: string;
  image: string;
  defaultImage: string;
  symbol: string;
  defaultDescription: string;
}

export const WESTERN_EXACT_CATEGORIES = [
  'Blazers & Jackets',
  'Dresses & Jumpsuits',
  'Tops & Shirts',
  'Co-ord Sets',
  'Pants & Trousers',
  'Skirts',
] as const;

export type WesternExactCategory = typeof WESTERN_EXACT_CATEGORIES[number];

export const DEFAULT_WESTERN_CATEGORY_ITEMS: WesternCategoryItem[] = [
  // 1. Blazers & Jackets
  {
    id: 'ww-blazers-jackets',
    name: 'Blazers & Jackets',
    tagline: 'Tailored Linen & Structured Cuts',
    symbol: 'BJ',
    image: '/uploads/ww_blazers_jackets_hd_1794332238319.jpg',
    defaultImage: '/uploads/ww_blazers_jackets_hd_1794332238319.jpg',
    defaultDescription: 'Precision-tailored double-breasted and single-breasted blazers in premium linen and wool blends.',
  },

  // 2. Dresses & Jumpsuits
  {
    id: 'ww-dresses-jumpsuits',
    name: 'Dresses & Jumpsuits',
    tagline: 'Chic Midi Dresses & Flowing Silhouettes',
    symbol: 'DJ',
    image: '/uploads/ww_dresses_jumpsuits_hd_1794332239946.jpg',
    defaultImage: '/uploads/ww_dresses_jumpsuits_hd_1794332239946.jpg',
    defaultDescription: 'Effortlessly chic midi dresses, ribbed knits, slip dresses, and contemporary tailored jumpsuits.',
  },

  // 3. Tops & Shirts
  {
    id: 'ww-tops-shirts',
    name: 'Tops & Shirts',
    tagline: 'Button-Downs, Blouses & Knitwear',
    symbol: 'TS',
    image: '/uploads/ww_tops_shirts_hd_1794332239908.jpg',
    defaultImage: '/uploads/ww_tops_shirts_hd_1794332239908.jpg',
    defaultDescription: 'Crisp cotton poplin shirts, satin blouses, and relaxed ribbed knit tops for versatile everyday styling.',
  },

  // 4. Co-ord Sets
  {
    id: 'ww-co-ord-sets',
    name: 'Co-ord Sets',
    tagline: 'Monochrome & Textured Twin Sets',
    symbol: 'CS',
    image: '/uploads/ww_co_ord_sets_hd_1794332240905.jpg',
    defaultImage: '/uploads/ww_co_ord_sets_hd_1794332240905.jpg',
    defaultDescription: 'Matching tops and bottoms designed for streamlined modern elegance from desk to evening gatherings.',
  },

  // 5. Pants & Trousers
  {
    id: 'ww-pants-trousers',
    name: 'Pants & Trousers',
    tagline: 'Wide Leg, Pleated & Tailored Fits',
    symbol: 'PT',
    image: '/uploads/ww_pants_trousers_hd_1794332241289.jpg',
    defaultImage: '/uploads/ww_pants_trousers_hd_1794332241289.jpg',
    defaultDescription: 'High-waisted tailored trousers, wide-leg fluid pants, and contemporary pleated cuts.',
  },

  // 6. Skirts
  {
    id: 'ww-skirts',
    name: 'Skirts',
    tagline: 'Pleated, A-Line & Satin Midi Skirts',
    symbol: 'SK',
    image: '/uploads/ww_skirts_hd_1794332241129.jpg',
    defaultImage: '/uploads/ww_skirts_hd_1794332241129.jpg',
    defaultDescription: 'Flowing satin midi skirts, clean A-line silhouettes, and accordion pleated skirts.',
  },
];

export const DEFAULT_WESTERN_CATEGORY_VISUALS: Record<string, any> = DEFAULT_WESTERN_CATEGORY_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = {
      id: item.id,
      name: item.name,
      tagline: item.tagline,
      image: item.image,
      defaultImage: item.defaultImage,
      symbol: item.symbol,
    };
    return acc;
  },
  {} as Record<string, any>
);

/**
 * Universal resolver for Western Wear category images across the live storefront.
 * Prioritizes:
 * 1. categories in StoreContext (saved directly by Admin Panel -> Categories)
 * 2. subcategoryImages in StoreContext (synced from Cloud Firestore)
 * 3. Default fallback images
 */
export function resolveWesternCategoryActiveImage(
  catId: string,
  catName?: string,
  subcategoryImages?: Record<string, string>,
  categories?: any[]
): string {
  const normId = (catId || '').toLowerCase().trim();
  const normName = (catName || '').toLowerCase().trim();

  const isOldUrl = (u?: string) =>
    isLegacyOrStaleCategoryImage(u, { department: 'western-wear', subcategoryId: catId });

  // 1. Direct subcategoryImages map
  if (subcategoryImages) {
    const direct1 = subcategoryImages[catId];
    if (direct1 && direct1.trim() !== '' && !isOldUrl(direct1)) {
      return direct1.trim();
    }
    const direct2 = subcategoryImages[normId];
    if (direct2 && direct2.trim() !== '' && !isOldUrl(direct2)) {
      return direct2.trim();
    }
  }

  // 2. Check categories from StoreContext
  if (Array.isArray(categories)) {
    const storeCat = categories.find((c: any) => {
      if (c.department !== 'western-wear') return false;
      const cId = (c.id || '').toLowerCase().trim();
      const cName = (c.name || '').toLowerCase().trim();
      return (
        cId === normId ||
        cName === normName ||
        (normId.includes('blazer') && (cId.includes('blazer') || cName.includes('blazer'))) ||
        (normId.includes('dress') && (cId.includes('dress') || cName.includes('dress'))) ||
        (normId.includes('top') && (cId.includes('top') || cName.includes('top'))) ||
        (normId.includes('co-ord') && (cId.includes('co-ord') || cName.includes('co-ord'))) ||
        ((normId.includes('pant') || normId.includes('trouser')) && (cId.includes('pant') || cId.includes('trouser') || cName.includes('pant') || cName.includes('trouser'))) ||
        (normId.includes('skirt') && (cId.includes('skirt') || cName.includes('skirt')))
      );
    });

    if (storeCat?.image && typeof storeCat.image === 'string' && storeCat.image.trim() !== '' && !isOldUrl(storeCat.image)) {
      return storeCat.image.trim();
    }
  }

  // 3. Fallback to default items
  const defaultMeta = DEFAULT_WESTERN_CATEGORY_ITEMS.find(
    (c) =>
      c.id === normId ||
      c.name.toLowerCase() === normName ||
      (normId.includes('blazer') && c.id.includes('blazer')) ||
      (normId.includes('dress') && c.id.includes('dress')) ||
      (normId.includes('top') && c.id.includes('top')) ||
      (normId.includes('co-ord') && c.id.includes('co-ord')) ||
      ((normId.includes('pant') || normId.includes('trouser')) && c.id.includes('pant')) ||
      (normId.includes('skirt') && c.id.includes('skirt'))
  );

  return (
    defaultMeta?.image ||
    defaultMeta?.defaultImage ||
    resolveSubcategoryRepresentativeImage('western-wear', catId || catName || '')
  );
}
