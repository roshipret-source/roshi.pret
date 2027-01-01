import type { Product, ProductSizeVariant } from '../types';

export type HairCareSizeCategoryKey =
  | 'hair-oil'
  | 'shampoo'
  | 'conditioner'
  | 'hair-serum'
  | 'hair-mask'
  | 'hair-protein';

export type MeasurementUnit = 'ML' | 'G' | 'KG';

export const HAIR_CARE_MEASUREMENT_UNITS: readonly MeasurementUnit[] = ['ML', 'G', 'KG'];

export const HAIR_CARE_PACKAGING_TYPES: readonly string[] = [
  'Bottle',
  'Spray',
  'Dropper',
  'Pump Dispenser',
  'Jar',
  'Tube',
  'Sachet / Pouch',
  'Refill Pack',
];

/**
 * Standardized Hair Care sizes commonly sold in the Pakistani market.
 * Each subcategory shows ONLY its own relevant measurements.
 */
export const HAIR_CARE_CATEGORY_SIZES: Record<HairCareSizeCategoryKey, string[]> = {
  'hair-oil': [
    '50 ML',
    '100 ML',
    '120 ML',
    '140 ML',
    '150 ML',
    '180 ML',
    '200 ML',
    '250 ML',
    '300 ML',
    '500 ML',
  ],
  shampoo: [
    '80 ML',
    '90 ML',
    '175 ML',
    '180 ML',
    '185 ML',
    '200 ML',
    '230 ML',
    '250 ML',
    '360 ML',
    '400 ML',
    '500 ML',
    '650 ML',
  ],
  conditioner: [
    '175 ML',
    '180 ML',
    '200 ML',
    '250 ML',
    '360 ML',
    '400 ML',
  ],
  'hair-serum': [
    '30 ML',
    '40 ML',
    '50 ML',
    '90 ML',
    '100 ML',
    '150 ML',
  ],
  'hair-mask': [
    '150 ML',
    '200 ML',
    '250 ML',
    '300 ML',
    '400 ML',
    '500 ML',
    '1000 ML',
  ],
  'hair-protein': [
    '200 ML',
    '250 ML',
    '300 ML',
    '400 ML',
    '500 ML',
    '1000 ML',
  ],
};

export const HAIR_CARE_CATEGORY_LABELS: Record<HairCareSizeCategoryKey, string> = {
  'hair-oil': 'Hair Oil',
  shampoo: 'Shampoo',
  conditioner: 'Conditioner',
  'hair-serum': 'Hair Serum',
  'hair-mask': 'Hair Mask',
  'hair-protein': 'Hair Protein',
};

const PACKAGING_KEYWORDS: { pattern: RegExp; label: string }[] = [
  { pattern: /\bspray\b/i, label: 'Spray' },
  { pattern: /\bdropper\b/i, label: 'Dropper' },
  { pattern: /\b(?:dispenser\s+)?pump\b/i, label: 'Pump Dispenser' },
  { pattern: /\bjar\b/i, label: 'Jar' },
  { pattern: /\btube\b/i, label: 'Tube' },
  { pattern: /\b(?:sachet|pouch)\b/i, label: 'Sachet / Pouch' },
  { pattern: /\brefill(?:\s+pack)?\b/i, label: 'Refill Pack' },
  { pattern: /\bbottle\b/i, label: 'Bottle' },
];

export function isHairCareCategory(category?: string): boolean {
  const c = String(category || '').trim().toLowerCase();
  return c === 'herbal-oil' || c === 'hair-care' || c === 'haircare';
}

export function normalizeHairCareSubcategoryKey(subcategory?: string): HairCareSizeCategoryKey | null {
  const s = String(subcategory || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!s) return null;
  if (s === 'hair oil' || s === 'oil' || s.includes('hair oil') || s.includes('herbal oil') || s.includes('scalp oil')) {
    return 'hair-oil';
  }
  if (s === 'shampoo' || s.includes('shampoo')) {
    return 'shampoo';
  }
  if (s === 'conditioner' || s.includes('conditioner')) {
    return 'conditioner';
  }
  if (s === 'serum' || s === 'hair serum' || s.includes('serum')) {
    return 'hair-serum';
  }
  if (s === 'hair mask' || s === 'mask' || s.includes('mask')) {
    return 'hair-mask';
  }
  if (s === 'hair protein' || s === 'protein' || s.includes('protein')) {
    return 'hair-protein';
  }
  return null;
}

