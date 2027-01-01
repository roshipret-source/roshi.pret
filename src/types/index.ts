export type ProductCategory = 'women' | 'men' | 'kids' | 'western-wear' | 'herbal-oil' | 'accessories';

export type ProductBadge = 'NEW' | 'TRENDING' | 'LIMITED' | 'SALE' | null;

export interface ProductVariant {
  id: string;
  size: string;
  colorName: string;
  colorHex: string;
  stock: number;
}

export interface ProductSizeVariant {
  size: string; // e.g. "150 ML", "200 ML", "250 G", "1 KG"
  price?: number; // PKR regular price override for this size
  salePrice?: number; // PKR optional sale price override for this size
  stock?: number; // available units override for this size
  sku?: string; // optional variation-specific SKU
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: ProductCategory;
  subcategory: string;
  collection: string; // e.g. 'New Season', 'Everyday Edit', 'Elevated Essentials', 'Festive Edit', 'Signature Collection'
  description: string;
  shortDescription: string;
  price: number; // PKR
  salePrice?: number; // PKR
  costPrice?: number; // for admin analytics
  images: string[];
  videos?: string[]; // Up to 2 product videos (MP4, WebM, etc.)
  sizes: string[];
  sizeVariants?: ProductSizeVariant[];
  packagingType?: string; // Separate packaging metadata e.g. "Spray", "Bottle", "Dropper", "Pump", "Jar"
  colors: { name: string; hex: string }[];
  stock: number;
  lowStockThreshold: number;
  inventoryAlertEnabled?: boolean; // Whether admin wants notification if stock falls below lowStockThreshold
  availability: 'in_stock' | 'low_stock' | 'out_of_stock';
  fabric: string;
  care: string;
  rating: number;
  reviewCount: number;
  badge?: ProductBadge;
  tags: string[];
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  createdAt: string;
  isArchived?: boolean;
  gender?: 'men' | 'women' | 'unisex';
  slotNumber?: number; // Slot position within category/subcategory (1-50+)
  isOnSale?: boolean; // Specifically marked as ON SALE for unified SALE page
  saleOrder?: number; // Custom display order on the SALE page
  salePublished?: boolean; // Whether product is published on the SALE page (default: true)
}

export interface CustomizedMeasurements {
  fullName: string;
  phone: string;
  productRef?: string;
  unit: 'inches' | 'cm';
  height?: string;
  shoulder?: string;
  bustChest?: string;
  waist?: string;
  hip?: string;
  armhole?: string;
  sleeveLength?: string;
  upperArm?: string;
  wrist?: string;
  shirtKurtaLength?: string;
  trouserLength?: string;
  thigh?: string;
  knee?: string;
  bottomAnkle?: string;
  otherMeasurement?: string;
  specialInstructions?: string;
  submittedAt?: string;
}

export type CustomizedOrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'In Stitching'
  | 'Completed'
  | 'Cancelled';

export interface CustomizedMeasurementOrder {
  id: string;
  customerName: string;
  phone: string;
  email?: string;
  productId: string;
  productSku: string;
  productName: string;
  productCategory: string;
  productSubcategory?: string;
  productImage: string;
  productPrice: number;
  selectedColor?: string;
  size: 'Customized';
  measurements: CustomizedMeasurements;
  specialInstructions?: string;
  status: CustomizedOrderStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  image: string;
  size: string;
  color: string;
  quantity: number;
  maxStock: number;
  sku?: string;
  packagingType?: string;
  customizedMeasurements?: CustomizedMeasurements;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'
  | 'Refunded';

export type ToastType = 'success' | 'info' | 'error' | 'warning' | 'order-status';

export interface ToastItem {
  id: string;
  message: string;
  type?: ToastType;
  title?: string;
  orderId?: string;
  previousStatus?: OrderStatus;
  newStatus?: OrderStatus;
  trackingNumber?: string;
  timestamp?: string;
  actionText?: string;
  onAction?: () => void;
  duration?: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  province: string;
  postalCode: string;
  notes?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  size: string;
  color: string;
  image: string;
  sku?: string;
  packagingType?: string;
  customizedMeasurements?: CustomizedMeasurements;
}

export interface Order {
  id: string;
  trackingNumber: string;
  customer: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  paymentMethod: 'cod' | 'bank_transfer' | 'card';
  paymentStatus: 'pending' | 'paid' | 'failed';
  status: OrderStatus;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
    note?: string;
  }[];
  createdAt: string;
  returnRequest?: ReturnRequest;
}

