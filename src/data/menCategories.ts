import { isLegacyOrStaleCategoryImage, resolveSubcategoryRepresentativeImage } from './categoryRepresentativeImages';

export interface MenCategoryItem {
  id: string;
  name: string;
  tagline: string;
  image: string;
  defaultImage: string;
  symbol: string;
  defaultDescription: string;
}

export const MEN_EXACT_CATEGORIES = [
  'Kameez Shalwar',
  'Kurta Trouser',
  'Waistcoat',
  'Polo Shirts',
  'T-Shirts',
  'Formal Shirts',
  'Single Kurta',
  'Winter Collection',
  'Casual Shirts',
  'Denim & Jeans',
] as const;

export type MenExactCategory = typeof MEN_EXACT_CATEGORIES[number];

export const DEFAULT_MEN_CATEGORY_ITEMS: MenCategoryItem[] = [
  // 1. Kameez Shalwar
  {
    id: 'kameez-shalwar',
    name: 'Kameez Shalwar',
    tagline: 'Traditional Elegance & Cut',
    symbol: 'KS',
    image: '/uploads/men_kameez_shalwar_hd_1794332182933.jpg',
    defaultImage: '/uploads/men_kameez_shalwar_hd_1794332182933.jpg',
    defaultDescription: 'Classic Pakistani men’s kameez shalwar in premium Egyptian & combed cotton with refined mandarin band collar.',
  },

  // 2. Kurta Trouser
  {
    id: 'kurta-trouser',
    name: 'Kurta Trouser',
    tagline: 'Modern 2-Piece Ensemble',
    symbol: 'KT',
    image: '/uploads/men_kurta_trouser_hd_1794332201565.jpg',
    defaultImage: '/uploads/men_kurta_trouser_hd_1794332201565.jpg',
    defaultDescription: 'Contemporary tailored kurta paired with slim, crisp straight trousers for elevated everyday refinement.',
  },

  // 3. Waistcoat
  {
    id: 'waistcoat',
    name: 'Waistcoat',
    tagline: 'Tailored Nehru & Sherwani Cuts',
    symbol: 'WC',
    image: '/uploads/men_waistcoat_hd_1794332202099.jpg',
    defaultImage: '/uploads/men_waistcoat_hd_1794332202099.jpg',
    defaultDescription: 'Sleek raw silk, jacquard, and wool Nehru waistcoats with antique buttons and structured canvas drape.',
  },

  // 4. Polo Shirts
  {
    id: 'polo-shirts',
    name: 'Polo Shirts',
    tagline: 'Classic Pique Modern Fit',
    symbol: 'PO',
    image: '/uploads/men_polo_shirts_hd_1794332202778.jpg',
    defaultImage: '/uploads/men_polo_shirts_hd_1794332202778.jpg',
    defaultDescription: 'Cotton pique knit polos with ribbed collars, mother-of-pearl buttons, and tailored athletic contour.',
  },

  // 5. T-Shirts
  {
    id: 't-shirts',
    name: 'T-Shirts',
    tagline: 'Heavyweight Combed Cotton',
    symbol: 'TS',
    image: '/uploads/men_t_shirts_hd_1794332203385.jpg',
    defaultImage: '/uploads/men_t_shirts_hd_1794332203385.jpg',
    defaultDescription: '220 GSM heavyweight organic combed cotton crewneck t-shirts in refined minimalist tones.',
  },

  // 6. Formal Shirts
  {
    id: 'formal-shirts',
    name: 'Formal Shirts',
    tagline: 'Executive Poplin & Oxford',
    symbol: 'FS',
    image: '/uploads/men_formal_shirts_hd_1794332204457.jpg',
    defaultImage: '/uploads/men_formal_shirts_hd_1794332204457.jpg',
    defaultDescription: 'Crisp two-ply luxury Egyptian cotton formal dress shirts with structured collars and convertible cuffs.',
  },

  // 7. Single Kurta
  {
    id: 'single-kurta',
    name: 'Single Kurta',
    tagline: 'Standalone Contemporary Pret',
    symbol: 'SK',
    image: '/uploads/men_single_kurta_hd_1794332204214.jpg',
    defaultImage: '/uploads/men_single_kurta_hd_1794332204214.jpg',
    defaultDescription: 'Versatile standalone pret kurtas in soft handloom cotton and linen weaves, tailored for effortless daily wear.',
  },

  // 8. Winter Collection
  {
    id: 'winter-collection',
    name: 'Winter Collection',
    tagline: 'Rich Karandi & Warm Layering',
    symbol: 'WN',
    image: '/uploads/men_winter_collection_hd_1794332205225.jpg',
    defaultImage: '/uploads/men_winter_collection_hd_1794332205225.jpg',
    defaultDescription: 'Heavy handspun karandi ensembles, wool-blend waistcoats, luxury overcoats, and warm heritage winter garments.',
  },

  // 9. Casual Shirts
  {
    id: 'casual-shirts',
    name: 'Casual Shirts',
    tagline: 'Linen & Washed Oxford',
    symbol: 'CS',
    image: '/uploads/men_casual_shirts_hd_1794332205443.jpg',
    defaultImage: '/uploads/men_casual_shirts_hd_1794332205443.jpg',
    defaultDescription: 'Breathable pure washed French linen and Oxford button-downs tailored for relaxed sophistication.',
  },

  // 10. Denim & Jeans
  {
    id: 'denim-jeans',
    name: 'Denim & Jeans',
    tagline: 'Raw Selvedge & Tailored Stretch',
    symbol: 'DJ',
    image: '/uploads/men_denim_jeans_hd_1794332205735.jpg',
    defaultImage: '/uploads/men_denim_jeans_hd_1794332205735.jpg',
    defaultDescription: 'Premium selvedge denim, dark indigo washes, and tailored stretch straight-fit jeans engineered for durability and contemporary refinement.',
  },
];