export function getHairCareCategorySizeOptions(subcategory?: string): string[] {
  const key = normalizeHairCareSubcategoryKey(subcategory);
  if (!key) return [];
  return [...HAIR_CARE_CATEGORY_SIZES[key]];
}

export function getHairCareCategoryDisplayName(subcategory?: string): string {
  const key = normalizeHairCareSubcategoryKey(subcategory);
  return key ? HAIR_CARE_CATEGORY_LABELS[key] : (subcategory || 'Hair Care');
}

export function extractPackagingTypeFromText(text?: string): string | undefined {
  if (!text || typeof text !== 'string') return undefined;
  for (const entry of PACKAGING_KEYWORDS) {
    if (entry.pattern.test(text)) {
      return entry.label;
    }
  }
  return undefined;
}

export function isNonMeasurementLabel(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return true;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const lower = trimmed.toLowerCase();
  if (
    lower === 'spray' ||
    lower === 'treatment spray' ||
    lower === 'bottle' ||
    lower === 'dropper' ||
    lower === 'pump' ||
    lower === 'dispenser pump' ||
    lower === 'jar' ||
    lower === 'tube' ||
    lower === 'standard' ||
    lower === 'default' ||
    lower === 'free size' ||
    lower === 'one size'
  ) {
    return true;
  }
  return !parseMeasurementSize(trimmed);
}

export interface ParsedMeasurement {
  size: string;
  numericValue: number;
  unit: MeasurementUnit;
  extractedPackaging?: string;
}

/**
 * Parses and normalizes measurement strings into standard uppercase format:
 *   "150ml Spray" -> { size: "150 ML", numericValue: 150, unit: "ML", extractedPackaging: "Spray" }
 *   "200g Luxury Glass Jar" -> { size: "200 G", numericValue: 200, unit: "G", extractedPackaging: "Jar" }
 *   "1kg" -> { size: "1 KG", numericValue: 1, unit: "KG" }
 * Returns null for non-measurement words like "SPRAY" or "Standard".
 */
export function parseMeasurementSize(raw?: string): ParsedMeasurement | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/(\d+(?:\.\d+)?)\s*(ml|m\.l\.?|milliliters?|millilitres?|g|gm|gms|grams?|kg|kgs|kilograms?)\b/i);
  if (!match) return null;

  const numericValue = Number(match[1]);
  if (!Number.isFinite(numericValue) || numericValue <= 0) return null;

  const rawUnit = match[2].toLowerCase().replace(/\./g, '');
  let unit: MeasurementUnit;
  if (rawUnit.startsWith('k')) {
    unit = 'KG';
  } else if (rawUnit.startsWith('g')) {
    unit = 'G';
  } else {
    unit = 'ML';
  }

  const formattedNumber = Number.isInteger(numericValue)
    ? String(numericValue)
    : String(Number(numericValue.toFixed(3)));

  const extractedPackaging = extractPackagingTypeFromText(trimmed);

  return {
    size: `${formattedNumber} ${unit}`,
    numericValue,
    unit,
    ...(extractedPackaging ? { extractedPackaging } : {}),
  };
}

/**
 * Normalizes a custom Hair Care size entered with either text ("250g", "1.5 kg", "150ml")
 * or a separate number + unit. Strictly rejects packaging-only words like "SPRAY".
 */