export interface ReturnRequestItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  quantity: number;
  reason: string;
  actionType: 'return' | 'exchange';
  exchangeSize?: string;
  exchangeColor?: string;
}

export interface ReturnRequest {
  id: string;
  rmaCode: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: ReturnRequestItem[];
  overallReason: string;
  customerNotes?: string;
  preferredPickupMethod: 'courier_pickup' | 'atelier_dropoff';
  status: 'Under Review' | 'Approved' | 'Pickup Scheduled' | 'Package Received' | 'Resolved';
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  productName: string;
  firstName: string;
  lastName?: string;
  rating: number;
  reviewText: string;
  date: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  isInternalDemo?: boolean;
  orderId?: string;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minimumSpend: number;
  active: boolean;
  expiryDate: string;
  usedCount: number;
}

export interface CollectionItem {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  image: string;
  featuredProductCount: number;
  enabled?: boolean;
  order?: number;
}

export interface StoreSocialLinks {
  tiktok?: string;
  instagram?: string;
  facebook?: string;
  youtube?: string;
  pinterest?: string;
}

export interface CustomCarouselConfig {
  id: string;
  title: string;
  subtitle?: string;
  type: 'bestseller' | 'new-arrival' | 'herbal-essence' | 'collection' | 'custom';
  enabled: boolean;
  order: number;
  productIds?: string[];
  minCapacity: number;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  type: 'image' | 'video';
  size?: string;
  uploadedAt: string;
  category?: string;
}

export interface GenericSliderCard {
  id: string;
  image: string;
  title: string;
  badge?: string;
  tagline?: string;
  description?: string;
  price?: number;
  originalPrice?: number;
  link?: string;
  order?: number;
}

export interface StoreSettings {
  announcementText: string;
  announcementEnabled: boolean;
  freeShippingThreshold: number; // PKR
  standardShippingFee: number; // PKR
  instagramHandle: string;
  socialLinks?: StoreSocialLinks;
  contactEmail: string;
  contactPhone: string;
  storeAddress: string;
  currencySymbol: string;
  allowCashOnDelivery: boolean;
  allowBankTransfer: boolean;
  allowOnlineCard: boolean;
  maintenanceMode: boolean;
  customBrandLogoUrl?: string;
  heroSliderDisplayOrder?: 'admin' | 'random';

  // Opening Motion Carousel Controls
  carouselAutoplay?: boolean;
  carouselSlideDuration?: number; // ms, default 2500
  carouselTransitionSpeed?: number; // ms, default 450
  carouselTransitionStyle?: 'slide' | 'fade' | 'zoom';
  carouselPauseOnHover?: boolean;
  carouselPauseOnInteract?: boolean;
  carouselShowArrows?: boolean;
  carouselShowDots?: boolean;

  // WhatsApp Controls
  whatsappNumber?: string;
  whatsappButtonText?: string;
  whatsappEnabled?: boolean;
  whatsappMessage?: string;
  whatsappPosition?: 'header' | 'floating-right' | 'floating-left';

  // Design & Layout Controls
  primaryBrandColor?: string;
  websiteFontFamily?: 'serif' | 'sans';
  buttonStyle?: 'sharp' | 'rounded' | 'pill';
  sectionSpacing?: 'compact' | 'normal' | 'spacious';

  // SEO Controls
  seoSiteTitle?: string;
  seoMetaDescription?: string;
  seoKeywords?: string;

  // Policies
  returnPolicyText?: string;
  privacyPolicyText?: string;
  termsConditionsText?: string;

  // Homepage Section Configuration
  homepageSectionsOrder?: string[];
  homepageSectionsVisibility?: Record<string, boolean>;

  // Brand & Header Visuals
  brandTagline?: string;
  customBrandLogoHeight?: number;

  // Announcement Bar
  announcementBadge?: string;
  announcementLink?: string;

  // New Arrivals Visuals & Cards
  newArrivalsBadge?: string;
  newArrivalsTitle?: string;
  newArrivalsSubtitle?: string;
  newArrivalsBannerImage?: string;
  newArrivalsCards?: GenericSliderCard[];

  // Bestsellers Visuals & Cards
  bestsellersBadge?: string;
  bestsellersTitle?: string;
  bestsellersSubtitle?: string;
  bestsellersBannerImage?: string;
  bestsellersCards?: GenericSliderCard[];

  // Explore Our Collection Visuals & Cards
  collectionsBadge?: string;
  collectionsTitle?: string;
  collectionsSubtitle?: string;
  collectionsBannerImage?: string;
  collectionsCards?: GenericSliderCard[];

