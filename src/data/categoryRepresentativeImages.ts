export type MainDepartmentId =
  | 'women'
  | 'western-wear'
  | 'men'
  | 'kids'
  | 'herbal-oil'
  | 'accessories';

export interface SubcategoryRepresentativeMeta {
  id: string;
  name: string;
  image: string;
}

/**
 * Single Source of Truth: 6 Main Category Representative Images
 */
export const MAIN_CATEGORY_REPRESENTATIVE_IMAGES: Record<MainDepartmentId, string> = {
  women: '/uploads/women_main_cat_1794152811814.jpg',
  'western-wear': '/uploads/western_main_cat_1794152826257.jpg',
  men: '/uploads/men_main_cat_1794152839894.jpg',
  kids: '/uploads/kids_main_cat_1794152853552.jpg',
  'herbal-oil': '/uploads/haircare_main_cat_1794152880037.jpg',
  accessories: '/uploads/acc_main_cat_1794152866713.jpg',
};

/**
 * Single Source of Truth: 42 Subcategory Representative Images
 * - 7 Women
 * - 6 Western Wear
 * - 10 Men
 * - 3 Kids
 * - 6 Hair Care (Preserved Approved Herbal Essence Packaging Bottles)
 * - 10 Other Accessories
 */
export const SUBCATEGORY_REPRESENTATIVE_IMAGES: Record<
  MainDepartmentId,
  Record<string, SubcategoryRepresentativeMeta>