export function normalizeCustomHairCareSize(
  rawValue: string,
  unitOverride?: MeasurementUnit
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Please enter a numeric size value (e.g. 150, 250, 1).' };
  }

  if (/\bspray\b/i.test(trimmed)) {
    const parsed = parseMeasurementSize(trimmed);
    if (!parsed) {
      return {
        ok: false,
        error: '"SPRAY" is a packaging type, not a size measurement. Select "Spray" under Packaging Type and enter a measurement like 150 ML.',
      };
    }
    return { ok: true, value: parsed.size };
  }

  const parsed = parseMeasurementSize(trimmed);
  if (parsed) {
    return { ok: true, value: parsed.size };
  }

  if (unitOverride && /^\d+(?:\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num <= 0) {
      return { ok: false, error: 'Size value must be greater than 0.' };
    }
    const formatted = Number.isInteger(num) ? String(num) : String(Number(num.toFixed(3)));
    return { ok: true, value: `${formatted} ${unitOverride}` };
  }

  return {
    ok: false,
    error: 'Use a valid measurement with ML, G, or KG (for example: 150 ML, 250 G, or 1 KG).',
  };
}

/**
 * Formats a Hair Care size label for display — guarantees "SPRAY" is never
 * shown as a bottle measurement.
 */
export function formatHairCareSizeLabel(raw?: string): string {
  const parsed = parseMeasurementSize(raw);
  if (parsed) return parsed.size;
  const trimmed = String(raw || '').trim();
  if (!trimmed || /\bspray\b/i.test(trimmed)) return '';
  return trimmed;
}

export function sortSizesByMeasurement(sizes: string[]): string[] {
  const unitRank: Record<MeasurementUnit, number> = { ML: 0, G: 1, KG: 2 };
  return [...sizes].sort((a, b) => {
    const pa = parseMeasurementSize(a);
    const pb = parseMeasurementSize(b);
    if (pa && pb) {
      if (unitRank[pa.unit] !== unitRank[pb.unit]) {
        return unitRank[pa.unit] - unitRank[pb.unit];
      }
      return pa.numericValue - pb.numericValue;
    }
    if (pa) return -1;
    if (pb) return 1;
    return a.localeCompare(b);
  });
}

function toFinitePositiveNumber(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return num;
}

function toFiniteNonNegativeInt(val: unknown): number | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  const num = Math.floor(Number(val));
  if (!Number.isFinite(num) || num < 0) return undefined;
  return num;
}

export function sanitizeSingleSizeVariant(
  variant: Partial<ProductSizeVariant> | null | undefined,
  treatAsHairCare: boolean
): { variant: ProductSizeVariant | null; extractedPackaging?: string } {
  if (!variant || typeof variant !== 'object') return { variant: null };
  const rawSize = String(variant.size || '').trim();
  if (!rawSize) return { variant: null };

  let normalizedSize = rawSize;
  let extractedPackaging: string | undefined;

  if (treatAsHairCare) {
    const parsed = parseMeasurementSize(rawSize);
    if (!parsed) {
      // Never persist "SPRAY" or other packaging words as a Hair Care size
      extractedPackaging = extractPackagingTypeFromText(rawSize);
      return { variant: null, extractedPackaging };
    }
    normalizedSize = parsed.size;
    extractedPackaging = parsed.extractedPackaging;
  }

  const price = toFinitePositiveNumber(variant.price);
  const rawSale = toFinitePositiveNumber(variant.salePrice);
  const salePrice = rawSale && (!price || rawSale < price) ? rawSale : undefined;
  const stock = toFiniteNonNegativeInt(variant.stock);
  const sku = typeof variant.sku === 'string' && variant.sku.trim() ? variant.sku.trim() : undefined;

  return {
    variant: {
      size: normalizedSize,
      ...(price !== undefined ? { price } : {}),
      ...(salePrice !== undefined ? { salePrice } : {}),
      ...(stock !== undefined ? { stock } : {}),
      ...(sku !== undefined ? { sku } : {}),
    },
    extractedPackaging,
  };
}

/**
 * Sanitizes and deduplicates sizes, sizeVariants, and packagingType for a Hair Care product.
 * Leaves non-Hair-Care products intact.
 */
