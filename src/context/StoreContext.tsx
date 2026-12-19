import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import {
  Product,
  CartItem,
  CustomizedMeasurements,
  Order,
  Review,
  Coupon,
  StoreSettings,
  CollectionItem,
  Subscriber,
  AdminRole,
  ActiveView,
  ProductCategory,
  ShippingAddress,
  OrderStatus,
  WomenCategoryVisual,
  MenCategoryVisual,
  StoreCategory,
  HomepageTopBanner,
  HerbalEssenceSettings,
  CategorySizeChart,
  SizeChartColumn,
  SizeChartRow,
  CustomizedMeasurementOrder,
  CustomizedOrderStatus,
  LoyaltyTier,
  LoyaltyTransaction,
  ToastItem,
  ToastType,
  SimulatedEmailNotification,
  ReturnRequest,
  ReturnRequestItem,
  SaleBannerItem,
  SalePageSettings,
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_COLLECTIONS,
  INITIAL_REVIEWS,
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_STORE_SETTINGS,
  INITIAL_HOMEPAGE_TOP_BANNER,
  INITIAL_HOMEPAGE_TOP_BANNERS,
  INITIAL_HERBAL_ESSENCE_SETTINGS,
} from '../data/mockData';
import { DEFAULT_SALE_BANNERS, DEFAULT_SALE_SETTINGS } from '../data/saleData';
import { DEFAULT_MEN_CATEGORY_VISUALS } from '../data/menCategories';
import { DEFAULT_STORE_CATEGORIES } from '../data/storeCategories';
import { sanitizeSocialLinks } from '../utils/social';
import { DEFAULT_SIZE_CHARTS } from '../data/defaultSizeCharts';
import { DEFAULT_CUSTOMIZED_ORDERS } from '../data/defaultCustomizedOrders';
import { HairCareCategoryItem, DEFAULT_HAIR_CARE_CATEGORY_ITEMS } from '../data/hairCareCategories';
import { AccessoryCategoryItem, DEFAULT_ACCESSORY_CATEGORY_ITEMS } from '../data/accessoriesCategories';
import {
  SaveApiResult,
  persistProductsCatalog,
  loadProductsCatalog,
  fetchProductsFromServer,
  saveProductsToServer,
  saveProductsToServerDetailed,
  saveSingleProductToServer,
  updateSingleProductOnServer,
  deleteSingleProductOnServer,
  fetchStoreStateFromServer,
  saveStoreStateToServer,
  saveStoreStateToServerDetailed,
  createOrderOnServer,
} from '../utils/mediaStorage';
import { isAdminSessionActive } from '../utils/adminAuthBridge';
import { hydrateResponsiveImageRegistry } from '../utils/responsiveImages';
import {
  MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
  SUBCATEGORY_REPRESENTATIVE_IMAGES,
  isLegacyOrStaleCategoryImage,
  normalizeDepartmentKey,
  normalizeSubcategoryKey,
} from '../data/categoryRepresentativeImages';

export const DEFAULT_WOMEN_CATEGORY_VISUALS: Record<string, WomenCategoryVisual> = {
  'kurtas-and-kurtis': {
    id: 'kurtas-and-kurtis',
    name: 'Kurta & Kurtis',
    tagline: 'Single Pret Kurtas & Tunics',
    image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    defaultImage: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    symbol: 'KK',
  },
  'two-piece': {
    id: 'two-piece',
    name: 'Two-Piece',
    tagline: 'Shirt + Trouser Sets',
    image: '/uploads/women_two_piece_1794152932479.jpg',
    defaultImage: '/uploads/women_two_piece_1794152932479.jpg',
    symbol: '2P',
  },
  'three-piece': {
    id: 'three-piece',
    name: 'Three-Piece',
    tagline: 'Shirt + Trouser + Dupatta',
    image: '/uploads/women_three_piece_1794152950480.jpg',
    defaultImage: '/uploads/women_three_piece_1794152950480.jpg',
    symbol: '3P',
  },
  'western': {
    id: 'western',
    name: 'Western',
    tagline: 'Modern Tunics, Tops & Dresses',
    image: SUBCATEGORY_REPRESENTATIVE_IMAGES.women.western.image,
    defaultImage: SUBCATEGORY_REPRESENTATIVE_IMAGES.women.western.image,
    symbol: 'WS',
  },
  'cord-set': {
    id: 'cord-set',
    name: 'Cord Set',
    tagline: 'Monochrome & Printed Pairs',
    image: '/uploads/women_cord_set_1794152965490.jpg',
    defaultImage: '/uploads/women_cord_set_1794152965490.jpg',
    symbol: 'CS',
  },
  'inner-wear': {
    id: 'inner-wear',
    name: 'Inner Wear',
    tagline: 'Silks, Camisoles & Underslips',
    image: '/uploads/women_inner_wear_1794152980303.jpg',
    defaultImage: '/uploads/women_inner_wear_1794152980303.jpg',
    symbol: 'IW',
  },
  'bottom': {
    id: 'bottom',
    name: 'Bottom',
    tagline: 'Trousers, Shalwars & Pants',
    image: '/uploads/women_bottom_1794153013205.jpg',
    defaultImage: '/uploads/women_bottom_1794153013205.jpg',
    symbol: 'BT',
  },
  // Backward compatibility keys
  'eastern-pret': {
    id: 'eastern-pret',
    name: 'Kurta & Kurtis',
    tagline: 'Single Pret Kurtas & Tunics',
    image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    defaultImage: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    symbol: 'KK',
  },
  'kurtas-kurtis': {
    id: 'kurtas-kurtis',
    name: 'Kurta & Kurtis',
    tagline: 'Single Pret Kurtas & Tunics',
    image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    defaultImage: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    symbol: 'KK',
  },
  'co-ord-sets': {
    id: 'co-ord-sets',
    name: 'Cord Set',
    tagline: 'Monochrome & Printed Pairs',
    image: '/uploads/women_cord_set_1794152965490.jpg',
    defaultImage: '/uploads/women_cord_set_1794152965490.jpg',
    symbol: 'CS',
  },
  'innerwear': {
    id: 'innerwear',
    name: 'Inner Wear',
    tagline: 'Silks, Camisoles & Underslips',
    image: '/uploads/women_inner_wear_1794152980303.jpg',
    defaultImage: '/uploads/women_inner_wear_1794152980303.jpg',
    symbol: 'IW',
  },
  'inner': {
    id: 'inner',
    name: 'Inner Wear',
    tagline: 'Silks, Camisoles & Underslips',
    image: '/uploads/women_inner_wear_1794152980303.jpg',
    defaultImage: '/uploads/women_inner_wear_1794152980303.jpg',
    symbol: 'IW',
  },
};

export const DEFAULT_MAIN_CATEGORY_IMAGES: Record<string, string> = {
  ...MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
};

export interface FilterState {
  category: ProductCategory | 'all';
  subcategory: string | null;
  collection: string | null;
  fabric: string | null;
  sizes: string[];
  colors: string[];
  minPrice: number;
  maxPrice: number;
  availability: 'all' | 'in_stock';
  sortBy: 'featured' | 'newest' | 'price-low' | 'price-high' | 'bestseller';
}

const DEFAULT_FILTERS: FilterState = {
  category: 'all',
  subcategory: null,
  collection: null,
  fabric: null,
  sizes: [],
  colors: [],
  minPrice: 0,
  maxPrice: 25000,
  availability: 'all',
  sortBy: 'featured',
};

interface StoreContextType {
  products: Product[];
  collections: CollectionItem[];
  cart: CartItem[];
  wishlist: string[];
  orders: Order[];
  reviews: Review[];
  coupons: Coupon[];
  subscribers: Subscriber[];
  storeSettings: StoreSettings;
  activeView: ActiveView;
  selectedProductId: string | null;
  quickViewProduct: Product | null;
  sizeGuideModalOpen: boolean;
  sizeGuideCategory: ProductCategory;
  searchQuery: string;
  filters: FilterState;
  appliedCoupon: Coupon | null;
  lastPlacedOrder: Order | null;
  adminRole: AdminRole;
  toasts: ToastItem[];
  cartCount: number;
  cartSubtotal: number;
  cartShipping: number;
  cartDiscount: number;
  cartTotal: number;

  // Navigation
  navigate: (view: ActiveView, productId?: string, categoryFilter?: ProductCategory | 'all', subcategoryFilter?: string | null) => void;
  setSearchQuery: (query: string) => void;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  resetFilters: () => void;

  // Cart
  addToCart: (product: Product, size: string, color: string, quantity?: number, customizedMeasurements?: CustomizedMeasurements) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;

  // Wishlist
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Modals & UI
  setQuickViewProduct: (product: Product | null) => void;
  openSizeGuide: (category?: ProductCategory) => void;
  closeSizeGuide: () => void;
  isSupportChatOpen: boolean;
  setIsSupportChatOpen: (open: boolean) => void;
  // Compare Products (up to 3 items)
  compareProductIds: string[];
  toggleCompareProduct: (productId: string) => void;
  isInCompare: (productId: string) => boolean;
  clearCompare: () => void;
  isCompareModalOpen: boolean;
  setIsCompareModalOpen: (open: boolean) => void;

  // Recently Viewed Products (Session-based)
  recentlyViewedIds: string[];
  addToRecentlyViewed: (productId: string) => void;
  clearRecentlyViewed: () => void;
  showToast: (message: string, type?: ToastType, extra?: Partial<Omit<ToastItem, 'id' | 'message' | 'type'>>) => void;
  removeToast: (id: string) => void;
  notifyOrderStatusUpdate: (params: {
    orderId: string;
    previousStatus: OrderStatus;
    newStatus: OrderStatus;
    note?: string;
    trackingNumber?: string;
  }) => void;
  advanceOrderStatusDemo: (orderId?: string) => void;

  // Automated Email Notification System Simulation
  simulatedEmails: SimulatedEmailNotification[];
  activeSimulatedEmail: SimulatedEmailNotification | null;
  setActiveSimulatedEmail: (email: SimulatedEmailNotification | null) => void;
  clearSimulatedEmails: () => void;

  // Checkout & Customer
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  placeOrder: (shippingAddress: ShippingAddress, paymentMethod: 'cod' | 'bank_transfer' | 'card') => Promise<Order>;
  addReview: (review: Omit<Review, 'id' | 'date' | 'isApproved'>) => void;
  subscribeNewsletter: (email: string) => { success: boolean; message: string };

  // Order Tracking
  trackingOrderId: string | null;
  setTrackingOrderId: (id: string | null) => void;

  // Loyalty Points System
  loyaltyPoints: number;
  loyaltyTier: LoyaltyTier;
  loyaltyLifetimePoints: number;
  loyaltyHistory: LoyaltyTransaction[];
  calculateOrderPoints: (amount: number) => number;
  redeemLoyaltyPoints: (points: number) => { success: boolean; message: string; couponCode?: string };

  // Admin
  setAdminRole: (role: AdminRole) => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<SaveApiResult<Product>>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<SaveApiResult<Product>>;
  duplicateProduct: (id: string) => Promise<SaveApiResult<Product>>;
  deleteProduct: (id: string) => Promise<SaveApiResult<void>>;
  toggleProductArchive: (id: string) => Promise<SaveApiResult<Product>>;
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  submitReturnRequest: (
    orderId: string,
    requestData: {
      items: ReturnRequestItem[];
      overallReason: string;
      customerNotes?: string;
      preferredPickupMethod: 'courier_pickup' | 'atelier_dropoff';
    }
  ) => Promise<string>;
  updateReviewApproval: (reviewId: string, approved: boolean) => void;
  deleteReview: (reviewId: string) => void;
  addCoupon: (coupon: Coupon) => void;
  toggleCouponActive: (code: string) => void;
  deleteCoupon: (code: string) => void;
  updateStoreSettings: (settings: Partial<StoreSettings>) => Promise<SaveApiResult<StoreSettings>>;
  refreshStoreFromServer: (force?: boolean) => Promise<void>;

  // Women Category Visuals Management
  womenCategoryVisuals: Record<string, WomenCategoryVisual>;
  updateWomenCategoryVisual: (id: string, image: string) => void;
  removeWomenCategoryVisual: (id: string) => void;
  resetWomenCategoryVisual: (id: string) => void;
  resetAllWomenCategoryVisuals: () => void;

  // Men Category Visuals Management (Universal System)
  menCategoryVisuals: Record<string, MenCategoryVisual>;
  updateMenCategoryVisual: (id: string, image: string) => void;
  removeMenCategoryVisual: (id: string) => void;
  resetMenCategoryVisual: (id: string) => void;
  resetAllMenCategoryVisuals: () => void;
  addMenCategoryImage: (id: string, imageUrl: string) => void;
  removeMenCategoryImageItem: (id: string, index: number) => void;
  setMenCategoryPrimaryImage: (id: string, imageUrl: string) => void;

  // Dynamic Category Management System
  categories: StoreCategory[];
  addCategory: (categoryData: Omit<StoreCategory, 'id'> & { id?: string }) => void;
  updateCategory: (id: string, updates: Partial<StoreCategory>) => void;
  deleteCategory: (id: string) => void;

  // Coming Soon Management System
  mainCategoryComingSoon: Record<string, boolean>;
  updateMainCategoryComingSoon: (categoryKey: string, isComingSoon: boolean) => void;
  isCategoryComingSoon: (category: string, subcategoryOrName?: string | null) => boolean;

  // Main Category & Subcategory Dedicated Image Management System
  mainCategoryImages: Record<string, string>;
  updateMainCategoryImage: (categoryId: string, imageUrl: string) => Promise<void>;
  removeMainCategoryImage: (categoryId: string) => Promise<void>;
  subcategoryImages: Record<string, string>;
  updateSubcategoryImage: (subcategoryId: string, imageUrl: string, department?: string) => Promise<void>;
  removeSubcategoryImage: (subcategoryId: string, department?: string) => Promise<void>;

  // Homepage Top Promotional Banner Management (Multi-banner with Order & Scheduling)
  homepageTopBanners: HomepageTopBanner[];
  updateHomepageTopBanner: (idOrUpdates: string | Partial<HomepageTopBanner>, maybeUpdates?: Partial<HomepageTopBanner>) => void;
  addHomepageTopBanner: (banner: Omit<HomepageTopBanner, 'id' | 'order'>) => void;
  deleteHomepageTopBanner: (id: string) => void;
  reorderHomepageTopBanners: (id: string, direction: 'up' | 'down') => void;
  resetHomepageTopBanners: () => void;
  // Backward compatibility alias for single banner:
  homepageTopBanner: HomepageTopBanner;
  resetHomepageTopBanner: () => void;

  // Herbal Essence Oil Section Management
  herbalEssenceSettings: HerbalEssenceSettings;
  updateHerbalEssenceSettings: (updates: Partial<HerbalEssenceSettings>) => void;
  resetHerbalEssenceSettings: () => void;

  // Hair Care Subcategories Media Management (Hair Oil, Shampoo, Conditioner, Serum, Hair Mask, Hair Protein)
  hairCareSubcategories: HairCareCategoryItem[];
  updateHairCareSubcategory: (subcategoryId: string, updates: Partial<HairCareCategoryItem>) => void;
  resetHairCareSubcategories: (subcategoryId?: string) => void;

  // Other Accessories Subcategories Image Management (10 Official Subcategories)
  accessorySubcategories: AccessoryCategoryItem[];
  updateAccessorySubcategory: (subcategoryId: string, updates: Partial<AccessoryCategoryItem>) => void;
  resetAccessorySubcategory: (subcategoryId?: string) => void;

  // Collections Management (Explore Our Collection)
  addCollection: (col: Omit<CollectionItem, 'id'>) => void;
  updateCollection: (id: string, updates: Partial<CollectionItem>) => void;
  deleteCollection: (id: string) => void;
  toggleCollectionEnabled: (id: string) => void;
  reorderCollections: (id: string, direction: 'up' | 'down') => void;
  resetCollections: () => void;

  // Size Charts
  sizeCharts: CategorySizeChart[];
  addSizeChart: (chart: Omit<CategorySizeChart, 'id' | 'updatedAt'>) => CategorySizeChart;
  updateSizeChart: (id: string, updates: Partial<CategorySizeChart>) => void;
  deleteSizeChart: (id: string) => void;
  duplicateSizeChart: (id: string, newTitle?: string, newCategory?: string) => CategorySizeChart;
  publishSizeChart: (id: string, isPublished: boolean) => void;
  resetSizeCharts: () => void;
  getSizeChartForCategory: (category: string) => CategorySizeChart | undefined;

  // Customized Measurement Orders
  customizedOrders: CustomizedMeasurementOrder[];
  addCustomizedOrder: (
    order: Omit<CustomizedMeasurementOrder, 'id' | 'createdAt' | 'updatedAt' | 'status'> & {
      status?: CustomizedOrderStatus;
    }
  ) => CustomizedMeasurementOrder;
  updateCustomizedOrderStatus: (id: string, status: CustomizedOrderStatus) => void;
  updateCustomizedOrderNotes: (id: string, notes: string) => void;
  deleteCustomizedOrder: (id: string) => void;

  // Dedicated SALE Page Management
  saleBanners: SaleBannerItem[];
  salePageSettings: SalePageSettings;
  updateSaleBanners: (banners: SaleBannerItem[]) => void;
  updateSalePageSettings: (settings: Partial<SalePageSettings>) => void;
  saveSaleManagement: (banners: SaleBannerItem[], settings: SalePageSettings) => Promise<boolean>;
  resetSaleManagement: () => void;

  // Sale Products Management
  toggleProductOnSale: (productId: string, isOnSale: boolean, salePrice?: number) => void;
  updateSaleProduct: (productId: string, updates: Partial<Product>) => void;
  batchUpdateProducts: (updatedProducts: Product[]) => Promise<boolean>;
}

