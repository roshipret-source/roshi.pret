/**
 * Single Source of Truth for ROSHI'S Women Categories
 *
 * Approved Canonical Category Names and Exact Order:
 * 1. Kurta & Kurtis
 * 2. Two-Piece
 * 3. Three-Piece
 * 4. Western
 * 5. Cord Set
 * 6. Inner Wear
 * 7. Bottom
 *
 * Synchronized strictly across:
 * - Admin Panel -> Add New Product (CategoryAddProductView, AddProductModal)
 * - Admin Panel -> My Categories (AdminCategoriesView, WomenCategoryVisualsManager)
 * - Main Website -> Women navigation menu & tabs
 * - Women category pages & ShopView
 * - Product listing and editing forms
 * - All relevant category dropdowns and filters
 */

export interface WomenCategoryItem {
  id: string;
  name: string;
  tagline: string;
  symbol: string;
  defaultImage: string;
  image: string;
  description: string;
  order: number;
}

export const APPROVED_WOMEN_CATEGORIES: WomenCategoryItem[] = [
  {
    id: 'kurtas-and-kurtis',
    name: 'Kurta & Kurtis',
    tagline: 'Single Pret Kurtas & Tunics',
    symbol: 'KK',
    defaultImage: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    description: 'Graceful silhouettes tailored in pure lawn, chanderi, and jacquard for effortless occasion styling.',
    order: 1,
  },
  {
    id: 'two-piece',
    name: 'Two-Piece',
    tagline: 'Shirt + Trouser Sets',
    symbol: '2P',
    defaultImage: '/uploads/women_two_piece_1794152932479.jpg',
    image: '/uploads/women_two_piece_1794152932479.jpg',
    description: 'Harmonious ready-to-wear kurta and trouser pairings in breathable seasonal fabrics.',
    order: 2,
  },
  {
    id: 'three-piece',
    name: 'Three-Piece',
    tagline: 'Shirt + Trouser + Dupatta',
    symbol: '3P',
    defaultImage: '/uploads/women_three_piece_1794152950480.jpg',
    image: '/uploads/women_three_piece_1794152950480.jpg',
    description: 'Full formal and semi-formal ensembles with organza, silk, or chiffon dupattas.',
    order: 3,
  },
  {
    id: 'western',
    name: 'Western',
    tagline: 'Modern Tunics, Tops & Dresses',
    symbol: 'WS',
    defaultImage: '/uploads/women_western_subcat_1794507780207.jpg',
    image: '/uploads/women_western_subcat_1794507780207.jpg',
    description: 'Contemporary Western pret, tailored cuts, flowing dresses, and effortless casual layering.',
    order: 4,
  },
  {
    id: 'cord-set',
    name: 'Cord Set',
    tagline: 'Monochrome & Printed Pairs',
    symbol: 'CS',
    defaultImage: '/uploads/women_cord_set_1794152965490.jpg',
    image: '/uploads/women_cord_set_1794152965490.jpg',
    description: 'Chic modern coordinates with tailored trousers and relaxed shirts for contemporary ease.',
    order: 5,
  },
  {
    id: 'inner-wear',
    name: 'Inner Wear',
    tagline: 'Silks, Camisoles & Underslips',
    symbol: 'IW',
    defaultImage: '/uploads/women_inner_wear_1794152980303.jpg',
    image: '/uploads/women_inner_wear_1794152980303.jpg',
    description: 'Premium breathable cotton camisoles, pure silk slips, and invisible shaping inner garments.',
    order: 6,
  },
  {
    id: 'bottom',
    name: 'Bottom',
    tagline: 'Trousers, Shalwars & Pants',
    symbol: 'BT',
    defaultImage: '/uploads/women_bottom_1794153013205.jpg',
    image: '/uploads/women_bottom_1794153013205.jpg',
    description: 'Tailored raw silk trousers, denim jeans, flowing palazzos, and comfortable churidar leggings.',
    order: 7,
  },
];

export const APPROVED_WOMEN_CATEGORY_NAMES: readonly string[] = APPROVED_WOMEN_CATEGORIES.map((c) => c.name);

/**
 * Normalizes any legacy or alternative subcategory string to the canonical Women category name.
 * Preserves all existing product associations seamlessly.
 */
export const normalizeWomenCategoryName = (raw?: string | null): string => {
  if (!raw) return 'Kurta & Kurtis';
  const clean = raw.trim();
  const lower = clean.toLowerCase();

  // 1. Exact matches
  const exact = APPROVED_WOMEN_CATEGORIES.find(
    (c) => c.name.toLowerCase() === lower || c.id.toLowerCase() === lower
  );
  if (exact) return exact.name;

  // 2. Legacy / Alias mappings
  if (
    lower.includes('inner') ||
    lower.includes('camisole') ||
    lower.includes('underslip')
  ) {
    return 'Inner Wear';
  }

  if (
    lower.includes('three-piece') ||
    lower.includes('three piece') ||
    lower.includes('3-piece') ||
    lower.includes('3 piece')
  ) {
    return 'Three-Piece';
  }

  if (
    lower.includes('two-piece') ||
    lower.includes('two piece') ||
    lower.includes('2-piece') ||
    lower.includes('2 piece')
  ) {
    return 'Two-Piece';
  }

  if (
    lower.includes('cord') ||
    lower.includes('co-ord') ||
    lower.includes('coord')
  ) {
    return 'Cord Set';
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
    return 'Bottom';
  }

  if (
    lower.includes('western') ||
    lower.includes('dress') ||
    lower.includes('top') ||
    lower.includes('blazer') ||
    lower.includes('jumpsuit')
  ) {
    return 'Western';
  }

  if (
    lower.includes('kurta') ||
    lower.includes('kurti') ||
    lower.includes('tunic') ||
    lower.includes('eastern') ||
    lower.includes('pret') ||
    lower.includes('shirt')
  ) {
    return 'Kurta & Kurtis';
  }

  return clean;
};

/**
 * Checks if a product's subcategory belongs to a given Women category filter or target.
 */
export const isProductInWomenCategory = (
  productSubcategory?: string | null,
  productName?: string,
  targetCategoryNameOrId?: string
): boolean => {
  if (!targetCategoryNameOrId) return true;
  const targetNorm = normalizeWomenCategoryName(targetCategoryNameOrId);
  const prodNorm = normalizeWomenCategoryName(productSubcategory);

  if (prodNorm === targetNorm) return true;

  // Additional check against product name if subcategory is ambiguous
  if (productName) {
    const fromName = normalizeWomenCategoryName(productName);
    if (fromName === targetNorm) return true;
  }

  return false;
};