  // Shop By Category Visuals
  shopByCategoryBadge?: string;
  shopByCategoryTitle?: string;
  shopByCategorySubtitle?: string;
  categoryVisuals?: Record<
    string,
    {
      title?: string;
      tagline?: string;
      badge?: string;
      image?: string;
    }
  >;

  // Why Roshi's Trust Visuals
  whyRoshisBadge?: string;
  whyRoshisTitle?: string;
  whyRoshisSubtitle?: string;
  whyRoshisTabs?: Array<{
    title: string;
    subtitle: string;
    description: string;
  }>;

  // Customer Reviews & Instagram Visuals
  reviewsBadge?: string;
  reviewsTitle?: string;
  reviewsSubtitle?: string;
  instagramBadge?: string;
  instagramTitle?: string;
  instagramSubtitle?: string;
}

export interface Subscriber {
  id: string;
  email: string;
  subscribedAt: string;
}

export interface WomenCategoryVisual {
  id: string; // 'eastern-pret' | 'two-piece' | 'three-piece' | 'new-arrivals' | 'sale'
  name: string;
  tagline: string;
  image: string; // data URL or http URL or '' if removed
  defaultImage: string;
  symbol: string;
}

export type MenCategoryGroup = string;

export interface MenCategoryVisual {
  id: string;
  name: string;
  group?: string;
  tagline: string;
  image: string; // primary visual (data URL or http URL or '' if removed)
  defaultImage: string;
  images: string[]; // multi-image support (up to 100 images per category)
  symbol: string;
}

export interface SubcategoryItem {
  id: string;
  name: string;
  tagline?: string;
  image?: string;
  comingSoon?: boolean;
}

export interface StoreCategory {
  id: string; // unique slug e.g. 'watches', 'ties', 'dresses', 'tops', 'hair-oil', 'shampoo', etc.
  name: string; // display name e.g. 'Watches', 'Ties', 'Dresses', 'Tops', 'Hair Oil', 'Shampoo'
  department: ProductCategory; // 'women' | 'western-wear' | 'men' | 'kids' | 'herbal-oil' | 'accessories'
  tagline?: string;
  description?: string;
  image?: string;
  symbol?: string;
  order?: number;
  subcategories?: SubcategoryItem[];
  images?: string[];
  videos?: string[];
  comingSoon?: boolean;
}

export type SlideTextPosition = 'top' | 'center' | 'bottom';
export type SlideTextAlign = 'left' | 'center' | 'right';
export type SlideTextSize = 'small' | 'medium' | 'large';
export type SlideOfferType =
  | 'percentage'
  | 'fixed'
  | 'sale'
  | 'new_arrival'
  | 'seasonal'
  | 'custom'
  | 'none';

export interface HomepageTopBanner {
  id: string;
  order: number;
  enabled: boolean;
  badgeText: string;
  title: string;
  subheading?: string;
  description: string;
  offerType?: SlideOfferType;
  offerHighlight: string;
  discountPercentage?: string;
  discountAmount?: string;
  promoMessage?: string;
  buttonText: string;
  buttonLink: string;
  showButton?: boolean;
  imageUrl: string;
  startDate?: string;
  endDate?: string;

  // Appearance & Positioning
  textPosition?: SlideTextPosition;
  textAlign?: SlideTextAlign;
  textSize?: SlideTextSize;
  headingSize?: SlideTextSize;
  showText?: boolean;

  // Friendly names for simplified management
  bannerName?: string;
  locationLabel?: string;
}

export type AdminRole = 'Super Admin' | 'Store Manager' | 'Order Specialist';

export interface HerbalEssenceBenefit {
  title: string;
  desc: string;
}

export interface HerbalEssenceSlide {
  id: string;
  imageUrl: string;
  title: string;
  badge?: string;
  highlight?: string;
  description?: string;
  rating?: string;
  reviewsCount?: string;
  price?: number | string;
  tag?: string;
}

export interface HerbalEssenceSettings {
  // Advertisement Carousel Slides
  slides?: HerbalEssenceSlide[];

  // Heading & Subtitle
  heading: string;
  showHeading: boolean;
  subheading: string;
  showSubheading: boolean;

  // Description
  description: string;
  showDescription: boolean;

  // Image
  imageUrl: string;
  imageAlt: string;
  imageBadge: string;
  showImageBadge: boolean;