> = {
  women: {
    'kurtas-and-kurtis': {
      id: 'kurtas-and-kurtis',
      name: 'Kurta & Kurtis',
      image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    },
    'two-piece': {
      id: 'two-piece',
      name: 'Two-Piece',
      image: '/uploads/women_two_piece_1794152932479.jpg',
    },
    'three-piece': {
      id: 'three-piece',
      name: 'Three-Piece',
      image: '/uploads/women_three_piece_1794152950480.jpg',
    },
    western: {
      id: 'western',
      name: 'Western',
      image: '/uploads/women_western_subcat_1794507780207.jpg',
    },
    'cord-set': {
      id: 'cord-set',
      name: 'Cord Set',
      image: '/uploads/women_cord_set_1794152965490.jpg',
    },
    'inner-wear': {
      id: 'inner-wear',
      name: 'Inner Wear',
      image: '/uploads/women_inner_wear_1794152980303.jpg',
    },
    bottom: {
      id: 'bottom',
      name: 'Bottom',
      image: '/uploads/women_bottom_1794153013205.jpg',
    },
  },

  'western-wear': {
    'ww-blazers-jackets': {
      id: 'ww-blazers-jackets',
      name: 'Blazers & Jackets',
      image: '/uploads/ww_blazers_jackets_hd_1794332238319.jpg',
    },
    'ww-dresses-jumpsuits': {
      id: 'ww-dresses-jumpsuits',
      name: 'Dresses & Jumpsuits',
      image: '/uploads/ww_dresses_jumpsuits_hd_1794332239946.jpg',
    },
    'ww-tops-shirts': {
      id: 'ww-tops-shirts',
      name: 'Tops & Shirts',
      image: '/uploads/ww_tops_shirts_hd_1794332239908.jpg',
    },
    'ww-co-ord-sets': {
      id: 'ww-co-ord-sets',
      name: 'Co-ord Sets',
      image: '/uploads/ww_co_ord_sets_hd_1794332240905.jpg',
    },
    'ww-pants-trousers': {
      id: 'ww-pants-trousers',
      name: 'Pants & Trousers',
      image: '/uploads/ww_pants_trousers_hd_1794332241289.jpg',
    },
    'ww-skirts': {
      id: 'ww-skirts',
      name: 'Skirts',
      image: '/uploads/ww_skirts_hd_1794332241129.jpg',
    },
  },

  men: {
    'kameez-shalwar': {
      id: 'kameez-shalwar',
      name: 'Kameez Shalwar',
      image: '/uploads/men_kameez_shalwar_hd_1794332182933.jpg',
    },
    'kurta-trouser': {
      id: 'kurta-trouser',
      name: 'Kurta Trouser',
      image: '/uploads/men_kurta_trouser_hd_1794332201565.jpg',
    },
    waistcoat: {
      id: 'waistcoat',
      name: 'Waistcoat',
      image: '/uploads/men_waistcoat_hd_1794332202099.jpg',
    },
    'polo-shirts': {
      id: 'polo-shirts',
      name: 'Polo Shirts',
      image: '/uploads/men_polo_shirts_hd_1794332202778.jpg',
    },
    't-shirts': {
      id: 't-shirts',
      name: 'T-Shirts',
      image: '/uploads/men_t_shirts_hd_1794332203385.jpg',
    },
    'formal-shirts': {
      id: 'formal-shirts',
      name: 'Formal Shirts',
      image: '/uploads/men_formal_shirts_hd_1794332204457.jpg',
    },
    'single-kurta': {
      id: 'single-kurta',
      name: 'Single Kurta',
      image: '/uploads/men_single_kurta_hd_1794332204214.jpg',
    },
    'winter-collection': {
      id: 'winter-collection',
      name: 'Winter Collection',
      image: '/uploads/men_winter_collection_hd_1794332205225.jpg',
    },
    'casual-shirts': {
      id: 'casual-shirts',
      name: 'Casual Shirts',
      image: '/uploads/men_casual_shirts_hd_1794332205443.jpg',
    },
    'denim-jeans': {
      id: 'denim-jeans',
      name: 'Denim & Jeans',
      image: '/uploads/men_denim_jeans_hd_1794332205735.jpg',
    },
  },

  kids: {
    girls: {
      id: 'girls',
      name: 'Girls',
      image: '/uploads/kids_girls_1794153300173.jpg',
    },
    boys: {
      id: 'boys',
      name: 'Boys',
      image: '/uploads/kids_boys_1794153315352.jpg',
    },
    unisex: {
      id: 'unisex',
      name: 'Unisex',
      image: '/uploads/kids_unisex_1794153329531.jpg',
    },
  },

  'herbal-oil': {
    'hair-oil': {
      id: 'hair-oil',
      name: 'Hair Oil',
      image: '/uploads/1792342123070_rjt68_copilot_image_1776336905385.jpeg',
    },
    shampoo: {
      id: 'shampoo',
      name: 'Shampoo',
      image: '/uploads/herbal_shampoo_bottle_1794506245940.jpg',
    },
    conditioner: {
      id: 'conditioner',
      name: 'Conditioner',
      image: '/uploads/herbal_conditioner_bottle_1794506272716.jpg',
    },
    serum: {
      id: 'serum',
      name: 'Serum',
      image: '/uploads/herbal_serum_bottle_1794503886544.jpg',
    },
    'hair-mask': {
      id: 'hair-mask',
      name: 'Hair Mask',
      image: '/uploads/hair_mask_packaging_1794413310404.jpg',
    },
    'hair-protein': {
      id: 'hair-protein',
      name: 'Hair Protein',
      image: '/uploads/herbal_protein_bottle_1794506309735.jpg',
    },
  },

  accessories: {
    jewellery: {
      id: 'jewellery',
      name: 'Jewellery',
      image: '/uploads/acc_jewellery_hd_1794330350751.jpg',
    },
    watches: {
      id: 'watches',
      name: 'Watches',
      image: '/uploads/acc_watches_hd_1794330370450.jpg',
    },
    bags: {
      id: 'bags',
      name: 'Bags',
      image: '/uploads/acc_bags_hd_1794330389692.jpg',
    },
    belts: {
      id: 'belts',
      name: 'Belts',
      image: '/uploads/acc_belts_hd_1794330409723.jpg',
    },
    wallets: {
      id: 'wallets',
      name: 'Wallets',
      image: '/uploads/acc_wallets_hd_1794330429808.jpg',
    },
    sunglasses: {
      id: 'sunglasses',
      name: 'Sunglasses',
      image: '/uploads/acc_sunglasses_hd_1794330449588.jpg',
    },
    'ties-cufflinks': {
      id: 'ties-cufflinks',
      name: 'Ties & Cufflinks',
      image: '/uploads/acc_ties_cufflinks_1794330285363.jpg',
    },
    'shawls-stoles': {
      id: 'shawls-stoles',
      name: 'Shawls & Stoles',
      image: '/uploads/acc_shawls_stoles_1794330308189.jpg',
    },
    fragrances: {
      id: 'fragrances',
      name: 'Fragrances',
      image: '/uploads/acc_fragrance_hd_1794330468128.jpg',
    },
    shoes: {
      id: 'shoes',
      name: 'Shoes',
      image: '/uploads/acc_shoes_collection_1794330329081.jpg',
    },
  },
};