export function sanitizeHairCareProductVariations<T extends Record<string, any>>(product: T): T {
  if (!product || typeof product !== 'object') return product;
  if (!isHairCareCategory(product.category)) return product;

  let detectedPackaging: string | undefined =
    typeof product.packagingType === 'string' && product.packagingType.trim()
      ? product.packagingType.trim()
      : undefined;

  const variantMap = new Map<string, ProductSizeVariant>();

  // 1. Seed from explicit sizeVariants first (preserves per-size price, stock, SKU)
  if (Array.isArray(product.sizeVariants)) {
    for (const rawVar of product.sizeVariants) {
      const { variant, extractedPackaging } = sanitizeSingleSizeVariant(rawVar, true);
      if (!detectedPackaging && extractedPackaging) {
        detectedPackaging = extractedPackaging;
      }
      if (!variant) continue;
      const key = variant.size.toUpperCase();
      const existing = variantMap.get(key);
      variantMap.set(key, existing ? { ...existing, ...variant } : variant);
    }
  }

  // 2. Include any sizes from product.sizes[] that aren't already in variantMap
  if (Array.isArray(product.sizes)) {
    for (const rawSize of product.sizes) {
      if (typeof rawSize !== 'string') continue;
      const parsed = parseMeasurementSize(rawSize);
      if (!parsed) {
        if (!detectedPackaging) {
          detectedPackaging = extractPackagingTypeFromText(rawSize);
        }
        continue;
      }
      if (!detectedPackaging && parsed.extractedPackaging) {
        detectedPackaging = parsed.extractedPackaging;
      }
      const key = parsed.size.toUpperCase();
      if (!variantMap.has(key)) {
        variantMap.set(key, { size: parsed.size });
      }
    }
  }

  // If packaging wasn't in size strings, check product name for obvious spray packaging metadata
  // (strictly stored in packagingType, NEVER in sizes[])
  const sortedVariants = sortSizesByMeasurement(Array.from(variantMap.values()).map((v) => v.size)).map(
    (sz) => variantMap.get(sz.toUpperCase())!
  );

  // Deduplicate sizes list in matching sorted order
  const cleanSizes = sortedVariants.map((v) => v.size);

  const next: Record<string, any> = {
    ...product,
    sizes: cleanSizes,
    sizeVariants: sortedVariants,
  };

  if (detectedPackaging) {
    next.packagingType = detectedPackaging;
  }

  return next as T;
}

/**
 * Returns clean, deduplicated ProductSizeVariant entries for display & selection
 * on Product Detail, Quick View, Cart, Checkout, and Admin screens.
 */
export function getEffectiveProductSizeVariants(product: Pick<Product, 'category' | 'sizes' | 'sizeVariants' | 'packagingType'> | null | undefined): ProductSizeVariant[] {
  if (!product) return [];
  const hairCare = isHairCareCategory(product.category);

  const map = new Map<string, ProductSizeVariant>();

  if (Array.isArray(product.sizeVariants)) {
    for (const rawVar of product.sizeVariants) {
      const { variant } = sanitizeSingleSizeVariant(rawVar, hairCare);
      if (!variant) continue;
      const key = hairCare ? variant.size.toUpperCase() : variant.size.toLowerCase();
      if (!map.has(key)) {
        map.set(key, variant);
      } else {
        map.set(key, { ...map.get(key)!, ...variant });
      }
    }
  }

  if (Array.isArray(product.sizes)) {
    for (const rawSize of product.sizes) {
      if (typeof rawSize !== 'string' || !rawSize.trim()) continue;
      const cleanSize = hairCare ? parseMeasurementSize(rawSize)?.size || '' : rawSize.trim();
      if (!cleanSize) continue;
      const key = hairCare ? cleanSize.toUpperCase() : cleanSize.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { size: cleanSize });
      }
    }
  }

  const variants = Array.from(map.values());
  if (hairCare) {
    const order = sortSizesByMeasurement(variants.map((v) => v.size));
    return order.map((sz) => map.get(sz.toUpperCase())!);
  }
  return variants;
}

/**
 * Resolves packagingType for display separately from bottle measurements.
 */
export function getEffectivePackagingType(product: Pick<Product, 'category' | 'sizes' | 'packagingType' | 'name'> | null | undefined): string | undefined {
  if (!product) return undefined;
  if (typeof product.packagingType === 'string' && product.packagingType.trim()) {
    return product.packagingType.trim();
  }
  if (!isHairCareCategory(product.category)) return undefined;
  if (Array.isArray(product.sizes)) {
    for (const s of product.sizes) {
      const pkg = extractPackagingTypeFromText(s);
      if (pkg) return pkg;
    }
  }
  return undefined;
}