  // Price & Values
  price: number | string;
  originalPrice: number | string;
  salePrice?: number | string;
  showPrice: boolean;

  // Rating & Reviews
  rating: string;
  reviewsCount: string;
  showRating: boolean;

  // Offers & Promo
  showOffer: boolean;
  offerBadge: string; // e.g. "Save PKR 400 · Available in 100ml & 200ml"
  offerHeading?: string;
  offerText?: string; // e.g. "Flat 20% Off"
  discountPercentage?: string; // e.g. "20%"
  discountAmount?: string; // e.g. "400"
  promotionalMessage?: string; // e.g. "Limited Time Botanical Offer"
  offerValidityText?: string;

  // Buttons & Links
  showPrimaryButton: boolean;
  primaryButtonText: string;
  primaryButtonLink: string;
  showSecondaryButton: boolean;
  secondaryButtonText: string;
  secondaryButtonLink: string;

  // Guarantee / Trust
  guaranteeText: string;
  showGuarantee: boolean;

  // Benefits
  showBenefits: boolean;
  benefits: HerbalEssenceBenefit[];
}

export interface SizeChartColumn {
  id: string;
  name: string;
  unit?: 'inches' | 'cm';
}

export interface SizeChartRow {
  id: string;
  sizeName: string; // e.g. "Small", "Medium", "Large", "Customized", "XS", "XL", "XXL"
  isCustom?: boolean; // When true, links to Customized Measurement Form
  values: Record<string, string>; // columnId -> inches value
  valuesCm?: Record<string, string>; // columnId -> cm value
}

export interface CategorySizeChart {
  id: string;
  title: string;
  targetCategory: string; // e.g. "women", "western-wear", "men", "kids", "trousers", "kurtas", "shirts", "three-piece", "two-piece", or custom slug
  categoryLabel: string;
  description?: string;
  columns: SizeChartColumn[];
  rows: SizeChartRow[];
  defaultUnit: 'inches' | 'cm';
  isPublished: boolean;
  notes?: string;
  updatedAt: string;
}

export type LoyaltyTier = 'Silver' | 'Gold' | 'Platinum';

export interface LoyaltyTransaction {
  id: string;
  orderId?: string;
  type: 'earned' | 'redeemed' | 'bonus';
  points: number;
  description: string;
  date: string;
  orderTotal?: number;
}

export interface SimulatedEmailNotification {
  id: string;
  orderId: string;
  recipientEmail: string;
  recipientName: string;
  status: 'Shipped' | 'Delivered';
  subject: string;
  sentAt: string;
  trackingNumber: string;
  carrierName: string;
  orderSummary: {
    items: OrderItem[];
    subtotal: number;
    shippingFee: number;
    discount: number;
    total: number;
    paymentMethod: string;
    shippingAddress: ShippingAddress;
  };
  carrierLink?: string;
  notes?: string;
}

export interface SaleBannerItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string; // e.g. "FLAT 50% OFF", "UP TO 40% OFF", "MEGA SALE", "CLEARANCE"
  discountTag?: string; // e.g. "50% OFF"
  image: string; // Permanent image URL (/uploads/... or full URL)
  linkUrl?: string; // e.g. "#/women", "#/shop"
  linkText?: string; // e.g. "Shop Women’s Sale"
  isActive: boolean; // Publish / Unpublish toggle
  order: number; // Order index for arrangement
  description?: string;
}

export interface SalePageSettings {
  pageTitle: string;
  pageSubtitle: string;
  topAnnouncement: string;
  announcementEnabled: boolean;
  heroBannerImage?: string;
  heroBannerTitle?: string;
  heroBannerSubtitle?: string;
  heroBadge?: string;
  heroButtonText?: string;
  heroButtonLink?: string;
  showSaleProducts: boolean;
  saleProductsTitle: string;
  saleDiscountFilter: 'all' | '30' | '40' | '50';
}

export type ActiveView = 
  | 'home'
  | 'shop'
  | 'women'
  | 'men'
  | 'western-wear'
  | 'kids'
  | 'herbal-oil'
  | 'accessories'
  | 'sale'
  | 'collections'
  | 'new-arrivals'
  | 'bestsellers'
  | 'product-detail'
  | 'cart'
  | 'checkout'
  | 'order-success'
  | 'account'
  | 'wishlist'
  | 'admin'
  | 'about'
  | 'contact'
  | 'order-tracking'
  | 'shipping-policy'
  | 'return-policy'
  | 'faq'
  | 'privacy-policy'
  | 'terms';