export const DEFAULT_MEN_CATEGORY_VISUALS: Record<string, any> = DEFAULT_MEN_CATEGORY_ITEMS.reduce(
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

// Explicit alias for Shalwar Suit / Kameez Shalwar
if (DEFAULT_MEN_CATEGORY_VISUALS['kameez-shalwar']) {
  DEFAULT_MEN_CATEGORY_VISUALS['shalwar-suit'] = {
    ...DEFAULT_MEN_CATEGORY_VISUALS['kameez-shalwar'],
    id: 'shalwar-suit',
    name: 'Shalwar Suit',
  };
}

/**
 * Universal resolver for Men's category images across the live storefront.
 * Prioritizes:
 * 1. categories in StoreContext (saved directly by Admin Panel -> Categories)
 * 2. menCategoryVisuals in StoreContext (retrieved from database & Cloud Firestore)
 * 3. Default fallback images
 */
export function resolveMenCategoryActiveImage(
  catId: string,
  catName?: string,
  menCategoryVisuals?: Record<string, any>,
  categories?: any[]
): string {
  const normId = (catId || '').toLowerCase().trim();
  const normName = (catName || '').toLowerCase().trim();

  const isOldUrl = (u?: string) =>
    isLegacyOrStaleCategoryImage(u, { department: 'men', subcategoryId: catId });

  // 1. Check categories from StoreContext (where Admin Panel saves)
  if (Array.isArray(categories)) {
    const storeCat = categories.find((c: any) => {
      if (c.department !== 'men') return false;
      const cId = (c.id || '').toLowerCase().trim();
      const cName = (c.name || '').toLowerCase().trim();
      return (
        cId === normId ||
        cName === normName ||
        (normId === 'kurta-trouser' && (cId.includes('kurta-trouser') || cName.includes('kurta trouser'))) ||
        (normId === 'waistcoat' && (cId.includes('waistcoat') || cName.includes('waistcoat'))) ||
        ((normId === 'kameez-shalwar' || normId === 'shalwar-suit') &&
          (cId.includes('kameez') || cId.includes('shalwar') || cName.includes('shalwar') || cName.includes('kameez'))) ||
        (normId === 'polo-shirts' && (cId.includes('polo') || cName.includes('polo'))) ||
        (normId === 't-shirts' && (cId.includes('t-shirt') || cName.includes('t-shirt'))) ||
        (normId === 'formal-shirts' && (cId.includes('formal') || cName.includes('formal'))) ||
        (normId === 'single-kurta' && (cId.includes('single') || cName.includes('single'))) ||
        (normId === 'winter-collection' && (cId.includes('winter') || cName.includes('winter'))) ||
        (normId === 'casual-shirts' && (cId.includes('casual') || cName.includes('casual'))) ||
        ((normId === 'denim-jeans' || normId === 'denim' || normId === 'jeans') &&
          (cId.includes('denim') || cId.includes('jean') || cName.includes('denim') || cName.includes('jean')))
      );
    });

    if (storeCat?.image && typeof storeCat.image === 'string' && storeCat.image.trim() !== '' && !isOldUrl(storeCat.image)) {
      return storeCat.image.trim();
    }
  }

  // 2. Check menCategoryVisuals from StoreContext (synced from Cloud Firestore)
  if (menCategoryVisuals && typeof menCategoryVisuals === 'object') {
    const directVisual = menCategoryVisuals[catId] || menCategoryVisuals[normId];
    if (directVisual?.image && typeof directVisual.image === 'string' && directVisual.image.trim() !== '' && !isOldUrl(directVisual.image)) {
      return directVisual.image.trim();
    }

    if (normId === 'shalwar-suit' || normId === 'kameez-shalwar' || normName.includes('shalwar') || normName.includes('kameez')) {
      const shalwarImg = menCategoryVisuals['kameez-shalwar']?.image || menCategoryVisuals['shalwar-suit']?.image;
      if (shalwarImg && typeof shalwarImg === 'string' && shalwarImg.trim() !== '' && !isOldUrl(shalwarImg)) {
        return shalwarImg.trim();
      }
    }

    const matchedVisual = Object.values(menCategoryVisuals).find((v: any) => {
      const vName = (v?.name || '').toLowerCase().trim();
      const vId = (v?.id || '').toLowerCase().trim();
      return (
        vName === normName ||
        vId === normId ||
        (normId === 'kurta-trouser' && (vId.includes('kurta-trouser') || vName.includes('kurta trouser'))) ||
        (normId === 'waistcoat' && (vId.includes('waistcoat') || vName.includes('waistcoat'))) ||
        ((normId === 'denim-jeans' || normId === 'denim' || normId === 'jeans') &&
          (vId.includes('denim') || vId.includes('jean') || vName.includes('denim') || vName.includes('jean'))) ||
        ((normId === 'kameez-shalwar' || normId === 'shalwar-suit') &&
          (vId.includes('kameez') || vId.includes('shalwar') || vName.includes('shalwar') || vName.includes('kameez')))
      );
    });

    if (matchedVisual?.image && typeof matchedVisual.image === 'string' && matchedVisual.image.trim() !== '' && !isOldUrl(matchedVisual.image)) {
      return matchedVisual.image.trim();
    }
  }

  // 3. Fallback to canonical default metadata
  const defaultMeta = DEFAULT_MEN_CATEGORY_ITEMS.find(
    (c) =>
      c.id === normId ||
      c.name.toLowerCase() === normName ||
      ((normId === 'shalwar-suit' || normName.includes('shalwar')) && c.id === 'kameez-shalwar')
  );

  return (
    defaultMeta?.image ||
    defaultMeta?.defaultImage ||
    resolveSubcategoryRepresentativeImage('men', catId || catName || '')
  );
}