export function normalizeDepartmentKey(department?: string | null): MainDepartmentId {
  const lower = (department || '').toLowerCase().trim();
  if (lower === 'women' || lower === 'womens') return 'women';
  if (lower === 'western-wear' || lower === 'western') return 'western-wear';
  if (lower === 'men' || lower === 'mens') return 'men';
  if (lower === 'kids' || lower === 'kid') return 'kids';
  if (lower === 'herbal-oil' || lower === 'hair-care' || lower === 'haircare') return 'herbal-oil';
  if (lower === 'accessories' || lower === 'other-accessories') return 'accessories';
  return 'women';
}

export function normalizeSubcategoryKey(
  department: string,
  subcatIdOrName?: string | null
): string {
  const dept = normalizeDepartmentKey(department);
  const raw = (subcatIdOrName || '').trim();
  if (!raw) {
    const first = Object.keys(SUBCATEGORY_REPRESENTATIVE_IMAGES[dept])[0];
    return first || '';
  }
  const lower = raw.toLowerCase();

  // Direct canonical ID or exact name match inside department
  const deptMap = SUBCATEGORY_REPRESENTATIVE_IMAGES[dept];
  if (deptMap[lower]) return lower;
  for (const [key, meta] of Object.entries(deptMap)) {
    if (meta.name.toLowerCase() === lower || meta.id.toLowerCase() === lower) {
      return key;
    }
  }

  if (dept === 'women') {
    if (lower.includes('inner') || lower.includes('camisole') || lower.includes('underslip')) {
      return 'inner-wear';
    }
    if (lower.includes('three-piece') || lower.includes('three piece') || lower.includes('3-piece') || lower.includes('3 piece')) {
      return 'three-piece';
    }
    if (lower.includes('two-piece') || lower.includes('two piece') || lower.includes('2-piece') || lower.includes('2 piece')) {
      return 'two-piece';
    }
    if (lower.includes('cord') || lower.includes('co-ord') || lower.includes('coord')) {
      return 'cord-set';
    }
    if (
      lower.includes('bottom') ||
      lower.includes('trouser') ||
      lower.includes('pant') ||
      lower.includes('shalwar') ||
      lower.includes('jean') ||
      lower.includes('palazzo') ||
      lower.includes('legging')
    ) {
      return 'bottom';
    }
    if (
      lower.includes('western') ||
      lower.includes('dress') ||
      lower.includes('top') ||
      lower.includes('blazer') ||
      lower.includes('jumpsuit')
    ) {
      return 'western';
    }
    if (
      lower.includes('kurta') ||
      lower.includes('kurti') ||
      lower.includes('tunic') ||
      lower.includes('eastern') ||
      lower.includes('pret') ||
      lower.includes('shirt') ||
      lower.includes('kaftan')
    ) {
      return 'kurtas-and-kurtis';
    }
  }

  if (dept === 'western-wear') {
    if (lower.includes('blazer') || lower.includes('jacket')) return 'ww-blazers-jackets';
    if (lower.includes('dress') || lower.includes('jumpsuit')) return 'ww-dresses-jumpsuits';
    if (lower.includes('top') || lower.includes('shirt')) return 'ww-tops-shirts';
    if (lower.includes('co-ord') || lower.includes('coord') || lower.includes('cord')) return 'ww-co-ord-sets';
    if (lower.includes('pant') || lower.includes('trouser')) return 'ww-pants-trousers';
    if (lower.includes('skirt')) return 'ww-skirts';
  }

  if (dept === 'men') {
    if (lower.includes('kurta') && lower.includes('trouser')) return 'kurta-trouser';
    if (lower.includes('shalwar') || lower.includes('kameez')) return 'kameez-shalwar';
    if (lower.includes('waistcoat') || lower.includes('nehru')) return 'waistcoat';
    if (lower.includes('polo')) return 'polo-shirts';
    if (lower.includes('t-shirt') || lower.includes('tshirt')) return 't-shirts';
    if (lower.includes('formal')) return 'formal-shirts';
    if (lower.includes('single')) return 'single-kurta';
    if (lower.includes('winter') || lower.includes('karandi')) return 'winter-collection';
    if (lower.includes('casual')) return 'casual-shirts';
    if (lower.includes('denim') || lower.includes('jean')) return 'denim-jeans';
  }

  if (dept === 'kids') {
    if (lower.includes('girl')) return 'girls';
    if (lower.includes('boy')) return 'boys';
    if (lower.includes('unisex')) return 'unisex';
  }

  if (dept === 'herbal-oil') {
    if (lower.includes('oil')) return 'hair-oil';
    if (lower.includes('shampoo')) return 'shampoo';
    if (lower.includes('conditioner')) return 'conditioner';
    if (lower.includes('serum')) return 'serum';
    if (lower.includes('mask')) return 'hair-mask';
    if (lower.includes('protein')) return 'hair-protein';
  }

  if (dept === 'accessories') {
    if (lower.includes('jewel')) return 'jewellery';
    if (lower.includes('watch') || lower.includes('timepiece')) return 'watches';
    if (lower.includes('bag') || lower.includes('handbag') || lower.includes('potli') || lower.includes('clutch')) return 'bags';
    if (lower.includes('belt')) return 'belts';
    if (lower.includes('wallet')) return 'wallets';
    if (lower.includes('sunglass') || lower.includes('eyewear') || lower.includes('glass')) return 'sunglasses';
    if (lower.includes('tie') || lower.includes('cufflink')) return 'ties-cufflinks';
    if (lower.includes('shawl') || lower.includes('stole') || lower.includes('doshala')) return 'shawls-stoles';
    if (lower.includes('fragran') || lower.includes('perfume') || lower.includes('oud') || lower.includes('attar')) return 'fragrances';
    if (lower.includes('shoe') || lower.includes('khussa') || lower.includes('loafer') || lower.includes('footwear')) return 'shoes';
  }

  return lower;
}