export interface ResolvedVariantDetails {
  size: string;
  price: number;
  salePrice?: number;
  effectivePrice: number;
  stock: number;
  sku: string;
  packagingType?: string;
  inStock: boolean;
  lowStock: boolean;
  hasSale: boolean;
  discountPercent: number;
  matchedVariant?: ProductSizeVariant;
}

/**
 * Resolves authoritative price, sale price, stock, SKU, and packagingType
 * for a given product + selected size variation.
 */
export function getVariantPricingAndStock(
  product: Pick<Product, 'category' | 'price' | 'salePrice' | 'stock' | 'lowStockThreshold' | 'availability' | 'sku' | 'sizes' | 'sizeVariants' | 'packagingType' | 'name'>,
  selectedSize?: string
): ResolvedVariantDetails {
  const hairCare = isHairCareCategory(product.category);
  const variants = getEffectiveProductSizeVariants(product);
  const normalizedTarget = hairCare
    ? (parseMeasurementSize(selectedSize)?.size || String(selectedSize || '').trim()).toUpperCase()
    : String(selectedSize || '').trim().toLowerCase();

  const matched = normalizedTarget
    ? variants.find((v) =>
        hairCare
          ? v.size.toUpperCase() === normalizedTarget
          : v.size.toLowerCase() === normalizedTarget
      )
    : undefined;

  const basePrice = Number(product.price) || 0;
  const baseSale =
    product.salePrice !== undefined && product.salePrice !== null && Number(product.salePrice) > 0 && Number(product.salePrice) < basePrice
      ? Number(product.salePrice)
      : undefined;

  const price = matched?.price !== undefined && matched.price > 0 ? matched.price : basePrice;

  // Determine sale price:
  // If variant specifies its own salePrice, use it (when < price).
  // If variant specifies its own regular price WITHOUT its own salePrice, do NOT blindly carry over base salePrice.
  let salePrice: number | undefined;
  if (matched?.salePrice !== undefined && matched.salePrice > 0 && matched.salePrice < price) {
    salePrice = matched.salePrice;
  } else if (matched?.price === undefined && baseSale !== undefined && baseSale < price) {
    salePrice = baseSale;
  }

  const effectivePrice = salePrice ?? price;
  const stock = matched?.stock !== undefined ? Math.max(0, Math.floor(matched.stock)) : Math.max(0, Math.floor(Number(product.stock) || 0));
  const threshold = Number(product.lowStockThreshold) || 3;
  const inStock = stock > 0 && (matched?.stock !== undefined || product.availability !== 'out_of_stock');
  const lowStock = inStock && stock <= threshold;
  const hasSale = salePrice !== undefined && salePrice < price;
  const discountPercent = hasSale ? Math.round(((price - salePrice!) / price) * 100) : 0;
  const sku = matched?.sku || product.sku || '';
  const packagingType = getEffectivePackagingType(product);

  return {
    size: matched?.size || (hairCare ? formatHairCareSizeLabel(selectedSize) : String(selectedSize || '').trim()),
    price,
    salePrice,
    effectivePrice,
    stock,
    sku,
    packagingType,
    inStock,
    lowStock,
    hasSale,
    discountPercent,
    matchedVariant: matched,
  };
}

/**
 * Computes total product stock from explicit variant stocks when all variants specify stock.
 */
export function computeTotalStockFromVariants(
  variants: ProductSizeVariant[],
  fallbackStock: number
): number {
  if (!Array.isArray(variants) || variants.length === 0) return fallbackStock;
  const explicitStocks = variants.filter((v) => typeof v.stock === 'number' && Number.isFinite(v.stock));
  if (explicitStocks.length === 0) return fallbackStock;
  if (explicitStocks.length === variants.length) {
    return explicitStocks.reduce((sum, v) => sum + Math.max(0, Math.floor(v.stock || 0)), 0);
  }
  return Math.max(
    fallbackStock,
    explicitStocks.reduce((sum, v) => sum + Math.max(0, Math.floor(v.stock || 0)), 0)
  );
}