export const getInitialNavState = (): {
  view: ActiveView;
  category: ProductCategory | 'all';
  subcategory: string | null;
} => {
  if (typeof window === 'undefined') return { view: 'home', category: 'all', subcategory: null };
  const raw = (window.location.pathname || '') + (window.location.hash || '');
  const lower = raw.toLowerCase();

  const safeDecode = (val: string | undefined | null): string | null => {
    if (!val) return null;
    try {
      return decodeURIComponent(val);
    } catch {
      return val;
    }
  };

  // Standalone pages
  if (lower.includes('/sale') || lower.includes('#/sale') || lower.includes('#sale')) {
    return { view: 'sale', category: 'all', subcategory: null };
  }
  if (lower.includes('/checkout') || lower.includes('#checkout')) {
    return { view: 'checkout', category: 'all', subcategory: null };
  }
  if (lower.includes('/order-success') || lower.includes('#order-success')) {
    return { view: 'order-success', category: 'all', subcategory: null };
  }
  if (lower.includes('/product/') || lower.includes('#/product/') || lower.includes('#product/')) {
    return { view: 'product-detail', category: 'all', subcategory: null };
  }
  if (
    lower.includes('/order-tracking') ||
    lower.includes('#/order-tracking') ||
    lower.includes('#order-tracking') ||
    lower.includes('/track') ||
    lower.includes('#/track') ||
    lower.includes('#track')
  ) {
    return { view: 'order-tracking', category: 'all', subcategory: null };
  }
  if (lower.includes('/cart') || lower.includes('#cart')) {
    return { view: 'cart', category: 'all', subcategory: null };
  }
  if (lower.includes('/account') || lower.includes('#account')) {
    return { view: 'account', category: 'all', subcategory: null };
  }
  if (lower.includes('/wishlist') || lower.includes('#wishlist')) {
    return { view: 'wishlist', category: 'all', subcategory: null };
  }
  if (lower.includes('/admin') || lower.includes('#admin')) {
    return { view: 'admin', category: 'all', subcategory: null };
  }
  if (lower.includes('/new-arrivals') || lower.includes('#/new-arrivals') || lower.includes('#new-arrivals')) {
    return { view: 'new-arrivals', category: 'all', subcategory: null };
  }
  if (lower.includes('/bestsellers') || lower.includes('#/bestsellers') || lower.includes('#bestsellers') || lower.includes('/best-sellers') || lower.includes('#best-sellers')) {
    return { view: 'bestsellers', category: 'all', subcategory: null };
  }
  if (lower.includes('/collections') || lower.includes('#/collections') || lower.includes('#collections')) {
    return { view: 'collections', category: 'all', subcategory: null };
  }
  if (lower.includes('/shipping-policy') || lower.includes('#shipping-policy') || lower.includes('/shipping-and-delivery')) {
    return { view: 'shipping-policy', category: 'all', subcategory: null };
  }
  if (lower.includes('/return-policy') || lower.includes('#return-policy') || lower.includes('/returns-and-exchanges') || lower.includes('/returns')) {
    return { view: 'return-policy', category: 'all', subcategory: null };
  }
  if (lower.includes('/faq') || lower.includes('#faq')) {
    return { view: 'faq', category: 'all', subcategory: null };
  }
  if (lower.includes('/privacy-policy') || lower.includes('#privacy-policy') || lower.includes('/privacy')) {
    return { view: 'privacy-policy', category: 'all', subcategory: null };
  }
  if (lower.includes('/terms') || lower.includes('#terms')) {
    return { view: 'terms', category: 'all', subcategory: null };
  }
  if (lower.includes('/about') || lower.includes('#about') || lower.includes('/our-story') || lower.includes('#our-story')) {
    return { view: 'about', category: 'all', subcategory: null };
  }
  if (lower.includes('/contact') || lower.includes('#contact')) {
    return { view: 'contact', category: 'all', subcategory: null };
  }

  // 1. Accessories category or subcategory (checked first before men/women sub-genders)
  if (lower.includes('/accessories') || lower.includes('#/accessories') || lower.includes('#accessories')) {
    const matchAccessories = raw.match(/(?:\/|#\/)accessories\/([^/?#]+)/i);
    const slug = safeDecode(matchAccessories && matchAccessories[1] ? matchAccessories[1] : null);
    return { view: 'accessories', category: 'accessories', subcategory: slug && slug.toLowerCase() !== 'all' ? slug : null };
  }

  // 2. Hair care category or subcategory
  if (
    lower.includes('/herbal-oil') ||
    lower.includes('#/herbal-oil') ||
    lower.includes('/haircare') ||
    lower.includes('#haircare') ||
    lower.includes('/hair-care') ||
    lower.includes('#/hair-care')
  ) {
    const matchHairCare = raw.match(/(?:\/|#\/)(?:hair-care|herbal-oil|haircare)\/([^/?#]+)/i);
    const slug = safeDecode(matchHairCare && matchHairCare[1] ? matchHairCare[1] : null);
    return { view: 'herbal-oil', category: 'herbal-oil', subcategory: slug };
  }

  // 3. Kids category or subcategory
  if (lower.includes('/kids') || lower.includes('#/kids') || lower.includes('#kids')) {
    const matchKids = raw.match(/(?:\/|#\/)kids\/([^/?#]+)/i);
    const slug = safeDecode(matchKids && matchKids[1] ? matchKids[1] : null);
    return { view: 'kids', category: 'kids', subcategory: slug };
  }

  // 3b. Western Wear category or subcategory
  if (
    lower.includes('/western-wear') ||
    lower.includes('#/western-wear') ||
    lower.includes('#western-wear') ||
    lower.includes('/western') ||
    lower.includes('#western')
  ) {
    const matchWestern = raw.match(/(?:\/|#\/)(?:western-wear|western)\/([^/?#]+)/i);
    const slug = safeDecode(matchWestern && matchWestern[1] ? matchWestern[1] : null);
    return { view: 'western-wear', category: 'western-wear', subcategory: slug };
  }

  // 4. Women category or subcategory (exclude accessories)
  if (!lower.includes('accessories') && (lower.includes('/women') || lower.includes('#/women') || lower.includes('#women'))) {
    const matchWomen = raw.match(/(?:\/|#\/)women\/([^/?#]+)/i);
    const slug = safeDecode(matchWomen && matchWomen[1] ? matchWomen[1] : null);
    return { view: 'women', category: 'women', subcategory: slug };
  }

  // 5. Men category or subcategory (exclude accessories and women)
  if (!lower.includes('accessories') && !lower.includes('women') && (lower.includes('/men') || lower.includes('#/men') || lower.includes('#men'))) {
    const matchMen = raw.match(/(?:\/|#\/)men\/([^/?#]+)/i);
    const slug = safeDecode(matchMen && matchMen[1] ? matchMen[1] : null);
    return { view: 'men', category: 'men', subcategory: slug };
  }

  if (lower.includes('/shop') || lower.includes('#shop')) {
    return { view: 'shop', category: 'all', subcategory: null };
  }

  return { view: 'home', category: 'all', subcategory: null };
};

// Canonical 7 Women Subcategories in exact approved order:
// Kurta & Kurtis, Two-Piece, Three-Piece, Western, Cord Set, Inner Wear, Bottom
const ensureCanonicalWomenCategories = (catList: StoreCategory[]): StoreCategory[] => {
  const CANONICAL_WOMEN = [
    {
      id: 'kurtas-and-kurtis',
      name: 'Kurta & Kurtis',
      department: 'women' as const,
      tagline: 'Single Pret Kurtas & Tunics',
      description: 'Graceful silhouettes tailored in pure lawn, chanderi, and jacquard for effortless occasion styling.',
      symbol: 'KK',
      order: 1,
      image: '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    },
    {
      id: 'two-piece',
      name: 'Two-Piece',
      department: 'women' as const,
      tagline: 'Shirt + Trouser Sets',
      description: 'Harmonious ready-to-wear kurta and trouser pairings in breathable seasonal fabrics.',
      symbol: '2P',
      order: 2,
      image: '/uploads/women_two_piece_1794152932479.jpg',
    },
    {
      id: 'three-piece',
      name: 'Three-Piece',
      department: 'women' as const,
      tagline: 'Shirt + Trouser + Dupatta',
      description: 'Full formal and semi-formal ensembles with organza, silk, or chiffon dupattas.',
      symbol: '3P',
      order: 3,
      image: '/uploads/women_three_piece_1794152950480.jpg',
    },
    {
      id: 'western',
      name: 'Western',
      department: 'women' as const,
      tagline: 'Modern Tunics, Tops & Dresses',
      description: 'Contemporary Western pret, tailored cuts, flowing dresses, and effortless casual layering.',
      symbol: 'WS',
      order: 4,
      image: SUBCATEGORY_REPRESENTATIVE_IMAGES.women.western.image,
    },
    {
      id: 'cord-set',
      name: 'Cord Set',
      department: 'women' as const,
      tagline: 'Monochrome & Printed Pairs',
      description: 'Chic modern coordinates with tailored trousers and relaxed shirts for contemporary ease.',
      symbol: 'CS',
      order: 5,
      image: '/uploads/women_cord_set_1794152965490.jpg',
    },
    {
      id: 'inner-wear',
      name: 'Inner Wear',
      department: 'women' as const,
      tagline: 'Silks, Camisoles & Underslips',
      description: 'Premium breathable cotton camisoles, pure silk slips, and invisible shaping inner garments.',
      symbol: 'IW',
      order: 6,
      image: '/uploads/women_inner_wear_1794152980303.jpg',
    },
    {
      id: 'bottom',
      name: 'Bottom',
      department: 'women' as const,
      tagline: 'Trousers, Shalwars & Pants',
      description: 'Tailored raw silk trousers, denim jeans, flowing palazzos, and comfortable churidar leggings.',
      symbol: 'BT',
      order: 7,
      image: '/uploads/women_bottom_1794153013205.jpg',
    },
  ];

  const nonWomen = catList.filter((c) => c.department !== 'women');
  const existingWomen = catList.filter((c) => c.department === 'women');

  const standardizedWomen: StoreCategory[] = CANONICAL_WOMEN.map((canon, idx) => {
    const existing = existingWomen.find(
      (c) =>
        c.id === canon.id ||
        c.name.toLowerCase() === canon.name.toLowerCase() ||
        (canon.id === 'kurtas-and-kurtis' && (c.id === 'eastern-pret' || c.id === 'kurtas-shirts')) ||
        (canon.id === 'two-piece' && c.name.toLowerCase().includes('2-piece')) ||
        (canon.id === 'three-piece' && c.name.toLowerCase().includes('3-piece')) ||
        (canon.id === 'western' && (c.id === 'dresses' || c.id === 'tops')) ||
        (canon.id === 'cord-set' && (c.id === 'co-ord-sets' || c.name.toLowerCase().includes('co-ord'))) ||
        (canon.id === 'inner-wear' && (c.id === 'innerwear' || c.name.toLowerCase().includes('inner')))
    );
    const validExistingImg =
      existing?.image && !isLegacyOrStaleCategoryImage(existing.image, { department: 'women', subcategoryId: canon.id })
        ? existing.image
        : canon.image;
    return {
      ...canon,
      image: validExistingImg,
      tagline: existing?.tagline || canon.tagline,
      description: existing?.description || canon.description,
      comingSoon: existing?.comingSoon ?? false,
      order: idx + 1,
      subcategories: existing?.subcategories || [],
    };
  });

  // Clean remaining departments (western-wear, men, kids, herbal-oil) and backfill any missing canonical entries
  const existingOtherDepts = nonWomen.filter(
    (c) =>
      c.department !== 'accessories' &&
      !(c.department === 'men' && (c.id === 'kurtas-and-kurtis' || c.id === 'prince-coat' || c.id === 'print-coat' || c.id === 'shalwar-suit'))
  );
  const cleanedOtherDepts: StoreCategory[] = existingOtherDepts.map((c) => {
    const dept = normalizeDepartmentKey(c.department);
    const canonSubId = normalizeSubcategoryKey(dept, c.id || c.name);
    const canonicalFallback =
      SUBCATEGORY_REPRESENTATIVE_IMAGES[dept]?.[canonSubId]?.image || c.image;
    const isStale = isLegacyOrStaleCategoryImage(c.image, { department: dept, subcategoryId: canonSubId });
    return {
      ...c,
      image: isStale ? canonicalFallback : c.image,
      comingSoon: c.comingSoon ?? false,
    };
  });
  const otherDefaultItems = DEFAULT_STORE_CATEGORIES.filter(
    (c) => c.department !== 'women' && c.department !== 'accessories'
  );
  const existingOtherIds = new Set(cleanedOtherDepts.map((c) => `${c.department}:${c.id}`));
  otherDefaultItems.forEach((def) => {
    if (!existingOtherIds.has(`${def.department}:${def.id}`)) {
      cleanedOtherDepts.push({ ...def, comingSoon: def.comingSoon ?? false });
    }
  });

  // Sanitize accessories to ensure ONLY the 10 official subcategories are present
  const CANONICAL_ACCESSORIES = DEFAULT_STORE_CATEGORIES.filter((c) => c.department === 'accessories');
  const existingAccessories = nonWomen.filter((c) => c.department === 'accessories');

  const standardizedAccessories: StoreCategory[] = CANONICAL_ACCESSORIES.map((canon, idx) => {
    const existing = existingAccessories.find(
      (c) =>
        c.id === canon.id ||
        c.name.toLowerCase() === canon.name.toLowerCase() ||
        (canon.id === 'jewellery' && (c.id === 'jewelry' || c.name.toLowerCase() === 'jewelry')) ||
        (canon.id === 'bags' && (c.id === 'handbags' || c.name.toLowerCase().includes('handbag')))
    );
    const validExistingImg =
      existing?.image && !isLegacyOrStaleCategoryImage(existing.image, { department: 'accessories', subcategoryId: canon.id })
        ? existing.image
        : canon.image;
    return {
      ...canon,
      image: validExistingImg,
      tagline: existing?.tagline || canon.tagline,
      description: existing?.description || canon.description,
      comingSoon: existing?.comingSoon ?? false,
      order: idx + 1,
      subcategories: existing?.subcategories || [],
    };
  });

  return [...standardizedWomen, ...cleanedOtherDepts, ...standardizedAccessories];
};

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const initialNav = getInitialNavState();

  // Products - updated for Men, Kids, Hair Care, Women Innerwear, and Women Bottom subcategories
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_products_v20');
      if (saved) return JSON.parse(saved);
      // Initialize with corrected INITIAL_PRODUCTS
      return INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  // Server hydration guard: prevents premature auto-saves from overwriting server DB on page load
  const isServerHydratedRef = useRef(false);
  const hasServerProductsLoadedRef = useRef(false);
  const lastSyncAtRef = useRef(0);
  const refreshInFlightRef = useRef(false);

  const applyServerSnapshot = useCallback((serverCatalog: any[] | null, serverState: Record<string, any> | null) => {
    if (Array.isArray(serverCatalog)) {
      hasServerProductsLoadedRef.current = true;
      setProducts(serverCatalog);
      try {
        localStorage.setItem('roshis_products_v20', JSON.stringify(serverCatalog));
      } catch {
        // Ignore localStorage quota overflow
      }
      persistProductsCatalog(serverCatalog);
    }

    if (serverState && typeof serverState === 'object') {
          if (Array.isArray(serverState.categories) && serverState.categories.length > 0) {
            const sanitized = serverState.categories.map((c: any) => {
              if (c.id === 'prince-coat' || c.name === 'Prince Coat' || c.name === 'Print Coat') {
                return {
                  ...c,
                  id: 'denim-jeans',
                  name: 'Denim & Jeans',
                  tagline: 'Raw Selvedge & Tailored Stretch',
                  image: SUBCATEGORY_REPRESENTATIVE_IMAGES.men['denim-jeans'].image,
                  symbol: 'DJ',
                };
              }
              return c;
            });
            setCategories(ensureCanonicalWomenCategories(sanitized));
          }
          if (Array.isArray(serverState.collections) && serverState.collections.length > 0) {
            setCollections(serverState.collections);
          }
          if (Array.isArray(serverState.homepageTopBanners) && serverState.homepageTopBanners.length > 0) {
            setHomepageTopBanners(serverState.homepageTopBanners);
          }
          if (serverState.herbalEssenceSettings && typeof serverState.herbalEssenceSettings === 'object') {
            setHerbalEssenceSettings(serverState.herbalEssenceSettings);
          }
          if (serverState.storeSettings && typeof serverState.storeSettings === 'object') {
            setStoreSettings((prev) => {
              const merged = {
                ...prev,
                ...serverState.storeSettings,
                allowCashOnDelivery: true,
                allowBankTransfer: false,
                allowOnlineCard: false,
                socialLinks: sanitizeSocialLinks({
                  ...(prev.socialLinks || {}),
                  ...(serverState.storeSettings.socialLinks || {}),
                }),
              };
              if (!merged.collectionsBannerImage || merged.collectionsBannerImage.includes('unsplash.com')) {
                merged.collectionsBannerImage = INITIAL_STORE_SETTINGS.collectionsBannerImage;
              }
              if (!merged.bestsellersBannerImage || merged.bestsellersBannerImage.includes('unsplash.com')) {
                merged.bestsellersBannerImage = INITIAL_STORE_SETTINGS.bestsellersBannerImage;
              }
              if (!merged.newArrivalsBannerImage || merged.newArrivalsBannerImage.includes('unsplash.com')) {
                merged.newArrivalsBannerImage = INITIAL_STORE_SETTINGS.newArrivalsBannerImage;
              }
              if (merged.categoryVisuals && typeof merged.categoryVisuals === 'object') {
                const cleanVisuals: Record<string, any> = { ...merged.categoryVisuals };
                Object.keys(cleanVisuals).forEach((k) => {
                  const dept = normalizeDepartmentKey(k);
                  const currentImg = cleanVisuals[k]?.image;
                  if (isLegacyOrStaleCategoryImage(currentImg, { department: dept })) {
                    cleanVisuals[k] = {
                      ...cleanVisuals[k],
                      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES[dept],
                    };
                  }
                });
                merged.categoryVisuals = cleanVisuals;
              }
              return merged;
            });
          }
          if (serverState.womenCategoryVisuals && typeof serverState.womenCategoryVisuals === 'object') {
            const cleanWomen: Record<string, any> = { ...serverState.womenCategoryVisuals };
            Object.keys(DEFAULT_WOMEN_CATEGORY_VISUALS).forEach((k) => {
              const def = DEFAULT_WOMEN_CATEGORY_VISUALS[k];
              if (cleanWomen[k]) {
                const subId = normalizeSubcategoryKey('women', k);
                const isStale = isLegacyOrStaleCategoryImage(cleanWomen[k].image, { department: 'women', subcategoryId: subId });
                cleanWomen[k] = {
                  ...def,
                  ...cleanWomen[k],
                  name: def.name,
                  defaultImage: def.defaultImage,
                  image: isStale ? def.image : cleanWomen[k].image,
                };
              }
            });
            setWomenCategoryVisuals((prev) => ({ ...prev, ...cleanWomen }));
          }
          if (serverState.menCategoryVisuals && typeof serverState.menCategoryVisuals === 'object') {
            const cleanMenVisuals = { ...serverState.menCategoryVisuals };
            delete cleanMenVisuals['prince-coat'];
            delete cleanMenVisuals['print-coat'];
            Object.keys(DEFAULT_MEN_CATEGORY_VISUALS).forEach((k) => {
              const item = cleanMenVisuals[k];
              const def = DEFAULT_MEN_CATEGORY_VISUALS[k];
              if (!item || isLegacyOrStaleCategoryImage(item.image, { department: 'men', subcategoryId: k })) {
                cleanMenVisuals[k] = { ...(item || {}), ...def, image: def.image, defaultImage: def.defaultImage };
              }
            });
            setMenCategoryVisuals((prev) => ({ ...prev, ...cleanMenVisuals }));
          }
          if (serverState.mainCategoryComingSoon && typeof serverState.mainCategoryComingSoon === 'object') {
            setMainCategoryComingSoon((prev) => ({ ...prev, ...serverState.mainCategoryComingSoon }));
            try {
              localStorage.setItem('roshis_main_coming_soon_v1', JSON.stringify({ ...mainCategoryComingSoon, ...serverState.mainCategoryComingSoon }));
            } catch {}
          }
          if (serverState.mainCategoryImages && typeof serverState.mainCategoryImages === 'object') {
            setMainCategoryImages((prev) => {
              const mergedMain: Record<string, string> = { ...DEFAULT_MAIN_CATEGORY_IMAGES, ...prev };
              Object.entries(serverState.mainCategoryImages).forEach(([k, v]) => {
                const dept = normalizeDepartmentKey(k);
                if (typeof v === 'string' && !isLegacyOrStaleCategoryImage(v, { department: dept })) {
                  mergedMain[dept] = v.trim();
                } else {
                  mergedMain[dept] = MAIN_CATEGORY_REPRESENTATIVE_IMAGES[dept];
                }
              });
              try {
                localStorage.setItem('roshis_main_category_images_v1', JSON.stringify(mergedMain));
              } catch {}
              return mergedMain;
            });
          }
          if (serverState.subcategoryImages && typeof serverState.subcategoryImages === 'object') {
            setSubcategoryImages((prev) => {
              const cleanedSub: Record<string, string> = { ...prev };
              Object.entries(serverState.subcategoryImages).forEach(([k, v]) => {
                const normK = k.toLowerCase().trim();
                const opts = normK === 'western' ? { department: 'women', subcategoryId: 'western' } : { subcategoryId: normK };
                if (typeof v === 'string' && !isLegacyOrStaleCategoryImage(v, opts)) {
                  cleanedSub[normK] = v.trim();
                } else {
                  delete cleanedSub[normK];
                }
              });
              try {
                localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(cleanedSub));
              } catch {}
              return cleanedSub;
            });
          }
          if (Array.isArray(serverState.categories) && serverState.categories.length > 0) {
            const menFromCats = serverState.categories.filter((c: any) => c.department === 'men' && c.image && !isLegacyOrStaleCategoryImage(c.image, { department: 'men', subcategoryId: c.id }));
            if (menFromCats.length > 0) {
              setMenCategoryVisuals((prev) => {
                const merged = { ...prev };
                menFromCats.forEach((c: any) => {
                  const targetKey = c.id;
                  if (merged[targetKey]) {
                    merged[targetKey] = { ...merged[targetKey], image: c.image };
                  }
                  if (targetKey === 'kameez-shalwar' || targetKey === 'shalwar-suit') {
                    if (merged['kameez-shalwar']) merged['kameez-shalwar'] = { ...merged['kameez-shalwar'], image: c.image };
                    if (merged['shalwar-suit']) merged['shalwar-suit'] = { ...merged['shalwar-suit'], image: c.image };
                  }
                });
                return merged;
              });
            }
          }
          if (Array.isArray(serverState.orders) && serverState.orders.length > 0) {
            setOrders(serverState.orders);
          }
          if (Array.isArray(serverState.reviews) && serverState.reviews.length > 0) {
            setReviews(serverState.reviews);
          }
          if (Array.isArray(serverState.hairCareSubcategories) && serverState.hairCareSubcategories.length > 0) {
            const enriched = serverState.hairCareSubcategories.map((item: any) => {
              const defaultItem = DEFAULT_HAIR_CARE_CATEGORY_ITEMS.find((d) => d.id === item.id) ||
                DEFAULT_HAIR_CARE_CATEGORY_ITEMS.find((d) => d.name.toLowerCase() === (item.name || '').toLowerCase());
              const isStale = isLegacyOrStaleCategoryImage(item.image, { department: 'herbal-oil', subcategoryId: item.id });
              const finalImage = isStale ? (defaultItem?.image || item.image || '') : item.image;
              return {
                ...defaultItem,
                ...item,
                videos: Array.isArray(item.videos) ? item.videos : (defaultItem?.videos || []),
                images: Array.isArray(item.images) && item.images.length > 0 && !isStale
                  ? item.images
                  : (defaultItem?.images || [finalImage]),
                image: finalImage,
                iconImage: item.iconImage !== undefined ? item.iconImage : (defaultItem?.iconImage || undefined),
                tagline: item.tagline || (defaultItem?.tagline || ''),
              };
            });
            setHairCareSubcategories(enriched);
            try {
              localStorage.setItem('roshis_haircare_subcategories_v3', JSON.stringify(enriched));
            } catch {}
          }
          if (Array.isArray(serverState.accessorySubcategories) && serverState.accessorySubcategories.length > 0) {
            const enrichedAcc = serverState.accessorySubcategories.map((item: any) => {
              const defaultItem = DEFAULT_ACCESSORY_CATEGORY_ITEMS.find((d) => d.id === item.id) ||
                DEFAULT_ACCESSORY_CATEGORY_ITEMS.find((d) => d.name.toLowerCase() === (item.name || '').toLowerCase());
              const isOldImage = isLegacyOrStaleCategoryImage(item.image, { department: 'accessories', subcategoryId: item.id });
              const finalImage = isOldImage ? (defaultItem?.image || item.image) : item.image;
              const imgs = Array.isArray(item.images) && item.images.length > 0 && !isOldImage
                ? item.images
                : (defaultItem?.images || [finalImage]);
              return {
                ...defaultItem,
                ...item,
                images: imgs,
                image: finalImage,
              };
            });
            setAccessorySubcategories(enrichedAcc);
            try {
              localStorage.setItem('roshis_accessory_subcategories_v1', JSON.stringify(enrichedAcc));
            } catch {}
          }
          if (Array.isArray(serverState.saleBanners) && serverState.saleBanners.length > 0) {
            setSaleBanners(serverState.saleBanners);
            try {
              localStorage.setItem('roshis_sale_banners_v1', JSON.stringify(serverState.saleBanners));
            } catch {}
          }
          if (serverState.salePageSettings && typeof serverState.salePageSettings === 'object') {
            setSalePageSettings((prev) => {
              const updated = { ...prev, ...serverState.salePageSettings };
              try {
                localStorage.setItem('roshis_sale_settings_v1', JSON.stringify(updated));
              } catch {}
              return updated;
            });
          }
          if (Array.isArray(serverState.coupons)) {
            setCoupons(serverState.coupons);
            try {
              localStorage.setItem('roshis_coupons_v2', JSON.stringify(serverState.coupons));
            } catch {}
          }
          if (Array.isArray(serverState.subscribers)) {
            setSubscribers(serverState.subscribers);
            try {
              localStorage.setItem('roshis_subscribers_v2', JSON.stringify(serverState.subscribers));
            } catch {}
          }
          if (Array.isArray(serverState.sizeCharts) && serverState.sizeCharts.length > 0) {
            setSizeCharts(serverState.sizeCharts);
            try {
              localStorage.setItem('roshis_size_charts_v1', JSON.stringify(serverState.sizeCharts));
            } catch {}
          }
          if (Array.isArray(serverState.customizedOrders)) {
            setCustomizedOrders(serverState.customizedOrders);
            try {
              localStorage.setItem('roshis_customized_orders_v1', JSON.stringify(serverState.customizedOrders));
            } catch {}
          }
    }
  }, []);

  const refreshStoreFromServer = useCallback(async (force = false) => {
    const now = Date.now();
    if (refreshInFlightRef.current) return;
    if (!force && now - lastSyncAtRef.current < 30_000) return;
    refreshInFlightRef.current = true;
    lastSyncAtRef.current = now;
    try {
      const [serverCatalog, serverState] = await Promise.all([
        fetchProductsFromServer(),
        fetchStoreStateFromServer(),
      ]);
      applyServerSnapshot(serverCatalog, serverState);
    } catch (err) {
      console.warn('Authoritative server hydration error:', err);
    } finally {
      refreshInFlightRef.current = false;
      if (!isServerHydratedRef.current) {
        setTimeout(() => {
          isServerHydratedRef.current = true;
        }, 1200);
      }
    }
  }, [applyServerSnapshot]);

  // Initial mount hydration (server always wins over IndexedDB/localStorage caches)
  useEffect(() => {
    hydrateResponsiveImageRegistry();
    loadProductsCatalog().then((storedCatalog) => {
      if (
        !hasServerProductsLoadedRef.current &&
        storedCatalog &&
        Array.isArray(storedCatalog) &&
        storedCatalog.length > 0
      ) {
        setProducts(storedCatalog);
      }
    });
    refreshStoreFromServer(true);
  }, [refreshStoreFromServer]);

  // Live synchronization across tabs, windows, and focus changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let channel: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel('roshis_store_sync');
        channel.onmessage = () => {
          refreshStoreFromServer(true);
        };
      }
    } catch {
      channel = null;
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'roshis_sync_tick') {
        refreshStoreFromServer(true);
      }
    };
    const handleFocus = () => {
      refreshStoreFromServer(false);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshStoreFromServer(false);
      }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      if (channel) {
        channel.close();
      }
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshStoreFromServer]);

  // Collections (Explore Our Collection)
  const [collections, setCollections] = useState<CollectionItem[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_collections_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasOnePiece = parsed.some((c: CollectionItem) => c.slug === 'one-piece' || c.title === 'ONE-PIECE');
          if (hasOnePiece) return parsed;
        }
      }
      return INITIAL_COLLECTIONS.map((c, i) => ({
        ...c,
        enabled: true,
        order: i + 1,
      }));
    } catch {
      return INITIAL_COLLECTIONS.map((c, i) => ({
        ...c,
        enabled: true,
        order: i + 1,
      }));
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_collections_v3', JSON.stringify(collections));
    } catch (e) {
      console.warn('Failed to save collections:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ collections }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [collections]);

  const addCollection = (colData: Omit<CollectionItem, 'id'>) => {
    const id = `col-${Date.now()}`;
    const slug = colData.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const newCol: CollectionItem = {
      ...colData,
      id,
      slug: colData.slug || slug,
      enabled: colData.enabled ?? true,
      order: collections.length + 1,
      featuredProductCount: colData.featuredProductCount || 0,
    };
    setCollections((prev) => [...prev, newCol]);
  };

  const updateCollection = (id: string, updates: Partial<CollectionItem>) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  };

  const deleteCollection = (id: string) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
  };

  const toggleCollectionEnabled = (id: string) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, enabled: c.enabled === false ? true : false } : c))
    );
  };

  const reorderCollections = (id: string, direction: 'up' | 'down') => {
    setCollections((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      if (direction === 'up' && idx === 0) return prev;
      if (direction === 'down' && idx === prev.length - 1) return prev;

      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy.map((c, i) => ({ ...c, order: i + 1 }));
    });
  };

  const resetCollections = () => {
    setCollections(
      INITIAL_COLLECTIONS.map((c, i) => ({
        ...c,
        enabled: true,
        order: i + 1,
      }))
    );
  };

  // Cart
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_cart_v2');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Wishlist
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_wishlist_v2');
      return saved ? JSON.parse(saved) : ['prod-w-01', 'prod-m-01'];
    } catch {
      return ['prod-w-01', 'prod-m-01'];
    }
  });

  // Orders
  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_orders_v2');
      return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  // Reviews
  const [reviews, setReviews] = useState<Review[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_reviews_v2');
      return saved ? JSON.parse(saved) : INITIAL_REVIEWS;
    } catch {
      return INITIAL_REVIEWS;
    }
  });

  // Coupons
  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_coupons_v2');
      return saved ? JSON.parse(saved) : INITIAL_COUPONS;
    } catch {
      return INITIAL_COUPONS;
    }
  });

  // Loyalty Transactions & System
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_loyalty_transactions_v2');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn('Failed to parse loyalty transactions:', e);
    }

    // Default seed transactions derived from initial orders + welcome bonus
    const seed: LoyaltyTransaction[] = [
      {
        id: 'tx-welcome-01',
        type: 'bonus',
        points: 50,
        description: 'Welcome to ROSHI’S Privilège Club (New Account Bonus)',
        date: '2026-03-01T10:00:00Z',
      },
    ];

    // Track points for existing orders (1 pt per PKR 100 spent)
    INITIAL_ORDERS.forEach((ord) => {
      const pts = Math.max(1, Math.floor(ord.total / 100));
      seed.push({
        id: `tx-order-${ord.id}`,
        orderId: ord.id,
        type: 'earned',
        points: pts,
        description: `Earned from purchase #${ord.id}`,
        date: ord.createdAt,
        orderTotal: ord.total,
      });
    });

    return seed;
  });

  // Store Settings
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem('roshis_settings_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        const socialLinks = sanitizeSocialLinks({
          ...INITIAL_STORE_SETTINGS.socialLinks,
          ...(parsed.socialLinks || {}),
        });

        const res = {
          ...INITIAL_STORE_SETTINGS,
          ...parsed,
          allowCashOnDelivery: true,
          allowBankTransfer: false,
          allowOnlineCard: false,
          socialLinks,
        };
        if (!res.collectionsBannerImage || res.collectionsBannerImage.includes('unsplash.com')) {
          res.collectionsBannerImage = INITIAL_STORE_SETTINGS.collectionsBannerImage;
        }
        if (!res.bestsellersBannerImage || res.bestsellersBannerImage.includes('unsplash.com')) {
          res.bestsellersBannerImage = INITIAL_STORE_SETTINGS.bestsellersBannerImage;
        }
        if (!res.newArrivalsBannerImage || res.newArrivalsBannerImage.includes('unsplash.com')) {
          res.newArrivalsBannerImage = INITIAL_STORE_SETTINGS.newArrivalsBannerImage;
        }
        return res;
      }
      return INITIAL_STORE_SETTINGS;
    } catch {
      return INITIAL_STORE_SETTINGS;
    }
  });

  // Homepage Top Promotional Banners (Multi-banner with Order & Scheduling)
  const [homepageTopBanners, setHomepageTopBanners] = useState<HomepageTopBanner[]>(() => {
    try {
      const savedV3 = localStorage.getItem('roshis_homepage_top_banners_v3');
      if (savedV3) {
        const parsed = JSON.parse(savedV3);
        if (Array.isArray(parsed) && parsed.length >= 25) return parsed;
      }
      return INITIAL_HOMEPAGE_TOP_BANNERS;
    } catch {
      return INITIAL_HOMEPAGE_TOP_BANNERS;
    }
  });

  // Herbal Essence Oil Section Settings
  const [herbalEssenceSettings, setHerbalEssenceSettings] = useState<HerbalEssenceSettings>(() => {
    try {
      const saved = localStorage.getItem('roshis_herbal_essence_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        const slides =
          parsed.slides && parsed.slides.length >= 25
            ? parsed.slides
            : INITIAL_HERBAL_ESSENCE_SETTINGS.slides;
        return { ...INITIAL_HERBAL_ESSENCE_SETTINGS, ...parsed, slides };
      }
      return INITIAL_HERBAL_ESSENCE_SETTINGS;
    } catch {
      return INITIAL_HERBAL_ESSENCE_SETTINGS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_herbal_essence_settings_v1', JSON.stringify(herbalEssenceSettings));
    } catch (e) {
      console.warn('Failed to save herbal essence settings:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ herbalEssenceSettings }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [herbalEssenceSettings]);

  const updateHerbalEssenceSettings = (updates: Partial<HerbalEssenceSettings>) => {
    setHerbalEssenceSettings((prev) => ({
      ...prev,
      ...updates,
    }));
  };

  const resetHerbalEssenceSettings = () => {
    setHerbalEssenceSettings(INITIAL_HERBAL_ESSENCE_SETTINGS);
  };

  // Hair Care Subcategories Media State (Hair Oil, Shampoo, Conditioner, Serum, Hair Mask, Hair Protein)
  const [hairCareSubcategories, setHairCareSubcategories] = useState<HairCareCategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_haircare_subcategories_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 6) {
          return parsed.map((item: any) => {
            const def =
              DEFAULT_HAIR_CARE_CATEGORY_ITEMS.find((d) => d.id === item.id) ||
              DEFAULT_HAIR_CARE_CATEGORY_ITEMS.find(
                (d) => d.name.toLowerCase() === (item.name || '').toLowerCase()
              );
            const isStale = isLegacyOrStaleCategoryImage(item.image, { department: 'herbal-oil', subcategoryId: item.id });
            const canonicalImage = isStale ? (def?.image || item.image) : item.image;
            const vids =
              Array.isArray(item.videos)
                ? item.videos
                : def?.videos || [];
            const imgs =
              Array.isArray(item.images) && item.images.length > 0 && !isStale
                ? item.images
                : def?.images || [canonicalImage];
            return {
              ...def,
              ...item,
              image: canonicalImage,
              images: imgs,
              videos: vids,
              iconImage: item.iconImage !== undefined ? item.iconImage : (def?.iconImage || undefined),
            };
          });
        }
      }
    } catch {}
    return DEFAULT_HAIR_CARE_CATEGORY_ITEMS.map((item) => ({
      ...item,
      images: item.images && item.images.length > 0 ? item.images : [item.image],
      videos: item.videos || [],
    }));
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_haircare_subcategories_v3', JSON.stringify(hairCareSubcategories));
    } catch (e) {
      console.warn('Failed to save hair care subcategories to localStorage:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ hairCareSubcategories }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [hairCareSubcategories]);

  const updateHairCareSubcategory = (subcategoryId: string, updates: Partial<HairCareCategoryItem>) => {
    const canonId = normalizeSubcategoryKey('herbal-oil', subcategoryId);
    let resolvedCoverImage: string | undefined;
    setHairCareSubcategories((prev) => {
      const updated = prev.map((item) => {
        if (item.id === subcategoryId || item.id === canonId || item.name.toLowerCase() === subcategoryId.toLowerCase()) {
          const merged = { ...item, ...updates };
          if (!merged.image && merged.images && merged.images.length > 0) {
            merged.image = merged.images[0];
          }
          resolvedCoverImage = merged.image;
          return merged;
        }
        return item;
      });
      try {
        localStorage.setItem('roshis_haircare_subcategories_v3', JSON.stringify(updated));
      } catch {}
      saveStoreStateToServer({ hairCareSubcategories: updated }).catch(() => {});
      return updated;
    });
    if (resolvedCoverImage && !isLegacyOrStaleCategoryImage(resolvedCoverImage, { department: 'herbal-oil', subcategoryId: canonId })) {
      setSubcategoryImages((prev) => {
        const nextSub = { ...prev, [canonId]: resolvedCoverImage! };
        try {
          localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
        } catch {}
        saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
        return nextSub;
      });
      setCategories((prev) =>
        prev.map((c) =>
          c.department === 'herbal-oil' && normalizeSubcategoryKey('herbal-oil', c.id || c.name) === canonId
            ? { ...c, image: resolvedCoverImage! }
            : c
        )
      );
    }
  };

  const resetHairCareSubcategories = (subcategoryId?: string) => {
    const canonId = subcategoryId ? normalizeSubcategoryKey('herbal-oil', subcategoryId) : undefined;
    setHairCareSubcategories((prev) => {
      let updated: HairCareCategoryItem[];
      if (canonId) {
        const defaultItem = DEFAULT_HAIR_CARE_CATEGORY_ITEMS.find((d) => d.id === canonId);
        if (defaultItem) {
          updated = prev.map((item) => (item.id === canonId ? { ...defaultItem } : item));
        } else {
          updated = prev;
        }
      } else {
        updated = DEFAULT_HAIR_CARE_CATEGORY_ITEMS.map((item) => ({ ...item }));
      }
      try {
        localStorage.setItem('roshis_haircare_subcategories_v3', JSON.stringify(updated));
      } catch {}
      saveStoreStateToServer({ hairCareSubcategories: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      const targets = canonId ? [canonId] : DEFAULT_HAIR_CARE_CATEGORY_ITEMS.map((d) => d.id);
      targets.forEach((id) => delete nextSub[id]);
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) => {
        if (c.department !== 'herbal-oil') return c;
        const cId = normalizeSubcategoryKey('herbal-oil', c.id || c.name);
        if (!canonId || cId === canonId) {
          const defImg = SUBCATEGORY_REPRESENTATIVE_IMAGES['herbal-oil']?.[cId]?.image;
          return defImg ? { ...c, image: defImg } : c;
        }
        return c;
      })
    );
  };

  // Other Accessories Subcategories State (Jewellery, Watches, Bags, Belts, Wallets, Sunglasses, Ties & Cufflinks, Shawls & Stoles, Fragrances, Shoes)
  const [accessorySubcategories, setAccessorySubcategories] = useState<AccessoryCategoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_accessory_subcategories_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 10) {
          return parsed.map((item: any) => {
            const def =
              DEFAULT_ACCESSORY_CATEGORY_ITEMS.find((d) => d.id === item.id) ||
              DEFAULT_ACCESSORY_CATEGORY_ITEMS.find(
                (d) => d.name.toLowerCase() === (item.name || '').toLowerCase()
              );
            const isOldImage = isLegacyOrStaleCategoryImage(item.image, { department: 'accessories', subcategoryId: item.id });
            const finalImage = isOldImage ? (def?.image || item.image) : item.image;
            const imgs =
              Array.isArray(item.images) && item.images.length > 0 && !isOldImage
                ? item.images
                : def?.images || [finalImage];
            return {
              ...def,
              ...item,
              images: imgs,
              image: finalImage,
            };
          });
        }
      }
    } catch {}
    return DEFAULT_ACCESSORY_CATEGORY_ITEMS.map((item) => ({
      ...item,
      images: item.images && item.images.length > 0 ? item.images : [item.image],
    }));
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_accessory_subcategories_v1', JSON.stringify(accessorySubcategories));
    } catch (e) {
      console.warn('Failed to save accessory subcategories to localStorage:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ accessorySubcategories }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [accessorySubcategories]);

  const updateAccessorySubcategory = (subcategoryId: string, updates: Partial<AccessoryCategoryItem>) => {
    const canonId = normalizeSubcategoryKey('accessories', subcategoryId);
    let resolvedCoverImage: string | undefined;
    setAccessorySubcategories((prev) => {
      const updated = prev.map((item) => {
        const match =
          item.id === subcategoryId ||
          item.id === canonId ||
          item.name.toLowerCase() === subcategoryId.toLowerCase() ||
          ((subcategoryId.toLowerCase() === 'jewellery' || subcategoryId.toLowerCase() === 'jewelry') &&
            (item.id.includes('jewel') || item.name.toLowerCase().includes('jewel'))) ||
          ((subcategoryId.toLowerCase() === 'fragrance' || subcategoryId.toLowerCase() === 'fragrances') &&
            (item.id.includes('fragran') || item.name.toLowerCase().includes('fragran')));

        if (match) {
          const merged = { ...item, ...updates };
          if (!merged.image && merged.images && merged.images.length > 0) {
            merged.image = merged.images[0];
          }
          resolvedCoverImage = merged.image;
          return merged;
        }
        return item;
      });
      try {
        localStorage.setItem('roshis_accessory_subcategories_v1', JSON.stringify(updated));
      } catch {}
      saveStoreStateToServer({ accessorySubcategories: updated }).catch(() => {});
      return updated;
    });
    if (resolvedCoverImage && !isLegacyOrStaleCategoryImage(resolvedCoverImage, { department: 'accessories', subcategoryId: canonId })) {
      setSubcategoryImages((prev) => {
        const nextSub = { ...prev, [canonId]: resolvedCoverImage! };
        try {
          localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
        } catch {}
        saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
        return nextSub;
      });
      setCategories((prev) =>
        prev.map((c) =>
          c.department === 'accessories' && normalizeSubcategoryKey('accessories', c.id || c.name) === canonId
            ? { ...c, image: resolvedCoverImage! }
            : c
        )
      );
    }
  };

  const resetAccessorySubcategory = (subcategoryId?: string) => {
    const canonId = subcategoryId ? normalizeSubcategoryKey('accessories', subcategoryId) : undefined;
    setAccessorySubcategories((prev) => {
      let updated: AccessoryCategoryItem[];
      if (canonId) {
        const defaultItem = DEFAULT_ACCESSORY_CATEGORY_ITEMS.find((d) => d.id === canonId);
        if (defaultItem) {
          updated = prev.map((item) => (item.id === canonId ? { ...defaultItem } : item));
        } else {
          updated = prev;
        }
      } else {
        updated = DEFAULT_ACCESSORY_CATEGORY_ITEMS.map((item) => ({ ...item }));
      }
      try {
        localStorage.setItem('roshis_accessory_subcategories_v1', JSON.stringify(updated));
      } catch {}
      saveStoreStateToServer({ accessorySubcategories: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      const targets = canonId ? [canonId] : DEFAULT_ACCESSORY_CATEGORY_ITEMS.map((d) => d.id);
      targets.forEach((id) => delete nextSub[id]);
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) => {
        if (c.department !== 'accessories') return c;
        const cId = normalizeSubcategoryKey('accessories', c.id || c.name);
        if (!canonId || cId === canonId) {
          const defImg = SUBCATEGORY_REPRESENTATIVE_IMAGES.accessories?.[cId]?.image;
          return defImg ? { ...c, image: defImg } : c;
        }
        return c;
      })
    );
  };

  // Dedicated SALE Page Management
  const [saleBanners, setSaleBanners] = useState<SaleBannerItem[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_sale_banners_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return DEFAULT_SALE_BANNERS;
    } catch {
      return DEFAULT_SALE_BANNERS;
    }
  });

  const [salePageSettings, setSalePageSettings] = useState<SalePageSettings>(() => {
    try {
      const saved = localStorage.getItem('roshis_sale_settings_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_SALE_SETTINGS, ...parsed };
        }
      }
      return DEFAULT_SALE_SETTINGS;
    } catch {
      return DEFAULT_SALE_SETTINGS;
    }
  });

  const updateSaleBanners = (newBanners: SaleBannerItem[]) => {
    setSaleBanners(newBanners);
    try {
      localStorage.setItem('roshis_sale_banners_v1', JSON.stringify(newBanners));
    } catch {}
    saveStoreStateToServer({ saleBanners: newBanners }).catch(() => {});
  };

  const updateSalePageSettings = (newSettings: Partial<SalePageSettings>) => {
    setSalePageSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem('roshis_sale_settings_v1', JSON.stringify(updated));
      } catch {}
      saveStoreStateToServer({ salePageSettings: updated }).catch(() => {});
      return updated;
    });
  };

  const saveSaleManagement = async (newBanners: SaleBannerItem[], newSettings: SalePageSettings): Promise<boolean> => {
    setSaleBanners(newBanners);
    setSalePageSettings(newSettings);
    try {
      localStorage.setItem('roshis_sale_banners_v1', JSON.stringify(newBanners));
      localStorage.setItem('roshis_sale_settings_v1', JSON.stringify(newSettings));
    } catch {}
    const res = await saveStoreStateToServer({
      saleBanners: newBanners,
      salePageSettings: newSettings,
    });
    return res;
  };

  const resetSaleManagement = () => {
    setSaleBanners(DEFAULT_SALE_BANNERS);
    setSalePageSettings(DEFAULT_SALE_SETTINGS);
    try {
      localStorage.setItem('roshis_sale_banners_v1', JSON.stringify(DEFAULT_SALE_BANNERS));
      localStorage.setItem('roshis_sale_settings_v1', JSON.stringify(DEFAULT_SALE_SETTINGS));
    } catch {}
    saveStoreStateToServer({
      saleBanners: DEFAULT_SALE_BANNERS,
      salePageSettings: DEFAULT_SALE_SETTINGS,
    }).catch(() => {});
    showToast('SALE banners and page settings reset to default.', 'info');
  };

  // Subscribers
  const [subscribers, setSubscribers] = useState<Subscriber[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_subscribers_v2');
      return saved ? JSON.parse(saved) : [
        { id: 'sub-1', email: 'alizeh.shah@gmail.com', subscribedAt: '2026-03-20T10:15:00Z' },
        { id: 'sub-2', email: 'bilal.tariq@yahoo.com', subscribedAt: '2026-03-22T14:40:00Z' },
      ];
    } catch {
      return [];
    }
  });

  // View & UI Navigation
  const [activeView, setActiveView] = useState<ActiveView>(initialNav.view);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(() => {
    try {
      const hash = window.location.hash || '';
      const match = hash.match(/(?:#\/?product\/|product=)([^&/?#]+)/i);
      if (match && match[1]) {
        return decodeURIComponent(match[1]);
      }
      const search = new URLSearchParams(window.location.search);
      const queryId = search.get('product') || search.get('productId');
      if (queryId) return queryId;
    } catch {
      // Ignore
    }
    return null;
  });
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [sizeGuideModalOpen, setSizeGuideModalOpen] = useState(false);
  const [sizeGuideCategory, setSizeGuideCategory] = useState<ProductCategory>('women');
  const [isSupportChatOpen, setIsSupportChatOpen] = useState(false);

  // Compare Products State (up to 3 items)
  const [compareProductIds, setCompareProductIds] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('roshis_compare_products_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem('roshis_compare_products_v1', JSON.stringify(compareProductIds));
    } catch {
      // ignore
    }
  }, [compareProductIds]);

  const toggleCompareProduct = (productId: string) => {
    setCompareProductIds((prev) => {
      if (prev.includes(productId)) {
        const next = prev.filter((id) => id !== productId);
        showToast('Item removed from comparison.', 'info');
        return next;
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 items at a time. Remove an item to add another.', 'warning');
        return prev;
      }
      const next = [...prev, productId];
      showToast(`Added to comparison (${next.length}/3). Tap 'Compare' to view side-by-side.`, 'success');
      return next;
    });
  };

  const isInCompare = (productId: string) => compareProductIds.includes(productId);

  const clearCompare = () => {
    setCompareProductIds([]);
    showToast('Comparison cleared.', 'info');
  };

  // Recently Viewed Products (Session-based)
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() => {
    try {
      const saved = sessionStorage.getItem('roshis_recently_viewed_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const addToRecentlyViewed = useCallback((productId: string) => {
    if (!productId) return;
    setRecentlyViewedIds((prev) => {
      if (prev[0] === productId) return prev;
      const filtered = prev.filter((id) => id !== productId);
      const updated = [productId, ...filtered].slice(0, 10);
      try {
        sessionStorage.setItem('roshis_recently_viewed_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewedIds([]);
    try {
      sessionStorage.removeItem('roshis_recently_viewed_v1');
    } catch {}
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    category: initialNav.category,
    subcategory: initialNav.subcategory,
  }));
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<Order | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>('Super Admin');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  
  // Simulated Automated Customer Email Notifications
  const [simulatedEmails, setSimulatedEmails] = useState<SimulatedEmailNotification[]>(() => {
    try {
      const saved = localStorage.getItem('roshis_simulated_emails_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [activeSimulatedEmail, setActiveSimulatedEmail] = useState<SimulatedEmailNotification | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_simulated_emails_v1', JSON.stringify(simulatedEmails));
    } catch (e) {
      console.warn('Failed to save simulated emails:', e);
    }
  }, [simulatedEmails]);

  const clearSimulatedEmails = () => {
    setSimulatedEmails([]);
    setActiveSimulatedEmail(null);
    showToast('Simulated email notifications cleared.', 'info');
  };
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(() => {
    try {
      const hash = window.location.hash || '';
      const match = hash.match(/(?:#\/track\/|#\/order-tracking\?id=|#\/order-tracking\?orderId=)([^&]+)/i);
      return match ? decodeURIComponent(match[1]) : null;
    } catch {
      return null;
    }
  });

  // Listen to popstate / hashchange for browser navigation (mobile back swipe & desktop Back/Forward)
  useEffect(() => {
    const handleUrlChange = () => {
      const nav = getInitialNavState();
      setActiveView(nav.view);
      try {
        const hash = window.location.hash || '';
        const pathname = window.location.pathname || '';
        const combined = `${pathname}${hash}`;
        if (nav.view === 'product-detail') {
          const match = combined.match(/(?:\/product\/|product=)([^&/?#]+)/i);
          if (match && match[1]) {
            setSelectedProductId(decodeURIComponent(match[1]));
          }
        } else {
          setSelectedProductId(null);
        }
        if (nav.view === 'order-tracking') {
          const trackMatch = combined.match(/(?:\/track\/|order-tracking\?(?:id|orderId)=)([^&?#]+)/i);
          setTrackingOrderId(trackMatch && trackMatch[1] ? decodeURIComponent(trackMatch[1]) : null);
        }
      } catch {
        // Ignore
      }
      setFilters((prev) => ({
        ...prev,
        category: nav.category,
        subcategory: nav.subcategory,
      }));
    };
    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // Women Category Visuals Management
  const [womenCategoryVisuals, setWomenCategoryVisuals] = useState<Record<string, WomenCategoryVisual>>(() => {
    try {
      const saved = localStorage.getItem('roshis_women_visuals_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged: Record<string, WomenCategoryVisual> = { ...DEFAULT_WOMEN_CATEGORY_VISUALS };
        Object.keys(DEFAULT_WOMEN_CATEGORY_VISUALS).forEach((k) => {
          const def = DEFAULT_WOMEN_CATEGORY_VISUALS[k];
          const item = parsed[k];
          const subId = normalizeSubcategoryKey('women', k);
          if (item) {
            const stale = isLegacyOrStaleCategoryImage(item.image, { department: 'women', subcategoryId: subId });
            merged[k] = {
              ...def,
              ...item,
              name: def.name,
              defaultImage: def.defaultImage,
              image: stale ? def.image : item.image,
            };
          }
        });
        return merged;
      }
      return DEFAULT_WOMEN_CATEGORY_VISUALS;
    } catch {
      return DEFAULT_WOMEN_CATEGORY_VISUALS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_women_visuals_v2', JSON.stringify(womenCategoryVisuals));
    } catch (e) {
      console.warn('Failed to save women category visuals:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ womenCategoryVisuals }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [womenCategoryVisuals]);

  const updateWomenCategoryVisual = (id: string, image: string) => {
    const canonId = normalizeSubcategoryKey('women', id);
    setWomenCategoryVisuals((prev) => {
      const current = prev[canonId] || DEFAULT_WOMEN_CATEGORY_VISUALS[canonId] || prev[id] || DEFAULT_WOMEN_CATEGORY_VISUALS[id];
      if (!current) return prev;
      const updated = {
        ...prev,
        [canonId]: {
          ...current,
          image,
        },
      };
      saveStoreStateToServer({ womenCategoryVisuals: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev, [canonId]: image };
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) =>
        c.department === 'women' && normalizeSubcategoryKey('women', c.id || c.name) === canonId
          ? { ...c, image }
          : c
      )
    );
    showToast(`Visual updated for ${DEFAULT_WOMEN_CATEGORY_VISUALS[canonId]?.name || id}.`);
  };

  const removeWomenCategoryVisual = (id: string) => {
    const canonId = normalizeSubcategoryKey('women', id);
    const defaultItem = DEFAULT_WOMEN_CATEGORY_VISUALS[canonId] || DEFAULT_WOMEN_CATEGORY_VISUALS[id];
    setWomenCategoryVisuals((prev) => {
      const current = prev[canonId] || defaultItem;
      if (!current) return prev;
      const updated = {
        ...prev,
        [canonId]: {
          ...current,
          image: '',
        },
      };
      saveStoreStateToServer({ womenCategoryVisuals: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      delete nextSub[canonId];
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    if (defaultItem?.image) {
      setCategories((prev) =>
        prev.map((c) =>
          c.department === 'women' && normalizeSubcategoryKey('women', c.id || c.name) === canonId
            ? { ...c, image: defaultItem.image }
            : c
        )
      );
    }
    showToast(`Visual removed for ${defaultItem?.name || id}.`);
  };

  const resetWomenCategoryVisual = (id: string) => {
    const canonId = normalizeSubcategoryKey('women', id);
    const defaultItem = DEFAULT_WOMEN_CATEGORY_VISUALS[canonId] || DEFAULT_WOMEN_CATEGORY_VISUALS[id];
    if (!defaultItem) return;
    setWomenCategoryVisuals((prev) => {
      const updated = {
        ...prev,
        [canonId]: { ...defaultItem },
      };
      saveStoreStateToServer({ womenCategoryVisuals: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      delete nextSub[canonId];
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) =>
        c.department === 'women' && normalizeSubcategoryKey('women', c.id || c.name) === canonId
          ? { ...c, image: defaultItem.image }
          : c
      )
    );
    showToast(`Visual reset to default for ${defaultItem.name}.`);
  };

  const resetAllWomenCategoryVisuals = () => {
    setWomenCategoryVisuals(DEFAULT_WOMEN_CATEGORY_VISUALS);
    saveStoreStateToServer({ womenCategoryVisuals: DEFAULT_WOMEN_CATEGORY_VISUALS }).catch(() => {});
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      Object.keys(SUBCATEGORY_REPRESENTATIVE_IMAGES.women).forEach((k) => delete nextSub[k]);
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) => {
        if (c.department !== 'women') return c;
        const cId = normalizeSubcategoryKey('women', c.id || c.name);
        const defImg = SUBCATEGORY_REPRESENTATIVE_IMAGES.women?.[cId]?.image;
        return defImg ? { ...c, image: defImg } : c;
      })
    );
    showToast('All category visuals restored to default.');
  };

  // Men Category Visuals Management (Universal System for 10 Exact Categories)
  const [menCategoryVisuals, setMenCategoryVisuals] = useState<Record<string, MenCategoryVisual>>(() => {
    try {
      const saved = localStorage.getItem('roshis_men_visuals_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        const filtered: Record<string, MenCategoryVisual> = {};
        Object.keys(DEFAULT_MEN_CATEGORY_VISUALS).forEach((k) => {
          const parsedItem = parsed[k];
          const def = DEFAULT_MEN_CATEGORY_VISUALS[k];
          const isOld = isLegacyOrStaleCategoryImage(parsedItem?.image, { department: 'men', subcategoryId: k });
          filtered[k] = parsedItem && !isOld
            ? { ...def, ...parsedItem }
            : def;
        });
        return filtered;
      }
      return DEFAULT_MEN_CATEGORY_VISUALS;
    } catch {
      return DEFAULT_MEN_CATEGORY_VISUALS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_men_visuals_v2', JSON.stringify(menCategoryVisuals));
    } catch (e) {
      console.warn('Failed to save men category visuals:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ menCategoryVisuals }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [menCategoryVisuals]);

  const updateMenCategoryVisual = (id: string, image: string) => {
    const targetKey = normalizeSubcategoryKey('men', id);
    const normId = (id || '').toLowerCase().trim();

    setMenCategoryVisuals((prev) => {
      const current = prev[targetKey] || prev[normId] || DEFAULT_MEN_CATEGORY_VISUALS[targetKey] || DEFAULT_MEN_CATEGORY_VISUALS[normId];
      const baseObj = current || {
        id: targetKey,
        name: targetKey === 'kameez-shalwar' || targetKey === 'shalwar-suit' ? 'Kameez Shalwar' : targetKey,
        tagline: 'Modern Menswear',
        symbol: 'MM',
        defaultImage: image,
      };
      const imagesList = Array.isArray(baseObj.images) ? [...baseObj.images] : [];
      if (image && !imagesList.includes(image)) {
        imagesList.unshift(image);
      }

      const updatedVisual = {
        ...baseObj,
        image,
        images: imagesList.slice(0, 100),
      };

      const nextVisuals = {
        ...prev,
        [targetKey]: updatedVisual,
        [normId]: updatedVisual,
      };

      if (targetKey === 'kameez-shalwar' || normId === 'shalwar-suit' || normId === 'kameez-shalwar') {
        nextVisuals['kameez-shalwar'] = updatedVisual;
        nextVisuals['shalwar-suit'] = {
          ...updatedVisual,
          id: 'shalwar-suit',
          name: 'Shalwar Suit',
        };
      }

      saveStoreStateToServer({ menCategoryVisuals: nextVisuals }).catch(() => {});
      return nextVisuals;
    });

    setSubcategoryImages((prev) => {
      const nextSub = { ...prev, [targetKey]: image };
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });

    setCategories((prev) =>
      prev.map((c) =>
        c.department === 'men' && normalizeSubcategoryKey('men', c.id || c.name) === targetKey
          ? { ...c, image }
          : c
      )
    );

    showToast(`Visual updated for ${DEFAULT_MEN_CATEGORY_VISUALS[targetKey]?.name || targetKey}.`);
  };

  const removeMenCategoryVisual = (id: string) => {
    const targetKey = normalizeSubcategoryKey('men', id);
    const defaultItem = DEFAULT_MEN_CATEGORY_VISUALS[targetKey] || DEFAULT_MEN_CATEGORY_VISUALS[id];
    setMenCategoryVisuals((prev) => {
      const current = prev[targetKey] || defaultItem;
      if (!current) return prev;
      const updated = {
        ...prev,
        [targetKey]: {
          ...current,
          image: '',
        },
      };
      saveStoreStateToServer({ menCategoryVisuals: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      delete nextSub[targetKey];
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    showToast(`Visual removed for ${defaultItem?.name || id}.`);
  };

  const resetMenCategoryVisual = (id: string) => {
    const targetKey = normalizeSubcategoryKey('men', id);
    const defaultItem = DEFAULT_MEN_CATEGORY_VISUALS[targetKey] || DEFAULT_MEN_CATEGORY_VISUALS[id];
    if (!defaultItem) return;
    setMenCategoryVisuals((prev) => {
      const updated = {
        ...prev,
        [targetKey]: { ...defaultItem },
      };
      saveStoreStateToServer({ menCategoryVisuals: updated }).catch(() => {});
      return updated;
    });
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      delete nextSub[targetKey];
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) =>
        c.department === 'men' && normalizeSubcategoryKey('men', c.id || c.name) === targetKey
          ? { ...c, image: defaultItem.image }
          : c
      )
    );
    showToast(`Visual reset to default for ${defaultItem.name}.`);
  };

  const resetAllMenCategoryVisuals = () => {
    setMenCategoryVisuals(DEFAULT_MEN_CATEGORY_VISUALS);
    saveStoreStateToServer({ menCategoryVisuals: DEFAULT_MEN_CATEGORY_VISUALS }).catch(() => {});
    setSubcategoryImages((prev) => {
      const nextSub = { ...prev };
      Object.keys(SUBCATEGORY_REPRESENTATIVE_IMAGES.men).forEach((k) => delete nextSub[k]);
      try {
        localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
      } catch {}
      saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
      return nextSub;
    });
    setCategories((prev) =>
      prev.map((c) => {
        if (c.department !== 'men') return c;
        const cId = normalizeSubcategoryKey('men', c.id || c.name);
        const defImg = SUBCATEGORY_REPRESENTATIVE_IMAGES.men?.[cId]?.image;
        return defImg ? { ...c, image: defImg } : c;
      })
    );
    showToast('All Men category visuals restored to default.');
  };

  const addMenCategoryImage = (id: string, imageUrl: string) => {
    setMenCategoryVisuals((prev) => {
      const current = prev[id] || DEFAULT_MEN_CATEGORY_VISUALS[id];
      if (!current) return prev;
      const currentImages = Array.isArray(current.images) ? [...current.images] : [];
      if (currentImages.includes(imageUrl)) return prev;
      const nextImages = [imageUrl, ...currentImages].slice(0, 100);
      return {
        ...prev,
        [id]: {
          ...current,
          image: current.image ? current.image : imageUrl,
          images: nextImages,
        },
      };
    });
    showToast(`Image added to gallery for ${DEFAULT_MEN_CATEGORY_VISUALS[id]?.name || id}.`);
  };

  const removeMenCategoryImageItem = (id: string, index: number) => {
    setMenCategoryVisuals((prev) => {
      const current = prev[id] || DEFAULT_MEN_CATEGORY_VISUALS[id];
      if (!current) return prev;
      const currentImages = Array.isArray(current.images) ? current.images : [];
      const removedImage = currentImages[index];
      const nextImages = currentImages.filter((_, i) => i !== index);
      const isRemovedPrimary = removedImage === current.image;
      const nextPrimary = isRemovedPrimary ? (nextImages[0] || '') : current.image;
      return {
        ...prev,
        [id]: {
          ...current,
          image: nextPrimary,
          images: nextImages,
        },
      };
    });
    showToast('Image removed from gallery.');
  };

  const setMenCategoryPrimaryImage = (id: string, imageUrl: string) => {
    setMenCategoryVisuals((prev) => {
      const current = prev[id] || DEFAULT_MEN_CATEGORY_VISUALS[id];
      if (!current) return prev;
      const currentImages = Array.isArray(current.images) ? [...current.images] : [];
      if (!currentImages.includes(imageUrl)) {
        currentImages.unshift(imageUrl);
      }
      return {
        ...prev,
        [id]: {
          ...current,
          image: imageUrl,
          images: currentImages.slice(0, 100),
        },
      };
    });
    showToast(`Primary image updated for ${DEFAULT_MEN_CATEGORY_VISUALS[id]?.name || id}.`);
  };

  // Independent Main Category Coming Soon Settings
  const [mainCategoryComingSoon, setMainCategoryComingSoon] = useState<Record<string, boolean>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('roshis_main_coming_soon_v1');
        if (saved) return JSON.parse(saved);
      } catch {}
    }
    return {
      men: false,
      kids: false,
      accessories: false,
      women: false,
      'western-wear': false,
      'herbal-oil': false,
    };
  });

  const updateMainCategoryComingSoon = (categoryKey: string, isComingSoon: boolean) => {
    setMainCategoryComingSoon((prev) => {
      const next = {
        ...prev,
        [categoryKey]: isComingSoon,
      };
      try {
        localStorage.setItem('roshis_main_coming_soon_v1', JSON.stringify(next));
      } catch {}
      saveStoreStateToServer({ mainCategoryComingSoon: next }).catch(() => {});
      return next;
    });
    const labelMap: Record<string, string> = {
      men: 'Men',
      kids: 'Kids',
      accessories: 'Other Accessories',
      women: 'Women',
      'western-wear': 'Western Wear',
      'herbal-oil': 'Hair Care',
    };
    const displayName = labelMap[categoryKey] || categoryKey;
    showToast(
      isComingSoon
        ? `Coming Soon activated for ${displayName}. Storefront products are hidden.`
        : `Live products restored for ${displayName}.`,
      'success'
    );
  };

  // ✦ Section 1: Dedicated Main Category Images (Strictly Homepage Cover Cards) ✦
  const [mainCategoryImages, setMainCategoryImages] = useState<Record<string, string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('roshis_main_category_images_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          const merged: Record<string, string> = { ...DEFAULT_MAIN_CATEGORY_IMAGES };
          Object.entries(parsed).forEach(([k, v]) => {
            const dept = normalizeDepartmentKey(k);
            if (typeof v === 'string' && !isLegacyOrStaleCategoryImage(v, { department: dept })) {
              merged[dept] = v.trim();
            }
          });
          return merged;
        }
      } catch {}
    }
    return DEFAULT_MAIN_CATEGORY_IMAGES;
  });

  const updateMainCategoryImage = async (categoryId: string, imageUrl: string) => {
    const key = normalizeDepartmentKey(categoryId);
    const next = { ...mainCategoryImages, [key]: imageUrl };
    setMainCategoryImages(next);
    try {
      localStorage.setItem('roshis_main_category_images_v1', JSON.stringify(next));
    } catch {}
    let syncedSettings: StoreSettings | undefined;
    setStoreSettings((prev) => {
      const existingVisuals = prev.categoryVisuals || {};
      const nextSettings: StoreSettings = {
        ...prev,
        categoryVisuals: {
          ...existingVisuals,
          [key]: {
            ...(existingVisuals[key] || {}),
            image: imageUrl,
          },
        },
      };
      syncedSettings = nextSettings;
      return nextSettings;
    });
    await saveStoreStateToServer({
      mainCategoryImages: next,
      ...(syncedSettings ? { storeSettings: syncedSettings } : {}),
    });
    showToast(`Homepage cover image for ${key.toUpperCase()} saved permanently!`, 'success');
  };

  const removeMainCategoryImage = async (categoryId: string) => {
    const key = normalizeDepartmentKey(categoryId);
    const defaultImg = DEFAULT_MAIN_CATEGORY_IMAGES[key] || '';
    const next = { ...mainCategoryImages, [key]: defaultImg };
    setMainCategoryImages(next);
    try {
      localStorage.setItem('roshis_main_category_images_v1', JSON.stringify(next));
    } catch {}
    let syncedSettings: StoreSettings | undefined;
    setStoreSettings((prev) => {
      const existingVisuals = prev.categoryVisuals || {};
      const nextSettings: StoreSettings = {
        ...prev,
        categoryVisuals: {
          ...existingVisuals,
          [key]: {
            ...(existingVisuals[key] || {}),
            image: defaultImg,
          },
        },
      };
      syncedSettings = nextSettings;
      return nextSettings;
    });
    await saveStoreStateToServer({
      mainCategoryImages: next,
      ...(syncedSettings ? { storeSettings: syncedSettings } : {}),
    });
    showToast(`Reset homepage cover image for ${key.toUpperCase()} to default.`, 'info');
  };

  // ✦ Section 2: Dedicated Subcategory Images Management ✦
  const [subcategoryImages, setSubcategoryImages] = useState<Record<string, string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('roshis_subcategory_images_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          const cleaned: Record<string, string> = {};
          Object.entries(parsed).forEach(([k, v]) => {
            const normK = k.toLowerCase().trim();
            const opts = normK === 'western' ? { department: 'women', subcategoryId: 'western' } : { subcategoryId: normK };
            if (typeof v === 'string' && !isLegacyOrStaleCategoryImage(v, opts)) {
              cleaned[normK] = v.trim();
            }
          });
          return cleaned;
        }
      } catch {}
    }
    return {};
  });

  const updateSubcategoryImage = async (subcategoryId: string, imageUrl: string, department?: string) => {
    const dept = department ? normalizeDepartmentKey(department) : undefined;
    const canonId = dept ? normalizeSubcategoryKey(dept, subcategoryId) : subcategoryId.toLowerCase().trim();
    const next = { ...subcategoryImages, [canonId]: imageUrl };
    setSubcategoryImages(next);
    try {
      localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(next));
    } catch {}

    // Update in categories array without touching main category image
    setCategories((prev) =>
      prev.map((c) => {
        const deptMatch = !dept || normalizeDepartmentKey(c.department) === dept;
        const cCanon = dept ? normalizeSubcategoryKey(dept, c.id || c.name) : c.id.toLowerCase();
        const match = deptMatch && (cCanon === canonId || c.id.toLowerCase() === canonId || c.name.toLowerCase() === canonId);
        if (match) return { ...c, image: imageUrl };
        if (c.subcategories && Array.isArray(c.subcategories)) {
          return {
            ...c,
            subcategories: c.subcategories.map((s) =>
              s.id.toLowerCase() === canonId || s.name.toLowerCase() === canonId
                ? { ...s, image: imageUrl }
                : s
            ),
          };
        }
        return c;
      })
    );

    // Sync department-specific visual states
    if (dept === 'women' || (!dept && (canonId.includes('kurta') || canonId === 'two-piece' || canonId === 'three-piece' || canonId === 'western' || canonId === 'cord-set' || canonId === 'inner-wear' || canonId === 'bottom'))) {
      setWomenCategoryVisuals((prev) => {
        const updated = {
          ...prev,
          [canonId]: { ...(prev[canonId] || DEFAULT_WOMEN_CATEGORY_VISUALS[canonId] || {}), image: imageUrl },
        };
        saveStoreStateToServer({ womenCategoryVisuals: updated }).catch(() => {});
        return updated;
      });
    }

    if (dept === 'men') {
      setMenCategoryVisuals((prev) => {
        const updated = {
          ...prev,
          [canonId]: { ...(prev[canonId] || DEFAULT_MEN_CATEGORY_VISUALS[canonId] || {}), image: imageUrl },
        };
        if (canonId === 'kameez-shalwar') {
          updated['shalwar-suit'] = { ...(updated['shalwar-suit'] || updated[canonId]), image: imageUrl };
        }
        saveStoreStateToServer({ menCategoryVisuals: updated }).catch(() => {});
        return updated;
      });
    }

    if (dept === 'herbal-oil') {
      setHairCareSubcategories((prev) => {
        const updated = prev.map((h) =>
          normalizeSubcategoryKey('herbal-oil', h.id || h.name) === canonId
            ? { ...h, image: imageUrl }
            : h
        );
        saveStoreStateToServer({ hairCareSubcategories: updated }).catch(() => {});
        return updated;
      });
    }

    if (dept === 'accessories') {
      setAccessorySubcategories((prev) => {
        const updated = prev.map((a) =>
          normalizeSubcategoryKey('accessories', a.id || a.name) === canonId
            ? { ...a, image: imageUrl }
            : a
        );
        saveStoreStateToServer({ accessorySubcategories: updated }).catch(() => {});
        return updated;
      });
    }

    await saveStoreStateToServer({ subcategoryImages: next });
    showToast(`Subcategory image for "${subcategoryId}" saved permanently!`, 'success');
  };

  const removeSubcategoryImage = async (subcategoryId: string, department?: string) => {
    const dept = department ? normalizeDepartmentKey(department) : undefined;
    const canonId = dept ? normalizeSubcategoryKey(dept, subcategoryId) : subcategoryId.toLowerCase().trim();
    const defaultImg = dept ? SUBCATEGORY_REPRESENTATIVE_IMAGES[dept]?.[canonId]?.image : undefined;
    const next = { ...subcategoryImages };
    delete next[canonId];
    delete next[subcategoryId.toLowerCase().trim()];
    setSubcategoryImages(next);
    try {
      localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(next));
    } catch {}

    if (defaultImg && dept) {
      setCategories((prev) =>
        prev.map((c) =>
          normalizeDepartmentKey(c.department) === dept && normalizeSubcategoryKey(dept, c.id || c.name) === canonId
            ? { ...c, image: defaultImg }
            : c
        )
      );
      if (dept === 'women' && DEFAULT_WOMEN_CATEGORY_VISUALS[canonId]) {
        setWomenCategoryVisuals((prev) => {
          const updated = { ...prev, [canonId]: { ...DEFAULT_WOMEN_CATEGORY_VISUALS[canonId] } };
          saveStoreStateToServer({ womenCategoryVisuals: updated }).catch(() => {});
          return updated;
        });
      }
      if (dept === 'men' && DEFAULT_MEN_CATEGORY_VISUALS[canonId]) {
        setMenCategoryVisuals((prev) => {
          const updated = { ...prev, [canonId]: { ...DEFAULT_MEN_CATEGORY_VISUALS[canonId] } };
          saveStoreStateToServer({ menCategoryVisuals: updated }).catch(() => {});
          return updated;
        });
      }
      if (dept === 'herbal-oil') {
        const defHc = DEFAULT_HAIR_CARE_CATEGORY_ITEMS.find((d) => d.id === canonId);
        if (defHc) {
          setHairCareSubcategories((prev) => {
            const updated = prev.map((h) => (h.id === canonId ? { ...defHc } : h));
            saveStoreStateToServer({ hairCareSubcategories: updated }).catch(() => {});
            return updated;
          });
        }
      }
      if (dept === 'accessories') {
        const defAcc = DEFAULT_ACCESSORY_CATEGORY_ITEMS.find((d) => d.id === canonId);
        if (defAcc) {
          setAccessorySubcategories((prev) => {
            const updated = prev.map((a) => (a.id === canonId ? { ...defAcc } : a));
            saveStoreStateToServer({ accessorySubcategories: updated }).catch(() => {});
            return updated;
          });
        }
      }
    }

    await saveStoreStateToServer({ subcategoryImages: next });
    showToast(`Reset subcategory image for "${subcategoryId}".`, 'info');
  };

  // Dynamic Category Management System
  const [categories, setCategories] = useState<StoreCategory[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('roshis_store_categories_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const existingIds = new Set(parsed.map((c: StoreCategory) => c.id));
            const missing = DEFAULT_STORE_CATEGORIES.filter((c) => !existingIds.has(c.id));
            const merged = missing.length > 0 ? [...parsed, ...missing] : parsed;
            return ensureCanonicalWomenCategories(merged);
          }
        }
      } catch (e) {
        console.warn('Failed to parse categories:', e);
      }
    }
    return ensureCanonicalWomenCategories(DEFAULT_STORE_CATEGORIES);
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_store_categories_v1', JSON.stringify(categories));
    } catch (e) {
      console.warn('Failed to save categories:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ categories }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [categories]);

  const addCategory = (categoryData: Omit<StoreCategory, 'id'> & { id?: string }) => {
    const slug = (categoryData.id || categoryData.name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const newCat: StoreCategory = {
      ...categoryData,
      id: slug,
      order: categoryData.order || categories.length + 1,
    };
    setCategories((prev) => {
      const filtered = prev.filter((c) => c.id !== newCat.id);
      return [...filtered, newCat];
    });
    showToast(`Category "${newCat.name}" created successfully.`, 'success');
  };

  const updateCategory = (id: string, updates: Partial<StoreCategory>) => {
    setCategories((prev) => {
      const updated = prev.map((cat) => {
        const matches =
          cat.id === id ||
          (id === 'shalwar-suit' && (cat.id === 'kameez-shalwar' || cat.name.toLowerCase().includes('shalwar'))) ||
          (id === 'kameez-shalwar' && (cat.id === 'shalwar-suit' || cat.name.toLowerCase().includes('shalwar')));

        if (matches) {
          const u = { ...cat, ...updates };
          if (updates.image !== undefined && updates.image.trim() !== '') {
            const dept = normalizeDepartmentKey(cat.department);
            const canonSub = normalizeSubcategoryKey(dept, cat.id || cat.name);
            setSubcategoryImages((subPrev) => {
              const nextSub = { ...subPrev, [canonSub]: updates.image! };
              try {
                localStorage.setItem('roshis_subcategory_images_v1', JSON.stringify(nextSub));
              } catch {}
              saveStoreStateToServer({ subcategoryImages: nextSub }).catch(() => {});
              return nextSub;
            });
            if (dept === 'women' && DEFAULT_WOMEN_CATEGORY_VISUALS[canonSub]) {
              setWomenCategoryVisuals((wPrev) => ({
                ...wPrev,
                [canonSub]: { ...(wPrev[canonSub] || DEFAULT_WOMEN_CATEGORY_VISUALS[canonSub]), image: updates.image! },
              }));
            }
            if (dept === 'men' || DEFAULT_MEN_CATEGORY_VISUALS[canonSub]) {
              setMenCategoryVisuals((mPrev) => ({
                ...mPrev,
                [canonSub]: { ...(mPrev[canonSub] || DEFAULT_MEN_CATEGORY_VISUALS[canonSub]), image: updates.image! },
              }));
            }
            if (dept === 'herbal-oil') {
              setHairCareSubcategories((hPrev) =>
                hPrev.map((h) => (normalizeSubcategoryKey('herbal-oil', h.id || h.name) === canonSub ? { ...h, image: updates.image! } : h))
              );
            }
            if (dept === 'accessories') {
              setAccessorySubcategories((aPrev) =>
                aPrev.map((a) => (normalizeSubcategoryKey('accessories', a.id || a.name) === canonSub ? { ...a, image: updates.image! } : a))
              );
            }
          }
          return u;
        }
        return cat;
      });

      saveStoreStateToServer({ categories: updated }).catch(() => {});
      return updated;
    });
  };

  const deleteCategory = (id: string) => {
    setCategories((prev) => prev.filter((cat) => cat.id !== id));
    showToast(`Category removed.`, 'info');
  };

  const isCategoryComingSoon = (category: string, subcategoryOrName?: string | null): boolean => {
    // 1. If main category itself is set to Coming Soon, return true
    if (mainCategoryComingSoon[category] === true) {
      return true;
    }

    // 2. If subcategory name or ID is queried, check independent subcategory setting
    if (subcategoryOrName && subcategoryOrName.trim() !== '') {
      const norm = subcategoryOrName.toLowerCase().trim();

      // Check in categories (matches id or name)
      const matchInCategories = categories.find((c) => {
        const cId = (c.id || '').toLowerCase().trim();
        const cName = (c.name || '').toLowerCase().trim();
        const deptMatch = !category || c.department === category;
        return (
          deptMatch &&
          (cId === norm ||
            cName === norm ||
            (norm.includes('kurta') && norm.includes('trouser') && cId.includes('kurta-trouser')) ||
            (norm.includes('waistcoat') && cId.includes('waistcoat')) ||
            ((norm.includes('shalwar') || norm.includes('kameez')) &&
              (cId.includes('shalwar') || cId.includes('kameez'))) ||
            (norm.includes('polo') && cId.includes('polo')) ||
            (norm.includes('t-shirt') && cId.includes('t-shirt')) ||
            (norm.includes('formal') && cId.includes('formal')) ||
            (norm.includes('single') && cId.includes('single')) ||
            (norm.includes('winter') && cId.includes('winter')) ||
            (norm.includes('casual') && cId.includes('casual')) ||
            ((norm.includes('denim') || norm.includes('jean')) && (cId.includes('denim') || cId.includes('jean') || cName.includes('denim') || cName.includes('jean'))) ||
            (norm.includes('girl') && cId.includes('girl')) ||
            (norm.includes('boy') && cId.includes('boy')) ||
            (norm.includes('unisex') && cId.includes('unisex')) ||
            (norm.includes('jewel') && cId.includes('jewel')) ||
            (norm.includes('watch') && cId.includes('watch')) ||
            (norm.includes('bag') && cId.includes('bag')) ||
            (norm.includes('belt') && cId.includes('belt')) ||
            (norm.includes('wallet') && cId.includes('wallet')) ||
            (norm.includes('sunglass') && cId.includes('sunglass')) ||
            (norm.includes('tie') && cId.includes('tie')) ||
            (norm.includes('shawl') && cId.includes('shawl')) ||
            (norm.includes('fragran') && cId.includes('fragran')) ||
            (norm.includes('shoe') && cId.includes('shoe')))
        );
      });

      if (matchInCategories && matchInCategories.comingSoon === true) {
        return true;
      }

      // Check nested subcategories inside categories
      for (const cat of categories) {
        if (cat.subcategories && Array.isArray(cat.subcategories)) {
          const sub = cat.subcategories.find(
            (s) =>
              s.id.toLowerCase() === norm ||
              s.name.toLowerCase() === norm
          );
          if (sub && sub.comingSoon === true) {
            return true;
          }
        }
      }

      // Check accessorySubcategories if category is accessories
      if (category === 'accessories') {
        const acc = accessorySubcategories.find(
          (a) =>
            a.id.toLowerCase() === norm ||
            a.name.toLowerCase() === norm ||
            ((norm.includes('jewel') || norm.includes('jewelry')) &&
              (a.id.includes('jewel') || a.name.toLowerCase().includes('jewel'))) ||
            (norm.includes('watch') && (a.id.includes('watch') || a.name.toLowerCase().includes('watch'))) ||
            (norm.includes('bag') && (a.id.includes('bag') || a.name.toLowerCase().includes('bag'))) ||
            (norm.includes('belt') && (a.id.includes('belt') || a.name.toLowerCase().includes('belt'))) ||
            (norm.includes('wallet') && (a.id.includes('wallet') || a.name.toLowerCase().includes('wallet'))) ||
            (norm.includes('sunglass') && (a.id.includes('sunglass') || a.name.toLowerCase().includes('sunglass'))) ||
            (norm.includes('tie') && (a.id.includes('tie') || a.name.toLowerCase().includes('tie'))) ||
            (norm.includes('shawl') && (a.id.includes('shawl') || a.name.toLowerCase().includes('shawl'))) ||
            (norm.includes('fragran') && (a.id.includes('fragran') || a.name.toLowerCase().includes('fragran'))) ||
            (norm.includes('shoe') && (a.id.includes('shoe') || a.name.toLowerCase().includes('shoe')))
        );
        if (acc && acc.comingSoon === true) {
          return true;
        }
      }

      // Check hairCareSubcategories if category is herbal-oil
      if (category === 'herbal-oil') {
        const hc = hairCareSubcategories.find(
          (h) => h.id.toLowerCase() === norm || h.name.toLowerCase() === norm
        );
        if (hc && hc.comingSoon === true) {
          return true;
        }
      }
    }

    return false;
  };

  // Keep local browser caches warm; server writes happen explicitly in admin CRUD actions
  useEffect(() => {
    try {
      localStorage.setItem('roshis_products_v20', JSON.stringify(products));
    } catch (e) {
      console.warn('LocalStorage limit reached for products, relying on persistent catalog DB:', e);
    }
    persistProductsCatalog(products);
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_cart_v2', JSON.stringify(cart));
    } catch (e) {
      console.warn('Failed to save cart:', e);
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_wishlist_v2', JSON.stringify(wishlist));
    } catch (e) {
      console.warn('Failed to save wishlist:', e);
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_orders_v2', JSON.stringify(orders));
    } catch (e) {
      console.warn('Failed to save orders:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ orders }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_reviews_v2', JSON.stringify(reviews));
    } catch (e) {
      console.warn('Failed to save reviews:', e);
    }
    if (!isServerHydratedRef.current) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ reviews }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [reviews]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_coupons_v2', JSON.stringify(coupons));
    } catch (e) {
      console.warn('Failed to save coupons:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ coupons }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [coupons]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_loyalty_transactions_v2', JSON.stringify(loyaltyTransactions));
    } catch (e) {
      console.warn('Failed to save loyalty transactions:', e);
    }
  }, [loyaltyTransactions]);

  // Keep local browser settings cache warm; server writes happen explicitly in updateStoreSettings
  useEffect(() => {
    try {
      localStorage.setItem('roshis_settings_v2', JSON.stringify(storeSettings));
    } catch (e) {
      console.warn('Failed to save settings:', e);
    }
  }, [storeSettings]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_subscribers_v2', JSON.stringify(subscribers));
    } catch (e) {
      console.warn('Failed to save subscribers:', e);
    }
    if (!isServerHydratedRef.current) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ subscribers }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [subscribers]);

  useEffect(() => {
    try {
      localStorage.setItem('roshis_homepage_top_banners_v3', JSON.stringify(homepageTopBanners));
      localStorage.setItem('roshis_homepage_top_banners_v2', JSON.stringify(homepageTopBanners));
      if (homepageTopBanners[0]) {
        localStorage.setItem('roshis_homepage_top_banner_v1', JSON.stringify(homepageTopBanners[0]));
      }
    } catch (e) {
      console.warn('Failed to save homepage top banners:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ homepageTopBanners }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [homepageTopBanners]);

  // Gentle Web Audio tone for luxury order status alert
  const playNotificationSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc1.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.1); // E5

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(783.99, ctx.currentTime); // G5
      osc2.frequency.exponentialRampToValueAtTime(1046.5, ctx.currentTime + 0.14); // C6

      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(ctx.currentTime + 0.4);
      osc2.stop(ctx.currentTime + 0.4);
    } catch {
      // Graceful fallback if audio is not allowed without user gesture
    }
  };

  // Toast Helpers
  const showToast = (
    message: string,
    type: ToastType = 'success',
    extra?: Partial<Omit<ToastItem, 'id' | 'message' | 'type'>>
  ) => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    const duration = extra?.duration || (type === 'order-status' ? 8000 : 3800);
    setToasts((prev) => [...prev, { id, message, type, ...extra }]);
    setTimeout(() => {
      removeToast(id);
    }, duration);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Real-time Order Status Toast Notification
  const notifyOrderStatusUpdate = ({
    orderId,
    previousStatus,
    newStatus,
    note,
    trackingNumber,
  }: {
    orderId: string;
    previousStatus: OrderStatus;
    newStatus: OrderStatus;
    note?: string;
    trackingNumber?: string;
  }) => {
    const id = `order-status-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    
    // Play gentle chime
    playNotificationSound();

    const orderNotes: Record<OrderStatus, string> = {
      Pending: 'Order has been received and logged in the atelier system.',
      Confirmed: 'Order confirmed and verified by customer concierge.',
      Processing: 'In Tailoring: Master cutting and hand stitching underway.',
      Packed: 'Garments quality inspected and packed in signature ROSHI box.',
      Shipped: 'Dispatched with TCS Express! Package is now in transit.',
      Delivered: 'Package successfully delivered and signed by customer.',
      Cancelled: 'Order has been cancelled.',
      Returned: 'Return parcel initiated.',
      Refunded: 'Refund credited to customer account.',
    };

    const finalNote = note || orderNotes[newStatus] || `Status updated from ${previousStatus} to ${newStatus}.`;

    const statusToast: ToastItem = {
      id,
      type: 'order-status',
      title: `Order #${orderId} Status Updated`,
      orderId,
      previousStatus,
      newStatus,
      trackingNumber,
      message: finalNote,
      actionText: 'Track Order Live',
      duration: 8500,
    };

    setToasts((prev) => [...prev, statusToast]);

    setTimeout(() => {
      removeToast(id);
    }, 8500);
  };

  // Demo helper: Advance an order to its next status milestone to demonstrate real-time notifications
  const advanceOrderStatusDemo = (orderId?: string) => {
    const target = orderId
      ? orders.find((o) => o.id === orderId)
      : orders.find((o) => o.status !== 'Delivered' && o.status !== 'Cancelled') || orders[0];

    if (!target) {
      showToast('No orders found to advance.', 'info');
      return;
    }

    const lifecycle: OrderStatus[] = ['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered'];
    const currentIdx = lifecycle.indexOf(target.status);
    let nextStatus: OrderStatus;
    let sampleNote = '';

    if (currentIdx === -1 || currentIdx >= lifecycle.length - 1) {
      nextStatus = 'Processing';
      sampleNote = 'Artisan tailoring & master pattern cutting restarted for order.';
    } else {
      nextStatus = lifecycle[currentIdx + 1];
      if (nextStatus === 'Confirmed') {
        sampleNote = 'Concierge verified customer delivery address and phone number.';
      } else if (nextStatus === 'Processing') {
        sampleNote = 'Master bespoke tailor allocated. Cutting and stitching underway.';
      } else if (nextStatus === 'Packed') {
        sampleNote = 'Garments passed quality inspection and packed with signature scent.';
      } else if (nextStatus === 'Shipped') {
        sampleNote = 'Handed to TCS Express logistics courier. Line-haul transit active.';
      } else if (nextStatus === 'Delivered') {
        sampleNote = 'Parcel delivered and safely received at destination address.';
      }
    }

    updateOrderStatus(target.id, nextStatus, sampleNote);
  };

  // Navigation Helper
  const navigate = (
    view: ActiveView,
    productId?: string,
    categoryFilter?: ProductCategory | 'all',
    subcategoryFilter?: string | null
  ) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (productId) {
      setSelectedProductId(productId);
    }
    if (view === 'home') {
      setFilters((prev) => ({
        ...prev,
        category: 'all',
        subcategory: null,
      }));
    } else if (categoryFilter !== undefined || subcategoryFilter !== undefined) {
      setFilters((prev) => ({
        ...prev,
        category: categoryFilter !== undefined ? categoryFilter : prev.category,
        subcategory: subcategoryFilter !== undefined ? subcategoryFilter : null,
      }));
    }
    if (activeView === 'admin' && view !== 'admin') {
      refreshStoreFromServer(true);
    }
    setActiveView(view);

    // Sync URL hash cleanly without pushing duplicate identical history entries
    try {
      let targetHash = `#/${view}`;
      if (view === 'women') {
        if (subcategoryFilter?.toLowerCase() === 'innerwear' || subcategoryFilter?.toLowerCase() === 'inner-wear') {
          targetHash = '#/women/inner-wear';
        } else if (subcategoryFilter) {
          targetHash = `#/women/${encodeURIComponent(subcategoryFilter.toLowerCase())}`;
        } else {
          targetHash = '#/women';
        }
      } else if (view === 'western-wear') {
        targetHash = subcategoryFilter
          ? `#/western-wear/${encodeURIComponent(subcategoryFilter.toLowerCase())}`
          : '#/western-wear';
      } else if (view === 'men') {
        targetHash = subcategoryFilter
          ? `#/men/${encodeURIComponent(subcategoryFilter.toLowerCase())}`
          : '#/men';
      } else if (view === 'kids') {
        targetHash = subcategoryFilter
          ? `#/kids/${encodeURIComponent(subcategoryFilter.toLowerCase())}`
          : '#/kids';
      } else if (view === 'herbal-oil') {
        targetHash = subcategoryFilter
          ? `#/hair-care/${encodeURIComponent(subcategoryFilter.toLowerCase().replace(/\s+/g, '-'))}`
          : '#/hair-care';
      } else if (view === 'accessories') {
        targetHash = subcategoryFilter
          ? `#/accessories/${encodeURIComponent(subcategoryFilter.toLowerCase().replace(/\s+/g, '-'))}`
          : '#/accessories';
      } else if (view === 'sale') {
        targetHash = '#/sale';
      } else if (view === 'order-tracking') {
        if (productId) {
          setTrackingOrderId(productId);
          targetHash = `#/order-tracking?orderId=${encodeURIComponent(productId)}`;
        } else {
          targetHash = '#/order-tracking';
        }
      } else if (view === 'home') {
        targetHash = '#/';
      } else if (productId) {
        targetHash = `#/product/${encodeURIComponent(productId)}`;
      }

      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
    } catch {
      // Ignore if iframe history manipulation is restricted
    }
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchQuery('');
  };

  // Cart Calculations
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const cartShipping =
    cartSubtotal === 0 || cartSubtotal > storeSettings.freeShippingThreshold
      ? 0
      : storeSettings.standardShippingFee;

  let cartDiscount = 0;
  if (appliedCoupon && cartSubtotal >= appliedCoupon.minimumSpend) {
    if (appliedCoupon.discountType === 'percentage') {
      cartDiscount = Math.round((cartSubtotal * appliedCoupon.discountValue) / 100);
    } else {
      cartDiscount = appliedCoupon.discountValue;
    }
  }

  const cartTotal = Math.max(0, cartSubtotal + cartShipping - cartDiscount);

  // Cart Actions
  const addToCart = (
    product: Product,
    size: string,
    color: string,
    quantity: number = 1,
    customizedMeasurements?: CustomizedMeasurements
  ) => {
    const effectivePrice = product.salePrice ?? product.price;
    // For customized orders, unique cartItemId so each customized set is stored individually
    const cartItemId = size === 'Customized'
      ? `${product.id}-${size}-${color}-${Date.now()}`
      : `${product.id}-${size}-${color}`;

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === cartItemId);
      if (existingIndex > -1 && size !== 'Customized') {
        const updated = [...prev];
        const newQty = Math.min(product.stock, updated[existingIndex].quantity + quantity);
        updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
        return updated;
      } else {
        const newItem: CartItem = {
          id: cartItemId,
          productId: product.id,
          name: product.name,
          price: effectivePrice,
          image: product.images[0] || '',
          size,
          color,
          quantity: Math.min(product.stock, quantity),
          maxStock: product.stock,
          customizedMeasurements,
        };
        return [...prev, newItem];
      }
    });

    showToast(`Added "${product.name}" (${size}) to your shopping bag.`);
  };

  const updateCartQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: Math.min(item.maxStock, quantity) } : item
      )
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
    showToast('Item removed from shopping bag.', 'info');
  };

  const clearCart = () => {
    setCart([]);
  };

  // Wishlist Actions
  const toggleWishlist = (productId: string) => {
    const isAdded = wishlist.includes(productId);
    const targetProduct = products.find((p) => p.id === productId);
    const productName = targetProduct ? `"${targetProduct.name}"` : 'Item';
    if (isAdded) {
      setWishlist((prev) => prev.filter((id) => id !== productId));
      showToast(`${productName} removed from wishlist.`, 'info');
    } else {
      setWishlist((prev) => [...prev, productId]);
      showToast(`${productName} saved to your wishlist.`);
    }
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  // Modals
  const openSizeGuide = (category?: ProductCategory) => {
    if (category) setSizeGuideCategory(category);
    setSizeGuideModalOpen(true);
  };

  const closeSizeGuide = () => {
    setSizeGuideModalOpen(false);
  };

  // Coupon Logic
  const applyCoupon = (code: string): { success: boolean; message: string } => {
    const cleanCode = code.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === cleanCode && c.active);

    if (!found) {
      return { success: false, message: 'Invalid or inactive promotional code.' };
    }

    const today = new Date().toISOString().split('T')[0];
    if (found.expiryDate < today) {
      return { success: false, message: 'This promotional code has expired.' };
    }

    if (cartSubtotal < found.minimumSpend) {
      return {
        success: false,
        message: `Requires minimum spend of PKR ${found.minimumSpend.toLocaleString()}.`,
      };
    }

    setAppliedCoupon(found);
    showToast(`Promo code "${found.code}" applied!`);
    return { success: true, message: `Code "${found.code}" applied successfully!` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast('Promo code removed.', 'info');
  };

  // Place Order — strictly enforced via backend POST /api/orders (COD only & authoritative shipping)
  const placeOrder = async (
    shippingAddress: ShippingAddress,
    paymentMethod: 'cod' | 'bank_transfer' | 'card'
  ): Promise<Order> => {
    if (paymentMethod !== 'cod') {
      const msg =
        'Only Cash on Delivery (COD) is currently active. Direct Bank Transfer and Credit/Debit Card payments are disabled.';
      showToast(msg, 'error');
      throw new Error(msg);
    }

    const orderRes = await createOrderOnServer({
      shippingAddress,
      paymentMethod: 'cod',
      items: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        image: item.image,
        ...(item.customizedMeasurements ? { customizedMeasurements: item.customizedMeasurements } : {}),
      })),
      couponCode: appliedCoupon?.code || null,
    });

    if (!orderRes.ok || !orderRes.data) {
      const errMsg = orderRes.error || 'Could not place your order. Please try again.';
      showToast(errMsg, 'error');
      throw new Error(errMsg);
    }

    const newOrder: Order = orderRes.data;
    const newOrderId = newOrder.id;
    const timestamp = newOrder.createdAt;

    // Update local product stock counts for responsive UI
    setProducts((prev) =>
      prev.map((prod) => {
        const inCart = cart.find((c) => c.productId === prod.id);
        if (inCart) {
          const newStock = Math.max(0, prod.stock - inCart.quantity);
          const threshold = prod.lowStockThreshold ?? 3;
          const alertEnabled = prod.inventoryAlertEnabled !== false;

          if (alertEnabled && newStock <= threshold) {
            setTimeout(() => {
              showToast(
                newStock === 0
                  ? `⚠️ Out of Stock Alert: "${prod.name}" has completely run out of stock!`
                  : `⚠️ Inventory Alert: "${prod.name}" stock dropped to ${newStock} units (Threshold: ${threshold})!`,
                'warning',
                { title: 'Inventory Alert Triggered' }
              );
            }, 800);
          }

          return {
            ...prod,
            stock: newStock,
            availability: newStock === 0 ? 'out_of_stock' : newStock <= threshold ? 'low_stock' : 'in_stock',
          };
        }
        return prod;
      })
    );

    if (appliedCoupon) {
      setCoupons((prev) =>
        prev.map((c) => (c.code === appliedCoupon.code ? { ...c, usedCount: c.usedCount + 1 } : c))
      );
    }

    setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);
    setLastPlacedOrder(newOrder);

    const pointsEarned = Math.max(1, Math.floor(newOrder.total / 100));
    const loyaltyTx: LoyaltyTransaction = {
      id: `tx-order-${newOrderId}-${Date.now()}`,
      orderId: newOrderId,
      type: 'earned',
      points: pointsEarned,
      description: `Earned from purchase #${newOrderId}`,
      date: timestamp,
      orderTotal: newOrder.total,
    };
    setLoyaltyTransactions((prev) => [loyaltyTx, ...prev]);

    clearCart();
    setAppliedCoupon(null);

    return newOrder;
  };

  // Reviews
  const addReview = (newReviewData: Omit<Review, 'id' | 'date' | 'isApproved'>) => {
    let isUpdate = false;
    setReviews((prev) => {
      const existingIdx = prev.findIndex(
        (r) =>
          (newReviewData.orderId && r.orderId === newReviewData.orderId && r.productId === newReviewData.productId) ||
          (!newReviewData.orderId && r.productId === newReviewData.productId && r.firstName.toLowerCase() === newReviewData.firstName.toLowerCase())
      );

      if (existingIdx !== -1) {
        isUpdate = true;
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          ...newReviewData,
          date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        };
        return updated;
      }

      const newRev: Review = {
        ...newReviewData,
        id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        isApproved: true, // Auto-approve verified customer reviews
        isInternalDemo: false,
      };
      return [newRev, ...prev];
    });

    // Update product rating and review count in products list
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== newReviewData.productId) return p;
        const currentCount = p.reviewCount || 1;
        const currentRating = p.rating || 5;
        const newCount = currentCount + (isUpdate ? 0 : 1);
        const newRating = isUpdate
          ? currentRating
          : Math.round(((currentRating * currentCount + newReviewData.rating) / newCount) * 10) / 10;
        return {
          ...p,
          reviewCount: newCount,
          rating: newRating,
        };
      })
    );

    if (isUpdate) {
      showToast('Your verified garment review has been updated.', 'success');
    } else if (newReviewData.isVerifiedPurchase) {
      const bonusTx: LoyaltyTransaction = {
        id: `tx-rev-${Date.now()}`,
        orderId: newReviewData.orderId,
        type: 'bonus',
        points: 25,
        description: `Verified Review: ${newReviewData.productName}`,
        date: new Date().toISOString(),
      };
      setLoyaltyTransactions((prev) => [bonusTx, ...prev]);
      showToast('Thank you! Review published. +25 Loyalty Points credited!', 'success');
    } else {
      showToast('Thank you! Your verified review has been submitted.');
    }
  };

  // Newsletter
  const subscribeNewsletter = (email: string) => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      return { success: false, message: 'Please enter a valid email address.' };
    }
    const exists = subscribers.some((s) => s.email.toLowerCase() === trimmed);
    if (exists) {
      return { success: false, message: 'This email is already subscribed to ROSHI’S.' };
    }
    const newSub: Subscriber = {
      id: `sub-${Date.now()}`,
      email: trimmed,
      subscribedAt: new Date().toISOString(),
    };
    setSubscribers((prev) => [newSub, ...prev]);
    showToast('Welcome to ROSHI’S! You are now subscribed to our private edits.');
    return { success: true, message: 'Thank you for subscribing!' };
  };

  // Loyalty System Computed Values & Actions
  const loyaltyLifetimePoints = loyaltyTransactions
    .filter((tx) => tx.points > 0)
    .reduce((sum, tx) => sum + tx.points, 0);

  const loyaltyPoints = Math.max(
    0,
    loyaltyTransactions.reduce((sum, tx) => sum + tx.points, 0)
  );

  const loyaltyTier: LoyaltyTier =
    loyaltyLifetimePoints >= 500
      ? 'Platinum'
      : loyaltyLifetimePoints >= 250
      ? 'Gold'
      : 'Silver';

  const calculateOrderPoints = (amount: number) => Math.max(0, Math.floor(amount / 100));

  const redeemLoyaltyPoints = (pointsToRedeem: number) => {
    if (pointsToRedeem <= 0) {
      return { success: false, message: 'Please specify a valid points amount to redeem.' };
    }
    if (pointsToRedeem > loyaltyPoints) {
      return { success: false, message: `Insufficient points. You have ${loyaltyPoints} points available.` };
    }

    const discountValue = pointsToRedeem * 5; // 1 point = PKR 5 voucher value
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const voucherCode = `RSH-LOYALTY-${pointsToRedeem}-${randomSuffix}`;

    const newCoupon: Coupon = {
      code: voucherCode,
      discountType: 'fixed',
      discountValue: discountValue,
      minimumSpend: Math.max(1000, discountValue * 1.5),
      active: true,
      expiryDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      usedCount: 0,
    };

    setCoupons((prev) => [newCoupon, ...prev]);

    const newTx: LoyaltyTransaction = {
      id: `tx-red-${Date.now()}`,
      type: 'redeemed',
      points: -pointsToRedeem,
      description: `Redeemed for PKR ${discountValue.toLocaleString()} voucher (${voucherCode})`,
      date: new Date().toISOString(),
    };

    setLoyaltyTransactions((prev) => [newTx, ...prev]);
    showToast(`Voucher ${voucherCode} created! PKR ${discountValue.toLocaleString()} discount unlocked.`, 'success');

    return {
      success: true,
      message: `Successfully redeemed ${pointsToRedeem} points for voucher code ${voucherCode}!`,
      couponCode: voucherCode,
    };
  };

  // Admin Actions (server-authoritative — never show fake success before server confirmation)
  const addProduct = async (
    prodData: Omit<Product, 'id' | 'createdAt'>
  ): Promise<SaveApiResult<Product>> => {
    const newId = `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newProduct: Product = {
      ...prodData,
      id: newId,
      createdAt: new Date().toISOString(),
    };

    const res = await saveSingleProductToServer(newProduct);
    if (!res.ok) {
      showToast(res.error || 'Failed to save product to server database.', 'error');
      return { ok: false, error: res.error, status: res.status, quotaExceeded: res.quotaExceeded };
    }

    const authoritativeList = Array.isArray(res.data?.products)
      ? (res.data!.products as Product[])
      : [newProduct, ...products];
    setProducts(authoritativeList);
    try {
      localStorage.setItem('roshis_products_v20', JSON.stringify(authoritativeList));
    } catch {}
    persistProductsCatalog(authoritativeList);
    return { ok: true, data: (res.data?.savedProduct as Product) || newProduct };
  };

  const updateProduct = async (
    id: string,
    updates: Partial<Product>
  ): Promise<SaveApiResult<Product>> => {
    const res = await updateSingleProductOnServer(id, updates);
    if (!res.ok) {
      showToast(res.error || 'Failed to update product on server database.', 'error');
      return { ok: false, error: res.error, status: res.status, quotaExceeded: res.quotaExceeded };
    }

    const authoritativeList = Array.isArray(res.data?.products)
      ? (res.data!.products as Product[])
      : products.map((p) => (p.id === id ? { ...p, ...updates, id } : p));
    setProducts(authoritativeList);
    try {
      localStorage.setItem('roshis_products_v20', JSON.stringify(authoritativeList));
    } catch {}
    persistProductsCatalog(authoritativeList);
    return { ok: true, data: res.data?.product as Product };
  };

  const toggleProductOnSale = (productId: string, isOnSale: boolean, salePrice?: number) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const newSalePrice = salePrice !== undefined ? salePrice : (target.salePrice || Math.round(target.price * 0.75));
    const updates: Partial<Product> = {
      isOnSale,
      salePublished: isOnSale ? (target.salePublished !== undefined ? target.salePublished : true) : false,
      salePrice: isOnSale ? newSalePrice : target.salePrice,
      badge: isOnSale ? ('SALE' as const) : (target.badge === 'SALE' ? undefined : target.badge),
    };
    void updateProduct(productId, updates).then((res) => {
      if (res.ok) {
        showToast(
          isOnSale
            ? 'Product marked ON SALE and saved to the server.'
            : 'Product removed from SALE page and saved to the server.',
          'info'
        );
      }
    });
  };

  const updateSaleProduct = (productId: string, updates: Partial<Product>) => {
    void updateProduct(productId, updates);
  };

  const batchUpdateProducts = async (updatedProducts: Product[]): Promise<boolean> => {
    const res = await saveProductsToServerDetailed(updatedProducts);
    if (!res.ok) {
      showToast(res.error || 'Failed to save bulk product updates to server.', 'error');
      return false;
    }
    const authoritativeList = Array.isArray(res.data) ? (res.data as Product[]) : updatedProducts;
    setProducts(authoritativeList);
    try {
      localStorage.setItem('roshis_products_v20', JSON.stringify(authoritativeList));
    } catch {}
    persistProductsCatalog(authoritativeList);
    return true;
  };

  const duplicateProduct = async (id: string): Promise<SaveApiResult<Product>> => {
    const target = products.find((p) => p.id === id);
    if (!target) return { ok: false, error: 'Product not found.' };
    const duplicated: Product = {
      ...target,
      id: `prod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${target.name} (Copy)`,
      sku: `${target.sku}-CP`,
      slug: `${target.slug}-copy-${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toISOString(),
    };
    const res = await saveSingleProductToServer(duplicated);
    if (!res.ok) {
      showToast(res.error || 'Failed to duplicate product on server.', 'error');
      return { ok: false, error: res.error, status: res.status, quotaExceeded: res.quotaExceeded };
    }
    const authoritativeList = Array.isArray(res.data?.products)
      ? (res.data!.products as Product[])
      : [duplicated, ...products];
    setProducts(authoritativeList);
    try {
      localStorage.setItem('roshis_products_v20', JSON.stringify(authoritativeList));
    } catch {}
    persistProductsCatalog(authoritativeList);
    showToast(`Duplicated "${target.name}" and saved to server.`);
    return { ok: true, data: duplicated };
  };

  const deleteProduct = async (id: string): Promise<SaveApiResult<void>> => {
    const res = await deleteSingleProductOnServer(id);
    if (!res.ok) {
      showToast(res.error || 'Failed to delete product from server database.', 'error');
      return { ok: false, error: res.error, status: res.status, quotaExceeded: res.quotaExceeded };
    }
    const authoritativeList = Array.isArray(res.data?.products)
      ? (res.data!.products as Product[])
      : products.filter((p) => p.id !== id);
    setProducts(authoritativeList);
    try {
      localStorage.setItem('roshis_products_v20', JSON.stringify(authoritativeList));
    } catch {}
    persistProductsCatalog(authoritativeList);
    return { ok: true };
  };

  const toggleProductArchive = async (id: string): Promise<SaveApiResult<Product>> => {
    const target = products.find((p) => p.id === id);
    if (!target) return { ok: false, error: 'Product not found.' };
    const res = await updateProduct(id, { isArchived: !target.isArchived });
    if (res.ok) {
      showToast('Product archive status updated and saved.');
    }
    return res;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, note?: string) => {
    const timestamp = new Date().toISOString();
    let previousStatus: OrderStatus | undefined;
    let targetOrder: Order | undefined;

    setOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          previousStatus = o.status;
          targetOrder = o;
          return {
            ...o,
            status,
            statusHistory: [
              ...o.statusHistory,
              { status, timestamp, note: note || `Status updated to ${status}` },
            ],
          };
        }
        return o;
      })
    );

    // Trigger rich real-time order status toast notification
    if (targetOrder && previousStatus && previousStatus !== status) {
      notifyOrderStatusUpdate({
        orderId,
        previousStatus,
        newStatus: status,
        note,
        trackingNumber: targetOrder.trackingNumber,
      });

      // Automated Email Notification System Simulation:
      // Trigger mock email with receipt summary whenever status transitions to 'Shipped' or 'Delivered'
      if (status === 'Shipped' || status === 'Delivered') {
        const emailId = `email-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
        const carrier = targetOrder.trackingNumber.startsWith('LEP') ? 'Leopard Courier' : 'TCS Express';
        const simulatedEmail: SimulatedEmailNotification = {
          id: emailId,
          orderId,
          recipientEmail: targetOrder.customer.email || 'customer@example.com',
          recipientName: targetOrder.customer.fullName || 'Valued Customer',
          status,
          subject:
            status === 'Shipped'
              ? `Your ROSHI’S Order #${orderId} Has Shipped! (${carrier} Consignment #${targetOrder.trackingNumber})`
              : `Delivered: Your ROSHI’S Order #${orderId} Has Arrived! (Receipt Inside)`,
          sentAt: timestamp,
          trackingNumber: targetOrder.trackingNumber,
          carrierName: carrier,
          orderSummary: {
            items: targetOrder.items,
            subtotal: targetOrder.subtotal,
            shippingFee: targetOrder.shippingFee,
            discount: targetOrder.discount,
            total: targetOrder.total,
            paymentMethod: targetOrder.paymentMethod,
            shippingAddress: targetOrder.customer,
          },
          notes: note,
        };

        setSimulatedEmails((prev) => [simulatedEmail, ...prev]);

        // Show immediate notification toast with action to preview the simulated email receipt
        setTimeout(() => {
          showToast(
            `Automated receipt email dispatched to ${simulatedEmail.recipientEmail} (${status}).`,
            'info',
            {
              title: `Email Sent: Order #${orderId}`,
              actionText: 'View Mock Receipt Email',
              onAction: () => setActiveSimulatedEmail(simulatedEmail),
            }
          );
        }, 500);
      }
    } else {
      showToast(`Order ${orderId} status updated to ${status}.`);
    }
  };

  const submitReturnRequest = async (
    orderId: string,
    requestData: {
      items: ReturnRequestItem[];
      overallReason: string;
      customerNotes?: string;
      preferredPickupMethod: 'courier_pickup' | 'atelier_dropoff';
    }
  ): Promise<string> => {
    const rmaCode = `RMA-ROSHI-${Date.now().toString().slice(-6)}`;
    const newReturn: ReturnRequest = {
      id: `return_${Date.now()}`,
      rmaCode,
      orderId,
      customerName: '',
      customerEmail: '',
      items: requestData.items,
      overallReason: requestData.overallReason,
      customerNotes: requestData.customerNotes,
      preferredPickupMethod: requestData.preferredPickupMethod,
      status: 'Under Review',
      createdAt: new Date().toISOString(),
    };

    setOrders((prev) => {
      const updated = prev.map((o) => {
        if (o.id === orderId) {
          newReturn.customerName = o.customer.fullName;
          newReturn.customerEmail = o.customer.email;
          newReturn.customerPhone = o.customer.phone;
          return {
            ...o,
            returnRequest: newReturn,
            statusHistory: [
              ...o.statusHistory,
              {
                status: o.status,
                timestamp: new Date().toISOString(),
                note: `Return/Exchange request submitted (${rmaCode}): ${requestData.overallReason}`,
              },
            ],
          };
        }
        return o;
      });

      try {
        localStorage.setItem('roshis_orders_v2', JSON.stringify(updated));
      } catch {}

      saveStoreStateToServer({ orders: updated }).catch(() => {});
      return updated;
    });

    try {
      await fetch('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReturn),
      });
    } catch {}

    return rmaCode;
  };

  const updateReviewApproval = (reviewId: string, approved: boolean) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, isApproved: approved } : r))
    );
    showToast(`Review ${approved ? 'approved' : 'hidden'}.`);
  };

  const deleteReview = (reviewId: string) => {
    setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    showToast('Review deleted.', 'info');
  };

  const addCoupon = (coupon: Coupon) => {
    setCoupons((prev) => [...prev, coupon]);
    showToast(`Coupon ${coupon.code} created.`);
  };

  const toggleCouponActive = (code: string) => {
    setCoupons((prev) =>
      prev.map((c) => (c.code === code ? { ...c, active: !c.active } : c))
    );
    showToast('Coupon status updated.');
  };

  const deleteCoupon = (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    showToast('Coupon deleted.', 'info');
  };

  const updateStoreSettings = async (
    newSettings: Partial<StoreSettings>
  ): Promise<SaveApiResult<StoreSettings>> => {
    const merged: StoreSettings = {
      ...storeSettings,
      ...newSettings,
      allowCashOnDelivery: true,
      allowBankTransfer: false,
      allowOnlineCard: false,
      socialLinks: sanitizeSocialLinks({
        ...(storeSettings.socialLinks || {}),
        ...(newSettings.socialLinks || {}),
      }),
      categoryVisuals: {
        ...(storeSettings.categoryVisuals || {}),
        ...(newSettings.categoryVisuals || {}),
      },
    };

    let syncedMainImages: Record<string, string> | undefined;
    if (newSettings.categoryVisuals && typeof newSettings.categoryVisuals === 'object') {
      const nextMain = { ...mainCategoryImages };
      Object.entries(newSettings.categoryVisuals).forEach(([k, val]) => {
        const dept = normalizeDepartmentKey(k);
        if (val?.image && !isLegacyOrStaleCategoryImage(val.image, { department: dept })) {
          nextMain[dept] = val.image.trim();
        }
      });
      syncedMainImages = nextMain;
    }

    const res = await saveStoreStateToServerDetailed({
      storeSettings: merged,
      ...(syncedMainImages ? { mainCategoryImages: syncedMainImages } : {}),
    });

    if (!res.ok) {
      showToast(res.error || 'Failed to save Website Settings to server database.', 'error');
      return { ok: false, error: res.error, status: res.status, quotaExceeded: res.quotaExceeded };
    }

    const serverSettings =
      res.data?.storeSettings && typeof res.data.storeSettings === 'object'
        ? { ...merged, ...res.data.storeSettings }
        : merged;

    setStoreSettings(serverSettings);
    try {
      localStorage.setItem('roshis_settings_v2', JSON.stringify(serverSettings));
    } catch {}

    if (syncedMainImages) {
      setMainCategoryImages(syncedMainImages);
      try {
        localStorage.setItem('roshis_main_category_images_v1', JSON.stringify(syncedMainImages));
      } catch {}
    }

    return { ok: true, data: serverSettings };
  };

  const updateHomepageTopBanner = (
    idOrUpdates: string | Partial<HomepageTopBanner>,
    maybeUpdates?: Partial<HomepageTopBanner>
  ) => {
    if (typeof idOrUpdates === 'string') {
      const id = idOrUpdates;
      const updates = maybeUpdates || {};
      setHomepageTopBanners((prev) => {
        const updated = prev.map((b) => (b.id === id ? { ...b, ...updates } : b));
        saveStoreStateToServer({ homepageTopBanners: updated }).catch(() => {});
        return updated;
      });
      showToast('Banner updated successfully.');
    } else {
      const updates = idOrUpdates;
      setHomepageTopBanners((prev) => {
        let updated: HomepageTopBanner[];
        if (prev.length === 0) {
          updated = [{ ...INITIAL_HOMEPAGE_TOP_BANNER, ...updates, id: 'banner-01', order: 1 }];
        } else {
          updated = prev.map((b, idx) => (idx === 0 ? { ...b, ...updates } : b));
        }
        saveStoreStateToServer({ homepageTopBanners: updated }).catch(() => {});
        return updated;
      });
      showToast('Banner updated successfully.');
    }
  };

  const addHomepageTopBanner = (bannerData: Omit<HomepageTopBanner, 'id' | 'order'>) => {
    setHomepageTopBanners((prev) => {
      const maxOrder = prev.reduce((max, b) => Math.max(max, b.order || 0), 0);
      const newBanner: HomepageTopBanner = {
        ...bannerData,
        id: `banner-${Date.now()}`,
        order: maxOrder + 1,
      };
      return [...prev, newBanner];
    });
    showToast('New promotional banner created.');
  };

  const deleteHomepageTopBanner = (id: string) => {
    setHomepageTopBanners((prev) => {
      if (prev.length <= 1) {
        showToast('At least one banner must be kept.', 'error');
        return prev;
      }
      return prev.filter((b) => b.id !== id);
    });
    showToast('Banner deleted.', 'info');
  };

  const reorderHomepageTopBanners = (id: string, direction: 'up' | 'down') => {
    setHomepageTopBanners((prev) => {
      const sorted = [...prev].sort((a, b) => (a.order || 0) - (b.order || 0));
      const idx = sorted.findIndex((b) => b.id === id);
      if (idx === -1) return prev;
      if (direction === 'up' && idx > 0) {
        const currentOrder = sorted[idx].order;
        sorted[idx].order = sorted[idx - 1].order;
        sorted[idx - 1].order = currentOrder;
      } else if (direction === 'down' && idx < sorted.length - 1) {
        const currentOrder = sorted[idx].order;
        sorted[idx].order = sorted[idx + 1].order;
        sorted[idx + 1].order = currentOrder;
      }
      return [...sorted].sort((a, b) => (a.order || 0) - (b.order || 0));
    });
    showToast('Banner order updated.');
  };

  const resetHomepageTopBanners = () => {
    setHomepageTopBanners(INITIAL_HOMEPAGE_TOP_BANNERS);
    showToast('Homepage banners reset to default.');
  };

  const resetHomepageTopBanner = resetHomepageTopBanners;

  const homepageTopBanner = homepageTopBanners[0] || INITIAL_HOMEPAGE_TOP_BANNER;

  // --- Dynamic Category Size Charts System ---
  const [sizeCharts, setSizeCharts] = useState<CategorySizeChart[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('roshis_size_charts_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // merge in any missing default charts if needed
            const existingIds = new Set(parsed.map((sc: CategorySizeChart) => sc.id));
            const missing = DEFAULT_SIZE_CHARTS.filter((sc) => !existingIds.has(sc.id));
            return missing.length > 0 ? [...parsed, ...missing] : parsed;
          }
        }
      } catch (e) {
        console.warn('Failed to parse size charts from localStorage:', e);
      }
    }
    return DEFAULT_SIZE_CHARTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_size_charts_v1', JSON.stringify(sizeCharts));
    } catch (e) {
      console.warn('Failed to save size charts to localStorage:', e);
    }
    if (!isServerHydratedRef.current || !isAdminSessionActive()) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ sizeCharts }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [sizeCharts]);

  const addSizeChart = (chartData: Omit<CategorySizeChart, 'id' | 'updatedAt'>): CategorySizeChart => {
    const newChart: CategorySizeChart = {
      ...chartData,
      id: `sc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    setSizeCharts((prev) => [newChart, ...prev]);
    showToast(`Size chart "${newChart.title}" created successfully.`, 'success');
    return newChart;
  };

  const updateSizeChart = (id: string, updates: Partial<CategorySizeChart>) => {
    setSizeCharts((prev) =>
      prev.map((sc) =>
        sc.id === id
          ? {
              ...sc,
              ...updates,
              updatedAt: new Date().toISOString(),
            }
          : sc
      )
    );
  };

  const deleteSizeChart = (id: string) => {
    setSizeCharts((prev) => prev.filter((sc) => sc.id !== id));
    showToast('Size chart deleted.', 'info');
  };

  const duplicateSizeChart = (id: string, newTitle?: string, newCategory?: string): CategorySizeChart => {
    const source = sizeCharts.find((sc) => sc.id === id);
    const title = newTitle || `${source?.title || 'Size Chart'} (Copy)`;
    const targetCategory = newCategory || (source?.targetCategory ? `${source.targetCategory}-copy` : 'custom');
    const categoryLabel = newCategory
      ? newCategory.charAt(0).toUpperCase() + newCategory.slice(1)
      : `${source?.categoryLabel || 'Custom'} (Copy)`;

    const duplicated: CategorySizeChart = {
      id: `sc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title,
      targetCategory,
      categoryLabel,
      description: source?.description || '',
      notes: source?.notes || '',
      defaultUnit: source?.defaultUnit || 'inches',
      isPublished: true,
      updatedAt: new Date().toISOString(),
      columns: source?.columns ? JSON.parse(JSON.stringify(source.columns)) : [],
      rows: source?.rows ? JSON.parse(JSON.stringify(source.rows)) : [],
    };

    setSizeCharts((prev) => [duplicated, ...prev]);
    showToast(`Size chart duplicated as "${duplicated.title}".`, 'success');
    return duplicated;
  };

  const publishSizeChart = (id: string, isPublished: boolean) => {
    setSizeCharts((prev) =>
      prev.map((sc) =>
        sc.id === id
          ? {
              ...sc,
              isPublished,
              updatedAt: new Date().toISOString(),
            }
          : sc
      )
    );
    showToast(isPublished ? 'Size chart published to store.' : 'Size chart unpublished (draft mode).', 'info');
  };

  const resetSizeCharts = () => {
    setSizeCharts(DEFAULT_SIZE_CHARTS);
    showToast('Size charts reset to store defaults.', 'info');
  };

  const getSizeChartForCategory = (category: string): CategorySizeChart | undefined => {
    const norm = (category || '').toLowerCase().trim();
    const published = sizeCharts.filter((sc) => sc.isPublished);
    if (published.length === 0) return sizeCharts[0];

    // Exact category match
    const exact = published.find(
      (sc) => sc.targetCategory.toLowerCase() === norm || sc.id.toLowerCase() === norm
    );
    if (exact) return exact;

    // Fuzzy matching for e-commerce categories
    if (norm.includes('women') || norm.includes('pret') || norm.includes('lawn') || norm.includes('kurti')) {
      return published.find((sc) => sc.targetCategory === 'women') || published[0];
    }
    if (norm.includes('western') || norm.includes('dress') || norm.includes('top') || norm.includes('blazer')) {
      return published.find((sc) => sc.targetCategory === 'western-wear') || published[0];
    }
    if (norm.includes('men') || norm.includes('shalwar') || norm.includes('waistcoat')) {
      return published.find((sc) => sc.targetCategory === 'men') || published[0];
    }
    if (norm.includes('kid') || norm.includes('child')) {
      return published.find((sc) => sc.targetCategory === 'kids') || published[0];
    }
    if (norm.includes('trouser') || norm.includes('pant') || norm.includes('bottom')) {
      return published.find((sc) => sc.targetCategory === 'trousers') || published[0];
    }
    if (norm.includes('three') || norm.includes('3-piece') || norm.includes('3 piece')) {
      return published.find((sc) => sc.targetCategory === 'three-piece') || published[0];
    }
    if (norm.includes('two') || norm.includes('2-piece') || norm.includes('2 piece')) {
      return published.find((sc) => sc.targetCategory === 'two-piece') || published[0];
    }

    return published[0] || sizeCharts[0];
  };

  // --- Customized Measurement Orders (Atelier Tailoring) ---
  const [customizedOrders, setCustomizedOrders] = useState<CustomizedMeasurementOrder[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('roshis_customized_orders_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (e) {
        console.warn('Failed to parse customized orders from localStorage:', e);
      }
    }
    return DEFAULT_CUSTOMIZED_ORDERS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('roshis_customized_orders_v1', JSON.stringify(customizedOrders));
    } catch (e) {
      console.warn('Failed to save customized orders to localStorage:', e);
    }
    if (!isServerHydratedRef.current) return;
    const timer = setTimeout(() => {
      saveStoreStateToServer({ customizedOrders }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [customizedOrders]);

  const addCustomizedOrder = (
    orderData: Omit<CustomizedMeasurementOrder, 'id' | 'createdAt' | 'updatedAt' | 'status'> & {
      status?: CustomizedOrderStatus;
    }
  ): CustomizedMeasurementOrder => {
    const newRecord: CustomizedMeasurementOrder = {
      ...orderData,
      id: `CM-2026-${String(customizedOrders.length + 82).padStart(3, '0')}`,
      status: orderData.status || 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setCustomizedOrders((prev) => [newRecord, ...prev]);
    return newRecord;
  };

  const updateCustomizedOrderStatus = (id: string, status: CustomizedOrderStatus) => {
    setCustomizedOrders((prev) =>
      prev.map((ord) =>
        ord.id === id
          ? {
              ...ord,
              status,
              updatedAt: new Date().toISOString(),
            }
          : ord
      )
    );
    showToast(`Customized order status updated to ${status}.`, 'success');
  };

  const updateCustomizedOrderNotes = (id: string, adminNotes: string) => {
    setCustomizedOrders((prev) =>
      prev.map((ord) =>
        ord.id === id
          ? {
              ...ord,
              adminNotes,
              updatedAt: new Date().toISOString(),
            }
          : ord
      )
    );
    showToast('Admin notes updated.', 'info');
  };

  const deleteCustomizedOrder = (id: string) => {
    setCustomizedOrders((prev) => prev.filter((ord) => ord.id !== id));
    showToast('Customized order record removed.', 'info');
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        collections,
        cart,
        wishlist,
        orders,
        reviews,
        coupons,
        subscribers,
        storeSettings,
        activeView,
        selectedProductId,
        quickViewProduct,
        sizeGuideModalOpen,
        sizeGuideCategory,
        searchQuery,
        filters,
        appliedCoupon,
        lastPlacedOrder,
        adminRole,
        toasts,
        cartCount,
        cartSubtotal,
        cartShipping,
        cartDiscount,
        cartTotal,

        navigate,
        setSearchQuery,
        setFilters,
        resetFilters,

        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,

        toggleWishlist,
        isInWishlist,

        setQuickViewProduct,
        openSizeGuide,
        closeSizeGuide,
        isSupportChatOpen,
        setIsSupportChatOpen,
        // Product Comparison Feature
        compareProductIds,
        toggleCompareProduct,
        isInCompare,
        clearCompare,
        isCompareModalOpen,
        setIsCompareModalOpen,

        // Recently Viewed Products
        recentlyViewedIds,
        addToRecentlyViewed,
        clearRecentlyViewed,

        showToast,
        removeToast,
        notifyOrderStatusUpdate,
        advanceOrderStatusDemo,

        // Automated Email Notification System Simulation
        simulatedEmails,
        activeSimulatedEmail,
        setActiveSimulatedEmail,
        clearSimulatedEmails,

        applyCoupon,
        removeCoupon,
        placeOrder,
        addReview,
        subscribeNewsletter,

        // Order Tracking
        trackingOrderId,
        setTrackingOrderId,

        // Loyalty Points System
        loyaltyPoints,
        loyaltyTier,
        loyaltyLifetimePoints,
        loyaltyHistory: loyaltyTransactions,
        calculateOrderPoints,
        redeemLoyaltyPoints,

        setAdminRole,
        addProduct,
        updateProduct,
        duplicateProduct,
        deleteProduct,
        toggleProductArchive,
        updateOrderStatus,
        submitReturnRequest,
        updateReviewApproval,
        deleteReview,
        addCoupon,
        toggleCouponActive,
        deleteCoupon,
        updateStoreSettings,
        refreshStoreFromServer,

        womenCategoryVisuals,
        updateWomenCategoryVisual,
        removeWomenCategoryVisual,
        resetWomenCategoryVisual,
        resetAllWomenCategoryVisuals,

        menCategoryVisuals,
        updateMenCategoryVisual,
        removeMenCategoryVisual,
        resetMenCategoryVisual,
        resetAllMenCategoryVisuals,
        addMenCategoryImage,
        removeMenCategoryImageItem,
        setMenCategoryPrimaryImage,

        categories,
        addCategory,
        updateCategory,
        deleteCategory,

        mainCategoryComingSoon,
        updateMainCategoryComingSoon,
        isCategoryComingSoon,

        mainCategoryImages,
        updateMainCategoryImage,
        removeMainCategoryImage,
        subcategoryImages,
        updateSubcategoryImage,
        removeSubcategoryImage,

        homepageTopBanners,
        homepageTopBanner,
        updateHomepageTopBanner,
        addHomepageTopBanner,
        deleteHomepageTopBanner,
        reorderHomepageTopBanners,
        resetHomepageTopBanners,
        resetHomepageTopBanner,

        herbalEssenceSettings,
        updateHerbalEssenceSettings,
        resetHerbalEssenceSettings,

        hairCareSubcategories,
        updateHairCareSubcategory,
        resetHairCareSubcategories,

        accessorySubcategories,
        updateAccessorySubcategory,
        resetAccessorySubcategory,

        addCollection,
        updateCollection,
        deleteCollection,
        toggleCollectionEnabled,
        reorderCollections,
        resetCollections,

        sizeCharts,
        addSizeChart,
        updateSizeChart,
        deleteSizeChart,
        duplicateSizeChart,
        publishSizeChart,
        resetSizeCharts,
        getSizeChartForCategory,

        customizedOrders,
        addCustomizedOrder,
        updateCustomizedOrderStatus,
        updateCustomizedOrderNotes,
        deleteCustomizedOrder,

        saleBanners,
        salePageSettings,
        updateSaleBanners,
        updateSalePageSettings,
        saveSaleManagement,
        resetSaleManagement,

        toggleProductOnSale,
        updateSaleProduct,
        batchUpdateProducts,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