/**
 * Identifies known legacy/stale placeholder URLs that should be automatically upgraded
 * to our clean canonical 48-image set, WITHOUT rejecting valid Kids (`kids_*_17941533*`),
 * valid Women (`women_bottom_1794153013205.jpg`, `women_*_17941528/29*`), valid Hair Care
 * bottles, or custom user-uploaded images.
 */
export function isLegacyOrStaleCategoryImage(
  url?: string | null,
  options?: { department?: string; subcategoryId?: string }
): boolean {
  if (!url || typeof url !== 'string') return true;
  const u = url.trim();
  if (!u) return true;

  if (
    u.includes('unsplash.com') ||
    u.includes('.trashed') ||
    u.includes('1793471') ||
    u.includes('1794251') ||
    u.includes('1794155')
  ) {
    return true;
  }

  // Known replaced Hair Care placeholder packaging URLs
  if (
    u.includes('shampoo_bottle_packaging_1794413305789') ||
    u.includes('conditioner_bottle_packaging_1794413308066') ||
    u.includes('hair_serum_packaging_1794413303641') ||
    u.includes('hair_protein_packaging_1794413310413') ||
    u.includes('herbal_shampoo_bottle_1794503884323') ||
    u.includes('herbal_conditioner_bottle_1794503884474') ||
    u.includes('herbal_protein_bottle_1794503886720')
  ) {
    return true;
  }

  // Known old 1794153 category crops (preserve valid kids_*_17941533* & women_bottom_1794153013205)
  if (
    u.includes('1794153') &&
    !u.includes('kids_girls_1794153300173') &&
    !u.includes('kids_boys_1794153315352') &&
    !u.includes('kids_unisex_1794153329531') &&
    !u.includes('women_bottom_1794153013205')
  ) {
    return true;
  }

  const dept = options?.department ? normalizeDepartmentKey(options.department) : undefined;
  const subId = options?.subcategoryId
    ? normalizeSubcategoryKey(options.department || 'women', options.subcategoryId)
    : undefined;

  if (dept === 'western-wear' && subId && u.includes('1794152')) {
    return true;
  }

  if (dept === 'herbal-oil' && subId && u.includes('haircare_')) {
    return true;
  }

  // Prevent Women -> Western subcategory from reusing the Western Wear Main Category cover
  if (
    dept === 'women' &&
    subId === 'western' &&
    u.includes('western_main_cat_1794152826257')
  ) {
    return true;
  }

  return false;
}

export function resolveMainCategoryRepresentativeImage(
  departmentId: string,
  mainCategoryImages?: Record<string, string>,
  categoryVisuals?: Record<string, { image?: string }>
): string {
  const dept = normalizeDepartmentKey(departmentId);
  const directMain = mainCategoryImages?.[dept] || mainCategoryImages?.[departmentId];
  if (directMain && !isLegacyOrStaleCategoryImage(directMain, { department: dept })) {
    return directMain.trim();
  }

  const visualImg = categoryVisuals?.[dept]?.image || categoryVisuals?.[departmentId]?.image;
  if (visualImg && !isLegacyOrStaleCategoryImage(visualImg, { department: dept })) {
    return visualImg.trim();
  }

  return MAIN_CATEGORY_REPRESENTATIVE_IMAGES[dept];
}

