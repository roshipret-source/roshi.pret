import React, { useState, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Edit2,
  Trash2,
  Upload,
  Image as ImageIcon,
  Film,
  Check,
  Package,
  Layers,
  Sparkles,
  AlertCircle,
  X,
  Search,
  Filter,
  Maximize2,
  SlidersHorizontal,
  Barcode,
  Bell,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { Product, ProductCategory, ProductSizeVariant } from '../../types';
import type { SaveApiResult } from '../../utils/mediaStorage';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import { generateProductSku } from '../../utils/skuGenerator';
import { DeviceMediaUploader } from './DeviceMediaUploader';
import { HairCareSizeVariationsEditor } from './HairCareSizeVariationsEditor';
import {
  computeTotalStockFromVariants,
  getEffectivePackagingType,
  getEffectiveProductSizeVariants,
  isHairCareCategory,
  sanitizeHairCareProductVariations,
} from '../../utils/hairCareSizes';
import { APPROVED_WOMEN_CATEGORIES, isProductInWomenCategory } from '../../data/womenCategories';
import { useStore } from '../../context/StoreContext';
import {
  MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
  SUBCATEGORY_REPRESENTATIVE_IMAGES,
  normalizeSubcategoryKey,
  resolveMainCategoryRepresentativeImage,
  resolveSubcategoryRepresentativeImage,
} from '../../data/categoryRepresentativeImages';

interface CategoryAddProductViewProps {
  products: Product[];
  onSaveProduct: (productData: any) => Promise<SaveApiResult<Product>> | SaveApiResult<Product> | void;
  onDeleteProduct: (product: Product) => void;
  initialEditingProduct?: Product | null;
  onCancelEdit?: () => void;
}

// 1. APPROVED MAIN CATEGORIES (Departments)
export interface MainDeptConfig {
  id: ProductCategory;
  name: string;
  tagline: string;
  image: string;
  badge: string;
}

export const MAIN_DEPARTMENTS: MainDeptConfig[] = [
  {
    id: 'women',
    name: 'Women',
    tagline: 'Eastern Pret, 2-Piece, 3-Piece, Innerwear & Bottoms',
    image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women,
    badge: 'Women’s Pret',
  },
  {
    id: 'western-wear',
    name: 'Western Wear',
    tagline: 'Blazers, Dresses, Tops, Shirts, Co-ord Sets & Trousers',
    image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES['western-wear'],
    badge: 'Western Pret',
  },
  {
    id: 'men',
    name: 'Men',
    tagline: 'Kameez Shalwar, Kurta Trouser, Waistcoat & Shirts',
    image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.men,
    badge: 'Menswear',
  },
  {
    id: 'kids',
    name: 'Kids',
    tagline: 'Girls, Boys & Unisex Cotton Sets',
    image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.kids,
    badge: 'Boys & Girls',
  },
  {
    id: 'herbal-oil',
    name: 'Hair Care',
    tagline: 'Hair Oil, Shampoo, Conditioner & Serums',
    image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'],
    badge: 'Hair Therapy',
  },
  {
    id: 'accessories',
    name: 'Accessories',
    tagline: 'Jewelry, Watches, Bags, Belts & Accents',
    image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.accessories,
    badge: 'Accessories',
  },
];

// 2. APPROVED SUBCATEGORIES FOR EACH MAIN CATEGORY
export interface SubcategoryConfig {
  id: string;
  name: string;
  tagline: string;
  image: string;
}

export const APPROVED_SUBCATEGORIES: Record<ProductCategory, SubcategoryConfig[]> = {
  // WOMEN APPROVED SUBCATEGORIES (Single Source of Truth: Kurta & Kurtis, Two-Piece, Three-Piece, Western, Cord Set, Inner Wear, Bottom)
  women: APPROVED_WOMEN_CATEGORIES.map((c) => ({
    id: c.id,
    name: c.name,
    tagline: c.tagline,
    image: SUBCATEGORY_REPRESENTATIVE_IMAGES.women[c.id]?.image || c.image || c.defaultImage,
  })),

  // WESTERN WEAR APPROVED SUBCATEGORIES
  'western-wear': [
    {
      id: 'ww-blazers-jackets',
      name: 'Blazers & Jackets',
      tagline: 'Tailored Linen & Structured Blazers',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['western-wear']['ww-blazers-jackets'].image,
    },
    {
      id: 'ww-dresses-jumpsuits',
      name: 'Dresses & Jumpsuits',
      tagline: 'Chic Midi Dresses & Flowing Jumpsuits',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['western-wear']['ww-dresses-jumpsuits'].image,
    },
    {
      id: 'ww-tops-shirts',
      name: 'Tops & Shirts',
      tagline: 'Button-Downs, Blouses & Knit Tops',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['western-wear']['ww-tops-shirts'].image,
    },
    {
      id: 'ww-co-ord-sets',
      name: 'Co-ord Sets',
      tagline: 'Monochrome & Textured Twin Sets',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['western-wear']['ww-co-ord-sets'].image,
    },
    {
      id: 'ww-pants-trousers',
      name: 'Pants & Trousers',
      tagline: 'Wide Leg, Pleated & Tailored Fits',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['western-wear']['ww-pants-trousers'].image,
    },
    {
      id: 'ww-skirts',
      name: 'Skirts',
      tagline: 'Pleated, A-Line & Satin Midi Skirts',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['western-wear']['ww-skirts'].image,
    },
  ],

  // MEN APPROVED SUBCATEGORIES
  men: [
    {
      id: 'kameez-shalwar',
      name: 'Kameez Shalwar',
      tagline: 'Traditional 2-Piece Suits',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['kameez-shalwar'].image,
    },
    {
      id: 'kurta-trouser',
      name: 'Kurta Trouser',
      tagline: 'Modern Cut 2-Piece Sets',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['kurta-trouser'].image,
    },
    {
      id: 'waistcoat',
      name: 'Waistcoat',
      tagline: 'Tailored Nehru & Raw Silk Cuts',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men.waistcoat.image,
    },
    {
      id: 'polo-shirts',
      name: 'Polo Shirts',
      tagline: 'Classic Pique Modern Fit',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['polo-shirts'].image,
    },
    {
      id: 't-shirts',
      name: 'T-Shirts',
      tagline: 'Heavyweight Combed Cotton',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['t-shirts'].image,
    },
    {
      id: 'formal-shirts',
      name: 'Formal Shirts',
      tagline: 'Executive Poplin & Oxford',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['formal-shirts'].image,
    },
    {
      id: 'single-kurta',
      name: 'Single Kurta',
      tagline: 'Standalone Contemporary Pret',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['single-kurta'].image,
    },
    {
      id: 'winter-collection',
      name: 'Winter Collection',
      tagline: 'Warm Khaddar & Wool Weaves',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['winter-collection'].image,
    },
    {
      id: 'casual-shirts',
      name: 'Casual Shirts',
      tagline: 'Linen & Soft Woven Checks',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['casual-shirts'].image,
    },
    {
      id: 'denim-jeans',
      name: 'Denim & Jeans',
      tagline: 'Raw Selvedge & Tailored Stretch',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['denim-jeans'].image,
    },
  ],

  // KIDS APPROVED SUBCATEGORIES
  kids: [
    {
      id: 'girls',
      name: 'Girls',
      tagline: 'Festive Pret Frocks & Kurtis',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.kids.girls.image,
    },
    {
      id: 'boys',
      name: 'Boys',
      tagline: 'Kurta Pajamas & Mini Waistcoats',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.kids.boys.image,
    },
    {
      id: 'unisex',
      name: 'Unisex',
      tagline: 'Comfort Everyday Cotton Sets',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.kids.unisex.image,
    },
  ],

  // HAIR CARE APPROVED SUBCATEGORIES (Preserving all 6 approved Herbal Essence bottles)
  'herbal-oil': [
    {
      id: 'hair-oil',
      name: 'Hair Oil',
      tagline: 'Cold-Pressed Botanical Elixirs',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil']['hair-oil'].image,
    },
    {
      id: 'shampoo',
      name: 'Shampoo',
      tagline: 'Sulfate-Free Clarifying Cleansers',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'].shampoo.image,
    },
    {
      id: 'conditioner',
      name: 'Conditioner',
      tagline: 'Keratin & Silk Protein Moisture',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'].conditioner.image,
    },
    {
      id: 'serum',
      name: 'Serum',
      tagline: 'Scalp Activator & Anti-Frizz Gloss',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'].serum.image,
    },
    {
      id: 'hair-mask',
      name: 'Hair Mask',
      tagline: 'Deep Follicle Repair Treatment',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil']['hair-mask'].image,
    },
    {
      id: 'hair-protein',
      name: 'Hair Protein',
      tagline: 'Strand Strengthening Complex',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil']['hair-protein'].image,
    },
  ],

  // ACCESSORIES APPROVED SUBCATEGORIES
  accessories: [
    {
      id: 'jewellery',
      name: 'Jewelry',
      tagline: 'Artisan Solid Brass Karas & Kundan Sets',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.jewellery.image,
    },
    {
      id: 'watches',
      name: 'Watches',
      tagline: 'Minimalist Sapphire Crystal Timepieces',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.watches.image,
    },
    {
      id: 'bags',
      name: 'Bags',
      tagline: 'Embroidered Zardozi Potlis & Leather Totes',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.bags.image,
    },
    {
      id: 'belts',
      name: 'Belts',
      tagline: 'Supple Italian Leather Waist Cinchers',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.belts.image,
    },
    {
      id: 'wallets',
      name: 'Wallets',
      tagline: 'Hand-Stitched Full Grain Bifolds',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.wallets.image,
    },
    {
      id: 'sunglasses',
      name: 'Sunglasses',
      tagline: 'Polarized Acetate UV400 Frames',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.sunglasses.image,
    },
    {
      id: 'ties-cufflinks',
      name: 'Ties & Cufflinks',
      tagline: 'Hand-Hammered Brass & Silk Jacquard',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories['ties-cufflinks'].image,
    },
    {
      id: 'shawls-stoles',
      name: 'Shawls & Stoles',
      tagline: 'Raw Silk Festive Stoles & Pashminas',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories['shawls-stoles'].image,
    },
    {
      id: 'fragrances',
      name: 'Fragrance',
      tagline: 'Artisanal Botanical Attars & Perfumes',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.fragrances.image,
    },
    {
      id: 'shoes',
      name: 'Shoes',
      tagline: 'Handcrafted Velvet Khussas & Leather Loafers',
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories.shoes.image,
    },
  ],
};

const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Standard', 'Free Size'];
const COMMON_COLORS = [
  { name: 'Black', hex: '#111827' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Burgundy / Maroon', hex: '#831843' },
  { name: 'Emerald Green', hex: '#065F46' },
  { name: 'Olive', hex: '#4D7C0F' },
  { name: 'Champagne / Cream', hex: '#FDF4DC' },
  { name: 'Dusty Pink', hex: '#F472B6' },
  { name: 'Charcoal Grey', hex: '#374151' },
];

const DEFAULT_MIN_SLOTS = 50;

export const CategoryAddProductView: React.FC<CategoryAddProductViewProps> = ({
  products,
  onSaveProduct,
  onDeleteProduct,
  initialEditingProduct,
  onCancelEdit,
}) => {
  const {
    mainCategoryImages,
    storeSettings,
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  } = useStore();

  const resolverSources = {
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  };

  // Navigation level states
  const [selectedDeptId, setSelectedDeptId] = useState<ProductCategory | null>(() => {
    return initialEditingProduct ? initialEditingProduct.category : null;
  });

  const [selectedSubcatId, setSelectedSubcatId] = useState<string | null>(() => {
    if (initialEditingProduct) {
      const subcats = APPROVED_SUBCATEGORIES[initialEditingProduct.category] || [];
      const canonId = normalizeSubcategoryKey(
        initialEditingProduct.category,
        initialEditingProduct.subcategory
      );
      const match =
        subcats.find((s) => s.id === canonId) ||
        subcats.find(
          (s) =>
            s.id.toLowerCase() === initialEditingProduct.subcategory.toLowerCase() ||
            s.name.toLowerCase() === initialEditingProduct.subcategory.toLowerCase()
        );
      return match ? match.id : subcats[0]?.id || null;
    }
    return null;
  });

  // Slot Management: minimum 50 slots per subcategory, expandable to 60, 70, 80, 100+
  const [expandedCapacityBySubcat, setExpandedCapacityBySubcat] = useState<Record<string, number>>({});

  // Active slot being added/edited (e.g. 1 for Item 01, 15 for Item 15)
  const [activeSlotNumber, setActiveSlotNumber] = useState<number>(() => {
    return initialEditingProduct?.slotNumber || 1;
  });

  // Filter and Search within 50+ slots in the subcategory
  const [slotFilter, setSlotFilter] = useState<'all' | 'active' | 'empty'>('all');
  const [slotSearch, setSlotSearch] = useState<string>('');

  // Safe delete confirmation modal state
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<{
    product: Product;
    slotLabel: string;
  } | null>(null);

  // Form open state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(() => {
    return !!initialEditingProduct;
  });

  const [editingTargetProduct, setEditingTargetProduct] = useState<Product | null>(
    initialEditingProduct || null
  );

  // Direct focus section in form ('all' | 'images' | 'videos')
  const [focusSection, setFocusSection] = useState<'all' | 'images' | 'videos'>('all');

  // Form Fields
  const [formName, setFormName] = useState(initialEditingProduct?.name || '');
  const [formSku, setFormSku] = useState(initialEditingProduct?.sku || '');
  const [skuFeedback, setSkuFeedback] = useState(false);
  const [formPrice, setFormPrice] = useState<number | ''>(
    initialEditingProduct?.price ?? ''
  );
  const [formSalePrice, setFormSalePrice] = useState<number | ''>(
    initialEditingProduct?.salePrice ?? ''
  );
  const [formDescription, setFormDescription] = useState(
    initialEditingProduct?.description || ''
  );
  const [formStock, setFormStock] = useState<number | ''>(
    initialEditingProduct?.stock ?? 10
  );
  const [formInventoryAlert, setFormInventoryAlert] = useState<boolean>(
    initialEditingProduct ? (initialEditingProduct.inventoryAlertEnabled !== false) : true
  );
  const [formLowStockThreshold, setFormLowStockThreshold] = useState<number | ''>(
    initialEditingProduct?.lowStockThreshold ?? 3
  );

  // Synchronized Media for this product
  const [formImages, setFormImages] = useState<string[]>(
    initialEditingProduct?.images && initialEditingProduct.images.length > 0
      ? initialEditingProduct.images
      : [
          initialEditingProduct
            ? resolveSubcategoryRepresentativeImage(
                initialEditingProduct.category,
                initialEditingProduct.subcategory,
                resolverSources
              )
            : MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women,
        ]
  );
  const [newImageUrl, setNewImageUrl] = useState('');

  const [formVideos, setFormVideos] = useState<string[]>(
    initialEditingProduct?.videos || []
  );
  const [newVideoUrl, setNewVideoUrl] = useState('');

  const [formSizes, setFormSizes] = useState<string[]>(
    initialEditingProduct && !isHairCareCategory(initialEditingProduct.category)
      ? initialEditingProduct.sizes || ['S', 'M', 'L']
      : initialEditingProduct
      ? getEffectiveProductSizeVariants(initialEditingProduct).map((v) => v.size)
      : ['S', 'M', 'L']
  );
  const [formSizeVariants, setFormSizeVariants] = useState<ProductSizeVariant[]>(() =>
    initialEditingProduct && isHairCareCategory(initialEditingProduct.category)
      ? getEffectiveProductSizeVariants(initialEditingProduct)
      : []
  );
  const [formPackagingType, setFormPackagingType] = useState<string>(() =>
    initialEditingProduct && isHairCareCategory(initialEditingProduct.category)
      ? getEffectivePackagingType(initialEditingProduct) || ''
      : ''
  );
  const [formColors, setFormColors] = useState<{ name: string; hex: string }[]>(
    initialEditingProduct?.colors || [{ name: 'Burgundy / Maroon', hex: '#831843' }]
  );
  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#B91C1C');
  const [customSizeName, setCustomSizeName] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  // Active configurations resolved with live store & representative images
  const resolvedMainDepartments = useMemo(() => {
    return MAIN_DEPARTMENTS.map((dept) => ({
      ...dept,
      image: resolveMainCategoryRepresentativeImage(
        dept.id,
        mainCategoryImages,
        storeSettings?.categoryVisuals
      ),
    }));
  }, [mainCategoryImages, storeSettings]);

  const currentDept = resolvedMainDepartments.find((d) => d.id === selectedDeptId);
  const subcategoriesForCurrentDept = useMemo(() => {
    if (!selectedDeptId) return [];
    const baseSubcats = APPROVED_SUBCATEGORIES[selectedDeptId] || [];
    return baseSubcats.map((sub) => ({
      ...sub,
      image: resolveSubcategoryRepresentativeImage(selectedDeptId, sub.id, {
        subcategoryImages,
        categories,
        womenCategoryVisuals,
        menCategoryVisuals,
        hairCareSubcategories,
        accessorySubcategories,
      }),
    }));
  }, [
    selectedDeptId,
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  ]);
  const currentSubcat = subcategoriesForCurrentDept.find((s) => s.id === selectedSubcatId);

  // Subcategory Key for storing capacity
  const subcatKey = `${selectedDeptId || ''}_${selectedSubcatId || ''}`;

  // Filter products strictly belonging to the selected subcategory
  const productsInCurrentSubcat = useMemo(() => {
    if (!selectedDeptId || !currentSubcat) return [];

    return products.filter((p) => {
      if (p.isArchived) return false;
      if (p.category !== selectedDeptId) return false;

      // Single source of truth matching for Women products
      if (selectedDeptId === 'women') {
        return isProductInWomenCategory(p.subcategory, p.name, currentSubcat.name);
      }

      const normalizedProductSub = normalizeSubcategoryKey(selectedDeptId, p.subcategory);
      if (normalizedProductSub === currentSubcat.id) return true;

      const pSub = (p.subcategory || '').toLowerCase();
      const sId = currentSubcat.id.toLowerCase();
      const sName = currentSubcat.name.toLowerCase();

      return pSub === sName || pSub === sId || pSub.includes(sId) || pSub.includes(sName);
    });
  }, [products, selectedDeptId, currentSubcat]);

  // Scalable total slot capacity for this subcategory (minimum 50)
  const currentSlotCapacity = useMemo(() => {
    const custom = expandedCapacityBySubcat[subcatKey];
    const base = custom && custom >= DEFAULT_MIN_SLOTS ? custom : DEFAULT_MIN_SLOTS;
    return Math.max(base, productsInCurrentSubcat.length);
  }, [expandedCapacityBySubcat, subcatKey, productsInCurrentSubcat.length]);

  // Map products strictly to Item 01 - Item 50+ slots
  const slotsList = useMemo(() => {
    const slots: { slotNumber: number; slotLabel: string; product: Product | null }[] = [];
    const occupiedSlotMap = new Map<number, Product>();
    const unslottedProducts: Product[] = [];

    // First assign products with an explicit slotNumber
    productsInCurrentSubcat.forEach((p) => {
      if (p.slotNumber && p.slotNumber >= 1 && p.slotNumber <= currentSlotCapacity && !occupiedSlotMap.has(p.slotNumber)) {
        occupiedSlotMap.set(p.slotNumber, p);
      } else {
        unslottedProducts.push(p);
      }
    });

    // Next assign any unslotted products to the first empty slots
    let unslottedIdx = 0;
    for (let slotNum = 1; slotNum <= currentSlotCapacity; slotNum++) {
      let prod: Product | null = null;
      if (occupiedSlotMap.has(slotNum)) {
        prod = occupiedSlotMap.get(slotNum)!;
      } else if (unslottedIdx < unslottedProducts.length) {
        prod = unslottedProducts[unslottedIdx];
        unslottedIdx++;
      }

      slots.push({
        slotNumber: slotNum,
        slotLabel: `Item ${slotNum.toString().padStart(2, '0')}`,
        product: prod,
      });
    }

    return slots;
  }, [currentSlotCapacity, productsInCurrentSubcat]);

  // Filtered slots for display (based on search and filter tab)
  const filteredSlots = useMemo(() => {
    return slotsList.filter((s) => {
      // Status filter
      if (slotFilter === 'active' && !s.product) return false;
      if (slotFilter === 'empty' && s.product) return false;

      // Search term
      if (slotSearch.trim()) {
        const query = slotSearch.toLowerCase().trim();
        const matchesLabel = s.slotLabel.toLowerCase().includes(query) || s.slotNumber.toString() === query;
        const matchesProduct = s.product && (
          s.product.name.toLowerCase().includes(query) ||
          s.product.sku?.toLowerCase().includes(query) ||
          s.product.description?.toLowerCase().includes(query)
        );
        return matchesLabel || matchesProduct;
      }

      return true;
    });
  }, [slotsList, slotFilter, slotSearch]);

  const activeProductsCount = useMemo(() => {
    return slotsList.filter((s) => s.product !== null).length;
  }, [slotsList]);

  const emptySlotsCount = currentSlotCapacity - activeProductsCount;

  // Expand capacity by 10 more slots
  const handleExpandCapacity = () => {
    setExpandedCapacityBySubcat((prev) => {
      const current = prev[subcatKey] || DEFAULT_MIN_SLOTS;
      return {
        ...prev,
        [subcatKey]: current + 10,
      };
    });
  };

  // Open Form to Add New Product inside a specific slot (e.g. Item 01 or Item 15)
  const handleOpenAddForSlot = (slotNumber: number) => {
    setActiveSlotNumber(slotNumber);
    setEditingTargetProduct(null);
    setFocusSection('all');
    setFormName('');
    setFormSku('');
    setSkuFeedback(false);
    setFormPrice('');
    setFormSalePrice('');
    setFormDescription('');
    setFormStock(10);
    setFormInventoryAlert(true);
    setFormLowStockThreshold(3);
    setFormImages([
      currentSubcat?.image ||
        (selectedDeptId && currentSubcat
          ? resolveSubcategoryRepresentativeImage(selectedDeptId, currentSubcat.id, resolverSources)
          : MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women),
    ]);
    setFormVideos([]);
    setFormSizes(selectedDeptId === 'herbal-oil' ? [] : ['S', 'M', 'L']);
    setFormSizeVariants([]);
    setFormPackagingType('');
    setFormColors(
      selectedDeptId === 'herbal-oil'
        ? [{ name: 'Amber Glass', hex: '#78350F' }]
        : [{ name: 'Burgundy / Maroon', hex: '#831843' }]
    );
    setFormError(null);
    setIsFormOpen(true);
  };

  // Open Form to Edit a specific slot product
  const handleOpenEditForSlot = (slotNumber: number, p: Product, targetSection: 'all' | 'images' | 'videos' = 'all') => {
    setActiveSlotNumber(slotNumber);
    setEditingTargetProduct(p);
    setFocusSection(targetSection);
    setFormName(p.name);
    setFormSku(p.sku || '');
    setSkuFeedback(false);
    setFormPrice(p.price);
    setFormSalePrice(p.salePrice || '');
    setFormDescription(p.description || '');
    setFormStock(p.stock);
    setFormInventoryAlert(p.inventoryAlertEnabled !== false);
    setFormLowStockThreshold(p.lowStockThreshold ?? 3);
    setFormImages(p.images && p.images.length > 0 ? p.images : []);
    setFormVideos(p.videos || []);
    if (isHairCareCategory(p.category)) {
      const normalizedVars = getEffectiveProductSizeVariants(p);
      setFormSizeVariants(normalizedVars);
      setFormSizes(normalizedVars.map((v) => v.size));
      setFormPackagingType(getEffectivePackagingType(p) || '');
    } else {
      setFormSizeVariants([]);
      setFormPackagingType('');
      setFormSizes(p.sizes && p.sizes.length > 0 ? p.sizes : ['Standard']);
    }
    setFormColors(p.colors && p.colors.length > 0 ? p.colors : [{ name: 'Default', hex: '#111827' }]);
    setFormError(null);
    setIsFormOpen(true);
  };

  // Auto-generate unique SKU based on current product name, category and slot
  const handleAutoGenerateSku = () => {
    const generated = generateProductSku(
      formName,
      selectedDeptId || 'women',
      currentSubcat?.name,
      activeSlotNumber
    );
    setFormSku(generated);
    setSkuFeedback(true);
    setTimeout(() => {
      setSkuFeedback(false);
    }, 2500);
  };

  const [isSavingProduct, setIsSavingProduct] = useState(false);

  // Save product strictly into current department, subcategory & slotNumber
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProduct) return;
    setFormError(null);

    if (!selectedDeptId || !currentSubcat) {
      setFormError('Category is not selected.');
      return;
    }
    if (!formName.trim()) {
      setFormError('Please enter a product name.');
      return;
    }
    if (!formPrice || Number(formPrice) <= 0) {
      setFormError('Please enter a valid price in PKR.');
      return;
    }
    if (formImages.length === 0) {
      setFormError('Please add at least one product photo.');
      return;
    }

    const isHairCare = isHairCareCategory(selectedDeptId);
    if (isHairCare && formSizeVariants.length === 0) {
      setFormError('Please select at least one valid size (ML, G, or KG) for this Hair Care product.');
      return;
    }

    const numPrice = Number(formPrice);
    const numSale = formSalePrice ? Number(formSalePrice) : undefined;
    const baseNumStock = Number(formStock) || 0;
    const numStock = isHairCare
      ? computeTotalStockFromVariants(formSizeVariants, baseNumStock)
      : baseNumStock;

    const slug = formName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const finalSku =
      formSku.trim() ||
      editingTargetProduct?.sku ||
      generateProductSku(
        formName,
        selectedDeptId,
        currentSubcat.name,
        activeSlotNumber
      );

    const rawPayload = {
      ...(editingTargetProduct?.id ? { id: editingTargetProduct.id } : {}),
      name: formName.trim(),
      slug,
      sku: finalSku,
      category: selectedDeptId,
      subcategory: currentSubcat.name,
      slotNumber: activeSlotNumber,
      collection: editingTargetProduct?.collection || 'New Season',
      price: numPrice,
      salePrice: numSale && numSale > 0 && numSale < numPrice ? numSale : undefined,
      stock: numStock,
      lowStockThreshold: formInventoryAlert ? Math.max(1, Number(formLowStockThreshold) || 3) : (editingTargetProduct?.lowStockThreshold || 3),
      inventoryAlertEnabled: formInventoryAlert,
      availability: numStock > 0 ? (numStock <= (formInventoryAlert ? Math.max(1, Number(formLowStockThreshold) || 3) : 3) ? 'low_stock' : 'in_stock') : 'out_of_stock',
      description: formDescription.trim() || `Luxurious ${formName} by ROSHI'S, tailored to perfection.`,
      shortDescription: formDescription.trim() || `${formName} - ${currentSubcat.name} by ROSHI'S.`,
      images: formImages,
      videos: formVideos,
      sizes: isHairCare ? formSizeVariants.map((v) => v.size) : formSizes.length > 0 ? formSizes : ['Standard'],
      ...(isHairCare ? { sizeVariants: formSizeVariants, packagingType: formPackagingType.trim() || undefined } : {}),
      colors: formColors.length > 0 ? formColors : [{ name: 'Default', hex: '#111827' }],
      fabric:
        editingTargetProduct?.fabric ||
        (selectedDeptId === 'herbal-oil'
          ? '100% Pure Cold-Pressed Botanical Oils & Extracts'
          : 'Luxury Combed Cotton / Raw Silk Blend'),
      care:
        editingTargetProduct?.care ||
        (selectedDeptId === 'herbal-oil'
          ? 'Store in a cool, dry place away from direct sunlight.'
          : 'Dry clean recommended or gentle cold hand wash.'),
      rating: editingTargetProduct?.rating || 5,
      reviewCount: editingTargetProduct?.reviewCount || 1,
      badge: numSale ? 'SALE' : 'NEW',
      tags: [currentDept?.name || '', currentSubcat.name, 'Pret', `Item ${activeSlotNumber.toString().padStart(2, '0')}`].filter(Boolean),
      featured: editingTargetProduct?.featured || false,
      newArrival: true,
      createdAt: editingTargetProduct?.createdAt || new Date().toISOString(),
    };
    const payload = isHairCare ? sanitizeHairCareProductVariations(rawPayload) : rawPayload;

    setIsSavingProduct(true);
    try {
      const result = await onSaveProduct(payload);
      if (result && result.ok === false) {
        setFormError(result.error || 'Could not save product to the server database. Your edits were kept.');
        return;
      }
      setIsFormOpen(false);
      setEditingTargetProduct(null);
    } catch (err: any) {
      setFormError(err?.message || 'Unexpected error while saving product. Please try again.');
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Media Handlers for this specific product
  const handleAddImage = () => {
    if (!newImageUrl.trim()) return;
    setFormImages((prev) => [...prev, newImageUrl.trim()]);
    setNewImageUrl('');
  };

  const handleRemoveImage = (index: number) => {
    setFormImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddVideo = () => {
    if (!newVideoUrl.trim()) return;
    if (formVideos.length >= 2) {
      setFormError('You can upload up to 2 videos for this product.');
      return;
    }
    setFormVideos((prev) => [...prev, newVideoUrl.trim()]);
    setNewVideoUrl('');
  };

  const handleRemoveVideo = (index: number) => {
    setFormVideos((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleSize = (size: string) => {
    setFormSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const toggleColor = (color: { name: string; hex: string }) => {
    setFormColors((prev) => {
      const exists = prev.some((c) => c.name === color.name);
      return exists ? prev.filter((c) => c.name !== color.name) : [...prev, color];
    });
  };

  const handleAddCustomColor = () => {
    if (!customColorName.trim()) return;
    setFormColors((prev) => [
      ...prev,
      { name: customColorName.trim(), hex: customColorHex },
    ]);
    setCustomColorName('');
  };

  const handleAddCustomSize = () => {
    const clean = customSizeName.trim();
    if (!clean) return;
    setFormSizes((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setCustomSizeName('');
  };

  // Back Navigation Handlers
  const handleBack = () => {
    if (isFormOpen) {
      setIsFormOpen(false);
      if (onCancelEdit) onCancelEdit();
      return;
    }
    if (selectedSubcatId) {
      setSelectedSubcatId(null);
      setSlotFilter('all');
      setSlotSearch('');
      return;
    }
    if (selectedDeptId) {
      setSelectedDeptId(null);
      return;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Universal Step Header & Breadcrumb */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">
          <span>Add Product System</span>
          {currentDept && (
            <>
              <span>/</span>
              <span className="text-[#B91C1C] font-bold">{currentDept.name}</span>
            </>
          )}
          {currentSubcat && (
            <>
              <span>/</span>
              <span className="text-stone-900 font-bold">{currentSubcat.name}</span>
            </>
          )}
          {selectedSubcatId && !isFormOpen && (
            <>
              <span>/</span>
              <span className="text-emerald-700 font-bold">Item 01–Item {currentSlotCapacity} Slots</span>
            </>
          )}
          {isFormOpen && (
            <>
              <span>/</span>
              <span className="text-emerald-700 font-bold">
                {editingTargetProduct
                  ? `Edit Item ${activeSlotNumber.toString().padStart(2, '0')}`
                  : `Add Item ${activeSlotNumber.toString().padStart(2, '0')}`}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-stone-900">
              {!selectedDeptId && 'Step 1: Choose Main Category'}
              {selectedDeptId && !selectedSubcatId && `Step 2: Choose ${currentDept?.name} Subcategory`}
              {selectedDeptId && selectedSubcatId && !isFormOpen && `${currentDept?.name} → ${currentSubcat?.name} (Item 01–${currentSlotCapacity}+)`}
              {isFormOpen && `Item ${activeSlotNumber.toString().padStart(2, '0')} (${currentDept?.name} → ${currentSubcat?.name})`}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 font-sans mt-0.5">
              {!selectedDeptId && 'Select Women, Western Wear, Men, Kids, Hair Care, or Accessories to begin'}
              {selectedDeptId && !selectedSubcatId && `Select which specific ${currentDept?.name} category to manage`}
              {selectedDeptId && selectedSubcatId && !isFormOpen && `50+ Independent Product Slots. Each item maintains its own synchronized media, details, and inventory.`}
              {isFormOpen && 'Enter product details, upload photos and videos. Everything stays synchronized.'}
            </p>
          </div>

          {/* Easy Back Button */}
          {(selectedDeptId || selectedSubcatId || isFormOpen) && (
            <button
              onClick={handleBack}
              className="self-start sm:self-auto py-2 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 border border-stone-300 shadow-2xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 1: MAIN CATEGORIES (Women, Western Wear, Men, Kids, Hair Care, Accessories) */}
      {/* ========================================================================= */}
      {!selectedDeptId && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {resolvedMainDepartments.map((dept) => {
            const subcats = APPROVED_SUBCATEGORIES[dept.id] || [];
            return (
              <button
                key={dept.id}
                onClick={() => setSelectedDeptId(dept.id)}
                className="group bg-white rounded-2xl border-2 border-stone-200 hover:border-[#B91C1C] overflow-hidden shadow-2xs hover:shadow-xl transition-all text-left flex flex-col justify-between transform hover:-translate-y-1"
              >
                {/* Large Graphical Image */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100">
                  <img
                    src={dept.image}
                    alt={dept.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                  <div className="absolute top-3 left-3">
                    <span className="text-[10px] font-bold px-2.5 py-1 bg-white/95 text-stone-900 rounded-full shadow-xs uppercase tracking-wider">
                      {dept.badge}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h3 className="font-serif text-2xl font-bold tracking-tight">
                      {dept.name}
                    </h3>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <p className="text-xs text-stone-600 leading-relaxed font-sans mb-4">
                    {dept.tagline}
                  </p>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-[#B91C1C] group-hover:text-[#7F1D1D]">
                    <span>{subcats.length} Subcategories</span>
                    <div className="flex items-center gap-1">
                      <span>Open {dept.name}</span>
                      <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* LEVEL 2: SUBCATEGORIES INSIDE SELECTED MAIN CATEGORY                     */}
      {/* ========================================================================= */}
      {selectedDeptId && !selectedSubcatId && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-stone-800">
              Select Subcategory in {currentDept?.name}
            </h3>
            <span className="text-xs font-semibold text-stone-500">
              {subcategoriesForCurrentDept.length} Subcategories Available
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {subcategoriesForCurrentDept.map((subcat) => {
              // Count products in this subcat
              const count = products.filter((p) => {
                if (p.isArchived || p.category !== selectedDeptId) return false;
                if (selectedDeptId === 'women') {
                  return isProductInWomenCategory(p.subcategory, p.name, subcat.name);
                }
                if (normalizeSubcategoryKey(selectedDeptId, p.subcategory) === subcat.id) {
                  return true;
                }
                const pSub = (p.subcategory || '').toLowerCase();
                const sId = subcat.id.toLowerCase();
                const sName = subcat.name.toLowerCase();
                return pSub === sName || pSub === sId || pSub.includes(sId) || pSub.includes(sName);
              }).length;

              return (
                <button
                  key={subcat.id}
                  onClick={() => setSelectedSubcatId(subcat.id)}
                  className="group bg-white rounded-2xl border-2 border-stone-200 hover:border-[#B91C1C] overflow-hidden shadow-2xs hover:shadow-lg transition-all text-left flex flex-col justify-between"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
                    <img
                      src={subcat.image}
                      alt={subcat.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

                    <div className="absolute bottom-2.5 left-3 right-3 text-white">
                      <h4 className="font-serif text-lg font-bold">
                        {subcat.name}
                      </h4>
                    </div>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between">
                    <p className="text-[11px] text-stone-500 line-clamp-1 mb-2 font-sans">
                      {subcat.tagline}
                    </p>

                    <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs font-bold text-stone-700 group-hover:text-[#B91C1C]">
                      <span className="text-[11px] font-mono px-2 py-0.5 bg-stone-100 rounded-full">
                        {count} Active / 50+ Slots
                      </span>
                      <div className="flex items-center gap-1">
                        <span>Open 50 Slots</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LEVEL 3: 50+ PRODUCT SLOTS PER SUBCATEGORY (Item 01 - Item 50+)            */}
      {/* ========================================================================= */}
      {selectedDeptId && selectedSubcatId && !isFormOpen && (
        <div className="space-y-6">
          {/* Subcategory Banner & Quick Actions */}
          <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-[#7F1D1D] rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <img
                src={currentSubcat?.image}
                alt={currentSubcat?.name}
                className="w-20 h-20 rounded-xl object-cover border-2 border-white/30 shrink-0 shadow-md"
              />
              <div>
                <span className="text-xs uppercase tracking-widest text-amber-300 font-semibold block">
                  {currentDept?.name} Subcategory Management
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold">
                  {currentSubcat?.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 bg-white/20 text-white rounded-full">
                    Capacity: {currentSlotCapacity} Product Slots
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 bg-emerald-500/80 text-white rounded-full">
                    {activeProductsCount} Active Items
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-400/80 text-stone-900 rounded-full">
                    {emptySlotsCount} Available Slots
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions Header */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => handleOpenAddForSlot(activeProductsCount + 1 <= currentSlotCapacity ? activeProductsCount + 1 : 1)}
                className="py-3 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center gap-2 border border-emerald-400/30"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Product to Next Slot</span>
              </button>

              <button
                onClick={handleExpandCapacity}
                title="Scale capacity by adding 10 more product slots"
                className="py-3 px-4 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs sm:text-sm font-semibold transition-all border border-white/20 flex items-center gap-1.5"
              >
                <Maximize2 className="w-4 h-4" />
                <span>+10 Slots</span>
              </button>
            </div>
          </div>

          {/* Slots Toolbar & Filters */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <button
                onClick={() => setSlotFilter('all')}
                className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  slotFilter === 'all'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                All Slots ({currentSlotCapacity})
              </button>

              <button
                onClick={() => setSlotFilter('active')}
                className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  slotFilter === 'active'
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Active Products ({activeProductsCount})
              </button>

              <button
                onClick={() => setSlotFilter('empty')}
                className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                  slotFilter === 'empty'
                    ? 'bg-amber-600 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Empty Slots ({emptySlotsCount})
              </button>
            </div>

            {/* Slot Search Input */}
            <div className="relative min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search slot # (e.g. 05) or product..."
                value={slotSearch}
                onChange={(e) => setSlotSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-[#B91C1C]"
              />
              {slotSearch && (
                <button
                  onClick={() => setSlotSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Slot Navigation Jumps */}
          <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
            <span className="font-bold text-stone-800 mr-1 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-500" />
              Quick Jump:
            </span>
            {[
              { label: 'Item 01–10', target: 1 },
              { label: 'Item 11–20', target: 11 },
              { label: 'Item 21–30', target: 21 },
              { label: 'Item 31–40', target: 31 },
              { label: 'Item 41–50', target: 41 },
              ...(currentSlotCapacity > 50
                ? [{ label: `Item 51–${currentSlotCapacity}`, target: 51 }]
                : []),
            ].map((range) => (
              <button
                key={range.label}
                onClick={() => {
                  const elem = document.getElementById(`slot-item-${range.target}`);
                  if (elem) {
                    elem.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className="py-1 px-2.5 bg-white hover:bg-stone-200 border border-stone-300 rounded-lg font-mono text-[11px] font-semibold text-stone-700 transition-colors shadow-2xs"
              >
                {range.label}
              </button>
            ))}
          </div>

          {/* Minimum 50 Product Slots Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredSlots.map((slot) => {
              const { slotNumber, slotLabel, product } = slot;
              const hasProduct = !!product;
              const photosCount = product?.images?.length || 0;
              const videosCount = product?.videos?.length || 0;

              return (
                <div
                  key={slotNumber}
                  id={`slot-item-${slotNumber}`}
                  className={`bg-white rounded-2xl border-2 transition-all flex flex-col justify-between overflow-hidden shadow-2xs hover:shadow-md ${
                    hasProduct
                      ? 'border-stone-200 hover:border-emerald-500'
                      : 'border-dashed border-stone-300 hover:border-[#B91C1C]'
                  }`}
                >
                  {/* Slot Top Header */}
                  <div className="p-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                    <span className="font-mono text-xs font-extrabold px-2.5 py-1 bg-stone-900 text-white rounded-md tracking-wider">
                      {slotLabel}
                    </span>

                    {hasProduct ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full flex items-center gap-1 border border-emerald-300/40">
                        <Check className="w-3 h-3" />
                        <span>Active Item</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2 py-0.5 bg-stone-200/70 text-stone-600 rounded-full border border-stone-300">
                        Empty Slot
                      </span>
                    )}
                  </div>

                  {/* Slot Visual & Details */}
                  {hasProduct && product ? (
                    <>
                      {/* Active Product Media Preview */}
                      <div className="relative aspect-[4/3] w-full bg-stone-100 overflow-hidden group">
                        <img
                          src={product.images[0] || currentSubcat?.image}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        {/* Synchronized Media Indicators */}
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 bg-black/75 text-white rounded-full backdrop-blur-xs flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            <span>{photosCount} Photos</span>
                          </span>

                          {videosCount > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-700 text-white rounded-full backdrop-blur-xs flex items-center gap-1">
                              <Film className="w-3 h-3" />
                              <span>{videosCount} {videosCount === 1 ? 'Video' : 'Videos'}</span>
                            </span>
                          )}
                        </div>

                        {/* Stock Badge */}
                        <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              product.stock > (product.lowStockThreshold || 3)
                                ? 'bg-emerald-600 text-white'
                                : product.stock > 0
                                ? 'bg-amber-600 text-white'
                                : 'bg-red-600 text-white'
                            }`}
                          >
                            {product.stock} in stock
                          </span>
                          {product.inventoryAlertEnabled !== false && product.stock <= (product.lowStockThreshold || 3) && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 bg-amber-400 text-stone-950 rounded-md shadow-xs flex items-center gap-0.5">
                              <Bell className="w-2.5 h-2.5" />
                              Low Stock Alert
                            </span>
                          )}
                        </div>

                        {/* Hover Overlay with Quick Media Buttons (desktop hover; mobile uses buttons below) */}
                        <div className="hidden lg:flex absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center gap-2 p-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEditForSlot(slotNumber, product, 'images')}
                            className="p-2 bg-white/95 text-stone-900 rounded-xl text-xs font-bold shadow-md hover:bg-white flex items-center gap-1"
                            title="Manage Photos"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-[#B91C1C]" />
                            <span>Photos</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditForSlot(slotNumber, product, 'videos')}
                            className="p-2 bg-purple-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-purple-700 flex items-center gap-1"
                            title="Manage Videos"
                          >
                            <Film className="w-3.5 h-3.5" />
                            <span>Videos</span>
                          </button>
                        </div>
                      </div>

                      {/* Product Info */}
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-serif font-bold text-stone-900 text-sm line-clamp-1 mb-1" title={product.name}>
                            {product.name}
                          </h4>

                          <div className="flex items-baseline gap-2 mb-2 font-mono">
                            {product.salePrice ? (
                              <>
                                <span className="text-sm font-bold text-[#B91C1C]">
                                  PKR {product.salePrice.toLocaleString()}
                                </span>
                                <span className="text-[11px] text-stone-400 line-through">
                                  PKR {product.price.toLocaleString()}
                                </span>
                              </>
                            ) : (
                              <span className="text-sm font-bold text-stone-900">
                                PKR {product.price.toLocaleString()}
                              </span>
                            )}
                          </div>

                          {/* SKU Pill */}
                          <div className="flex items-center gap-1.5 mb-2">
                            <span className="font-mono text-[10px] font-medium text-stone-600 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                              SKU: {product.sku}
                            </span>
                          </div>

                          <p className="text-[11px] text-stone-500 line-clamp-2 font-sans mb-3">
                            {product.description || `${product.name} in ${currentSubcat?.name || 'Category'}`}
                          </p>
                        </div>

                        {/* Action Controls for this specific Item */}
                        <div className="pt-3 border-t border-stone-100 space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenEditForSlot(slotNumber, product, 'all')}
                              className="flex-1 py-2 px-3 bg-stone-900 hover:bg-[#B91C1C] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit Product</span>
                            </button>

                            <button
                              onClick={() => setConfirmDeleteTarget({ product, slotLabel })}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-xl transition-colors border border-red-200"
                              title={`Remove ${slotLabel}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditForSlot(slotNumber, product, 'images')}
                              className="py-1.5 px-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium rounded-lg transition-colors flex items-center justify-center gap-1"
                            >
                              <ImageIcon className="w-3 h-3 text-[#B91C1C]" />
                              <span>Upload Photos</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenEditForSlot(slotNumber, product, 'videos')}
                              className="py-1.5 px-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium rounded-lg transition-colors flex items-center justify-center gap-1"
                            >
                              <Film className="w-3 h-3 text-purple-600" />
                              <span>Upload Videos</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    /* Empty Slot Card - Ready to add */
                    <div className="p-6 flex-1 flex flex-col justify-between items-center text-center bg-stone-50/50 min-h-[260px]">
                      <div className="my-auto space-y-2">
                        <div className="w-12 h-12 rounded-2xl bg-stone-100 border border-stone-200 text-stone-400 flex items-center justify-center mx-auto">
                          <Package className="w-6 h-6" />
                        </div>
                        <h4 className="font-serif font-bold text-stone-700 text-sm">
                          {slotLabel} is Ready
                        </h4>
                        <p className="text-[11px] text-stone-500 max-w-[190px] mx-auto leading-relaxed">
                          Add a real product to {currentSubcat?.name || 'this category'} with synchronized photos and videos.
                        </p>
                      </div>

                      <button
                        onClick={() => handleOpenAddForSlot(slotNumber)}
                        className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+ Add Product to {slotLabel}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Empty Search Feedback */}
          {filteredSlots.length === 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-3">
              <Package className="w-10 h-10 text-stone-300 mx-auto" />
              <h4 className="font-serif text-base font-bold text-stone-800">
                No slots match your search "{slotSearch}"
              </h4>
              <button
                onClick={() => {
                  setSlotSearch('');
                  setSlotFilter('all');
                }}
                className="py-2 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold"
              >
                Reset Filter
              </button>
            </div>
          )}

          {/* Bottom Expand Capacity Banner */}
          <div className="bg-stone-100 rounded-2xl p-5 border border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-serif font-bold text-stone-900 text-sm">
                Need more than {currentSlotCapacity} products in {currentSubcat?.name}?
              </h4>
              <p className="text-xs text-stone-500">
                You can easily add 10 more product slots to this subcategory whenever needed.
              </p>
            </div>
            <button
              onClick={handleExpandCapacity}
              className="py-2.5 px-5 bg-stone-900 hover:bg-[#B91C1C] text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add 10 More Slots to {currentSubcat?.name}</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LEVEL 4: PRODUCT UPLOAD / EDIT FORM (Inside Specific Subcategory & Slot)   */}
      {/* ========================================================================= */}
      {isFormOpen && selectedDeptId && currentSubcat && (
        <form onSubmit={handleSave} className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-stone-200">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 bg-stone-900 text-white rounded-md">
                  Item {activeSlotNumber.toString().padStart(2, '0')}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {currentDept?.name} → {currentSubcat.name}
                </span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-stone-900">
                {editingTargetProduct
                  ? `Edit Item ${activeSlotNumber.toString().padStart(2, '0')}: ${editingTargetProduct.name}`
                  : `Add Product to Item ${activeSlotNumber.toString().padStart(2, '0')} (${currentSubcat.name})`}
              </h3>
            </div>
            <button
              type="button"
              onClick={handleBack}
              className="p-2 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-sm flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Section 1 & 2: Device Media Uploader (Photos & Videos with Permanent Device Storage) */}
          <div
            id="form-images-section"
            className={`p-5 rounded-2xl border transition-all space-y-4 ${
              focusSection === 'images'
                ? 'bg-amber-50/50 border-[#B91C1C] ring-2 ring-[#B91C1C]/20'
                : focusSection === 'videos'
                ? 'bg-purple-50/50 border-purple-600 ring-2 ring-purple-600/20'
                : 'bg-stone-50 border-stone-200'
            }`}
          >
            <DeviceMediaUploader
              images={formImages}
              onImagesChange={setFormImages}
              videos={formVideos}
              onVideosChange={setFormVideos}
              maxImages={20}
              maxVideos={5}
              slotLabel={`Item ${activeSlotNumber.toString().padStart(2, '0')}`}
            />
          </div>

          {/* Section 3: Product Name, Price, Sale Price, Stock */}
          <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4">
            <h4 className="font-serif font-bold text-base text-stone-900">
              Product Information
            </h4>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                placeholder={`e.g. Luxury Embroidered ${currentSubcat.name}`}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
                required
              />
            </div>

            {/* Product SKU with Auto-Generate Button */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <Barcode className="w-3.5 h-3.5 text-stone-500" />
                  <span>Product SKU (Stock Keeping Unit)</span>
                  <span className="text-[10px] text-stone-400 font-normal">(Editable)</span>
                </label>
                {skuFeedback && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200 animate-in fade-in">
                    <Check className="w-3 h-3 text-emerald-600" />
                    Auto-generated from Name & Category!
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="e.g. RSH-WMN-EMB-01-4921"
                    value={formSku}
                    onChange={(e) => {
                      setFormSku(e.target.value);
                      setSkuFeedback(false);
                    }}
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-mono text-stone-900 focus:outline-none focus:border-[#B91C1C]"
                  />
                  {formSku && (
                    <button
                      type="button"
                      onClick={() => setFormSku('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-600 rounded"
                      title="Clear SKU"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleAutoGenerateSku}
                  className="py-2.5 px-4 bg-gradient-to-r from-amber-600 to-[#B91C1C] hover:from-amber-700 hover:to-[#991B1B] text-white rounded-xl text-xs font-bold transition-all shadow-xs hover:shadow flex items-center justify-center gap-1.5 shrink-0"
                  title="Auto-generate a unique SKU based on current product name and category"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>Auto-Generate SKU</span>
                </button>
              </div>
              <p className="text-[11px] text-stone-500 font-sans mt-1">
                Creates a unique SKU based on product name and category. You can manually edit or change it if needed.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Price (PKR) *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 5500"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Sale Price (PKR) (Optional)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 4200 (if on discount)"
                  value={formSalePrice}
                  onChange={(e) => setFormSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Stock Units Available *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 10"
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-mono"
                  required
                />
              </div>
            </div>

            {/* Inventory Alert & Threshold Section */}
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="form-inventory-alert-checkbox"
                    checked={formInventoryAlert}
                    onChange={(e) => setFormInventoryAlert(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300 text-[#B91C1C] focus:ring-[#B91C1C] cursor-pointer"
                  />
                  <div>
                    <label
                      htmlFor="form-inventory-alert-checkbox"
                      className="text-xs font-bold text-stone-900 cursor-pointer flex items-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5 text-amber-600" />
                      <span>Enable Inventory Alert</span>
                    </label>
                    <p className="text-[11px] text-stone-500 font-sans mt-0.5">
                      Triggers a notification alert if available stock falls to or below the set threshold quantity.
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    formInventoryAlert
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-stone-100 text-stone-500 border border-stone-200'
                  }`}
                >
                  {formInventoryAlert ? 'Alert Active' : 'Alert Disabled'}
                </span>
              </div>

              {/* Threshold Quantity Input */}
              <div
                className={`pt-3 border-t border-amber-200/70 transition-opacity ${
                  formInventoryAlert ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-800 mb-0.5">
                      Low Stock Alert Threshold *
                    </label>
                    <span className="text-[11px] text-stone-500">
                      Quantity at or below which low-stock notifications are dispatched.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-stone-500">Alert when stock ≤</span>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      placeholder="e.g. 3"
                      value={formLowStockThreshold}
                      onChange={(e) =>
                        setFormLowStockThreshold(
                          e.target.value === '' ? '' : Math.max(1, Number(e.target.value))
                        )
                      }
                      disabled={!formInventoryAlert}
                      className="w-24 px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-sm font-mono text-center focus:outline-none focus:border-[#B91C1C] disabled:bg-stone-100"
                    />
                    <span className="text-xs font-semibold text-stone-600">units</span>
                  </div>
                </div>

                {/* Real-time status preview */}
                {formInventoryAlert && typeof formStock === 'number' && (
                  <div className="mt-2.5 text-[11px] flex items-center gap-1.5 font-medium">
                    {Number(formStock) <= 0 ? (
                      <span className="text-red-700 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        Current stock is 0 (Out of stock). Low-stock alert will trigger immediately upon saving.
                      </span>
                    ) : Number(formStock) <= Number(formLowStockThreshold || 3) ? (
                      <span className="text-amber-700 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        Current stock ({formStock}) is already at or below threshold ({formLowStockThreshold || 3}). Alert notification will trigger upon saving.
                      </span>
                    ) : (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        Healthy stock ({formStock} units). Alert triggers automatically if sales reduce inventory to {formLowStockThreshold || 3} units or fewer.
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Product Description
              </label>
              <textarea
                rows={3}
                placeholder="Fabric details, stitching craft, styling guidance..."
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Section 4: Sizes & Colors */}
          <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4">
            <h4 className="font-serif font-bold text-base text-stone-900">
              Available Sizes & Colors
            </h4>

            {/* Sizes */}
            {isHairCareCategory(selectedDeptId || undefined) ? (
              <HairCareSizeVariationsEditor
                subcategory={currentSubcat?.name || editingTargetProduct?.subcategory || ''}
                sizeVariants={formSizeVariants}
                onSizeVariantsChange={(next) => {
                  setFormSizeVariants(next);
                  setFormSizes(next.map((v) => v.size));
                }}
                packagingType={formPackagingType}
                onPackagingTypeChange={setFormPackagingType}
                basePrice={formPrice}
                baseSalePrice={formSalePrice}
                baseStock={formStock}
                baseSku={formSku}
              />
            ) : (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-2">
                  Sizes (Click to toggle)
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...COMMON_SIZES, ...formSizes])).map((sz) => {
                    const isSel = formSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleSize(sz)}
                        className={`py-1.5 px-3.5 rounded-lg text-xs font-bold border transition-all ${
                          isSel
                            ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                            : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 pt-2.5 mt-2.5 border-t border-stone-200">
                  <input
                    type="text"
                    placeholder="Custom size (e.g. XXL)"
                    value={customSizeName}
                    onChange={(e) => setCustomSizeName(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    className="py-1.5 px-3 bg-stone-700 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 shrink-0"
                  >
                    Add Variation
                  </button>
                </div>
              </div>
            )}

            {/* Colors */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-2">
                Colors (Click to select)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {COMMON_COLORS.map((col) => {
                  const isSel = formColors.some((c) => c.name === col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => toggleColor(col)}
                      className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium border transition-all ${
                        isSel
                          ? 'border-[#B91C1C] bg-white ring-2 ring-[#B91C1C]/20 shadow-xs'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-stone-300 shrink-0"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.name}</span>
                      {isSel && <Check className="w-3 h-3 text-[#B91C1C]" />}
                    </button>
                  );
                })}
              </div>

              {/* Custom Color Input */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-stone-200">
                <input
                  type="color"
                  value={customColorHex}
                  onChange={(e) => setCustomColorHex(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer border border-stone-300 p-0.5 shrink-0"
                />
                <input
                  type="text"
                  placeholder="Custom color name (e.g. Tea Pink)"
                  value={customColorName}
                  onChange={(e) => setCustomColorName(e.target.value)}
                  className="flex-1 min-w-[140px] px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomColor}
                  className="py-1.5 px-3 bg-stone-700 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 shrink-0"
                >
                  Add Custom Color
                </button>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={handleBack}
              disabled={isSavingProduct}
              className="w-full sm:w-auto py-3 px-5 border border-stone-300 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-100 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSavingProduct}
              className={`w-full sm:w-auto py-3 px-8 text-white rounded-xl text-sm font-bold tracking-wide transition-all shadow-md flex items-center justify-center gap-2 ${
                isSavingProduct
                  ? 'bg-emerald-500/80 cursor-wait'
                  : 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer'
              }`}
            >
              {isSavingProduct ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-5 h-5" />
                  <span>
                    {editingTargetProduct
                      ? `Save Changes to Item ${activeSlotNumber.toString().padStart(2, '0')}`
                      : `Save Product to Item ${activeSlotNumber.toString().padStart(2, '0')}`}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Safe Delete Confirmation Modal */}
      {confirmDeleteTarget && (
        <DeleteConfirmModal
          isOpen={true}
          title={`Remove ${confirmDeleteTarget.slotLabel}`}
          itemName={confirmDeleteTarget.product.name}
          message={`Are you sure you want to remove this product from ${confirmDeleteTarget.slotLabel} in ${currentSubcat?.name}? The slot will become available for a new item.`}
          onConfirm={() => {
            onDeleteProduct(confirmDeleteTarget.product);
            setConfirmDeleteTarget(null);
          }}
          onCancel={() => setConfirmDeleteTarget(null)}
        />
      )}
    </div>
  );
};