export interface SubcategoryImageResolverSources {
  subcategoryImages?: Record<string, string>;
  categories?: Array<{ id?: string; name?: string; department?: string; image?: string }>;
  womenCategoryVisuals?: Record<string, { image?: string; id?: string; name?: string }>;
  menCategoryVisuals?: Record<string, { image?: string; id?: string; name?: string }>;
  hairCareSubcategories?: Array<{ id?: string; name?: string; image?: string }>;
  accessorySubcategories?: Array<{ id?: string; name?: string; image?: string }>;
}

export function resolveSubcategoryRepresentativeImage(
  department: string,
  subcatIdOrName?: string | null,
  sources?: SubcategoryImageResolverSources
): string {
  const dept = normalizeDepartmentKey(department);
  const canonicalId = normalizeSubcategoryKey(dept, subcatIdOrName);
  const rawLower = (subcatIdOrName || '').toLowerCase().trim();
  const isValid = (img?: string | null) =>
    Boolean(img && !isLegacyOrStaleCategoryImage(img, { department: dept, subcategoryId: canonicalId }));

  // 1. Direct subcategoryImages override map
  if (sources?.subcategoryImages) {
    const candidates = [canonicalId, rawLower];
    if (dept === 'men' && canonicalId === 'kameez-shalwar') candidates.push('shalwar-suit');
    if (dept === 'accessories' && canonicalId === 'jewellery') candidates.push('jewelry');
    if (dept === 'accessories' && canonicalId === 'fragrances') candidates.push('fragrance');
    if (dept === 'kids' && canonicalId === 'girls') candidates.push('girl');
    if (dept === 'kids' && canonicalId === 'boys') candidates.push('boy');

    for (const key of candidates) {
      const candidateImg = sources.subcategoryImages[key];
      if (candidateImg && isValid(candidateImg)) {
        return candidateImg.trim();
      }
    }
  }

  // 2. Department-specific synchronized visual stores
  if (dept === 'women' && sources?.womenCategoryVisuals) {
    const wVis =
      sources.womenCategoryVisuals[canonicalId] ||
      sources.womenCategoryVisuals[rawLower];
    if (wVis?.image && isValid(wVis.image)) {
      return wVis.image.trim();
    }
  }

  if (dept === 'men' && sources?.menCategoryVisuals) {
    const mVis =
      sources.menCategoryVisuals[canonicalId] ||
      (canonicalId === 'kameez-shalwar' ? sources.menCategoryVisuals['shalwar-suit'] : undefined) ||
      sources.menCategoryVisuals[rawLower];
    if (mVis?.image && isValid(mVis.image)) {
      return mVis.image.trim();
    }
  }

  if (dept === 'herbal-oil' && Array.isArray(sources?.hairCareSubcategories)) {
    const hc = sources.hairCareSubcategories.find(
      (h) => normalizeSubcategoryKey('herbal-oil', h.id || h.name) === canonicalId
    );
    if (hc?.image && isValid(hc.image)) {
      return hc.image.trim();
    }
  }

  if (dept === 'accessories' && Array.isArray(sources?.accessorySubcategories)) {
    const acc = sources.accessorySubcategories.find(
      (a) => normalizeSubcategoryKey('accessories', a.id || a.name) === canonicalId
    );
    if (acc?.image && isValid(acc.image)) {
      return acc.image.trim();
    }
  }

  // 3. Synchronized categories list
  if (Array.isArray(sources?.categories)) {
    const match = sources.categories.find(
      (c) =>
        normalizeDepartmentKey(c.department) === dept &&
        normalizeSubcategoryKey(dept, c.id || c.name) === canonicalId
    );
    if (match?.image && isValid(match.image)) {
      return match.image.trim();
    }
  }

  // 4. Canonical fixed fallback image from single source of truth
  return (
    SUBCATEGORY_REPRESENTATIVE_IMAGES[dept]?.[canonicalId]?.image ||
    MAIN_CATEGORY_REPRESENTATIVE_IMAGES[dept]
  );
}
