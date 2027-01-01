import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { CustomizedMeasurementModal } from '../common/CustomizedMeasurementModal';
import { SmartSizeRecommenderModal, SizeRecommendationResult } from './SmartSizeRecommenderModal';
import { CustomizedMeasurements } from '../../types';
import { ProductReviewsSection, CATEGORY_DEFAULT_REVIEWS } from './ProductReviewsSection';
import { ProductImageZoom, ZoomMode, getHighResImageUrl } from './ProductImageZoom';
import {
  getEffectivePackagingType,
  getEffectiveProductSizeVariants,
  getVariantPricingAndStock,
  isHairCareCategory,
  ResolvedVariantDetails,
} from '../../utils/hairCareSizes';
import {
  Heart,
  ShoppingBag,
  Zap,
  Ruler,
  Check,
  Truck,
  RotateCcw,
  ShieldCheck,
  Star,
  ChevronDown,
  ChevronUp,
  Share2,
  Bell,
  Play,
  Video,
  Film,
  Sparkles,
  Copy,
  ExternalLink,
  MessageCircle,
  Mail,
  X,
  ChevronLeft,
  ChevronRight,
  Palette,
  ZoomIn,
  ZoomOut,
  Move,
} from 'lucide-react';

// Helper to determine if a hex color has light luminance for proper contrast
const isLightColor = (hex: string): boolean => {
  if (!hex) return false;
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    const r = parseInt(cleanHex[0] + cleanHex[0], 16);
    const g = parseInt(cleanHex[1] + cleanHex[1], 16);
    const b = parseInt(cleanHex[2] + cleanHex[2], 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 185;
  }
  if (cleanHex.length === 6) {
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 185;
  }
  return false;
};

export const ProductDetailView: React.FC = () => {
  const {
    products,
    selectedProductId,
    addToCart,
    toggleWishlist,
    isInWishlist,
    openSizeGuide,
    navigate,
    showToast,
    reviews,
    recentlyViewedIds,
    addToRecentlyViewed,
    clearRecentlyViewed,
    storeSettings,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) || products[0];

  // Track product view in session for 'Recently Viewed Products'
  useEffect(() => {
    if (product?.id) {
      addToRecentlyViewed(product.id);
    }
  }, [product?.id, addToRecentlyViewed]);

  const recentlyViewedProducts = useMemo(() => {
    if (!product || !recentlyViewedIds) return [];
    return recentlyViewedIds
      .filter((id) => id !== product.id)
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is typeof product => Boolean(p));
  }, [recentlyViewedIds, product, products]);

  const [brokenMediaUrls, setBrokenMediaUrls] = useState<Record<string, boolean>>({});

  // Unified Media: up to 5 images + up to 2 videos
  const mediaItems = useMemo(() => {
    if (!product) return [];
    const items: { type: 'image' | 'video'; url: string; label: string }[] = [];
    (product.images || []).slice(0, 5).forEach((url, i) => {
      const clean = typeof url === 'string' ? url.trim() : '';
      if (clean && !brokenMediaUrls[clean]) {
        items.push({ type: 'image', url: clean, label: `Image ${i + 1}` });
      }
    });
    (product.videos || []).slice(0, 2).forEach((url, i) => {
      const clean = typeof url === 'string' ? url.trim() : '';
      if (clean) {
        items.push({ type: 'video', url: clean, label: `Video ${i + 1}` });
      }
    });
    return items;
  }, [product, brokenMediaUrls]);

  const [activeMediaIdx, setActiveMediaIdx] = useState(0);

  useEffect(() => {
    let targetIdx = 0;
    try {
      const requestedUrl = sessionStorage.getItem('roshis_pdp_focus_media_url');
      if (requestedUrl && mediaItems.length > 0) {
        const foundIdx = mediaItems.findIndex((m) => m.url === requestedUrl);
        if (foundIdx >= 0) targetIdx = foundIdx;
        sessionStorage.removeItem('roshis_pdp_focus_media_url');
      }
    } catch {
      // Ignore storage errors
    }
    setActiveMediaIdx(targetIdx);
  }, [product?.id]);

  const isHairCareProduct = isHairCareCategory(product?.category);
  const isApparelProduct = !isHairCareProduct && product.category !== 'accessories';

  const hairCareVariants = useMemo(
    () => (isHairCareProduct ? getEffectiveProductSizeVariants(product) : []),
    [isHairCareProduct, product]
  );

  // Compute available sizes:
  // For apparel, always clearly show the four options: Small, Medium, Large, Customized
  // For Hair Care, show ONLY this product's actual normalized ML/G/KG sizes (never SPRAY)
  const availableSizes = useMemo(() => {
    if (isHairCareProduct) {
      return hairCareVariants.map((v) => v.size);
    }
    if (!isApparelProduct) {
      return product.sizes || [];
    }
    const standardBase = ['Small', 'Medium', 'Large', 'Customized'];
    const existing = product.sizes || [];
    const merged = [...standardBase];
    existing.forEach((s) => {
      const trimmed = s.trim();
      const lower = trimmed.toLowerCase();
      if (lower !== 's' && lower !== 'm' && lower !== 'l' && lower !== 'small' && lower !== 'medium' && lower !== 'large' && lower !== 'customized' && !merged.includes(trimmed)) {
        merged.push(trimmed);
      }
    });
    return merged;
  }, [product.sizes, isApparelProduct, isHairCareProduct, hairCareVariants]);

  const packagingType = useMemo(
    () => (isHairCareProduct ? getEffectivePackagingType(product) : undefined),
    [isHairCareProduct, product]
  );

  const [selectedSize, setSelectedSize] = useState(() => {
    if (isHairCareProduct) {
      return hairCareVariants.length === 1 ? hairCareVariants[0].size : '';
    }
    return product?.sizes[0] || 'Small';
  });
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState(product?.colors?.[0]?.name || '');
  const [hoveredColor, setHoveredColor] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string>('details');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [savedMeasurements, setSavedMeasurements] = useState<CustomizedMeasurements | null>(null);
  const [isSmartRecommenderOpen, setIsSmartRecommenderOpen] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState<SizeRecommendationResult | null>(null);

  // Image Magnification & High-Resolution Fabric Inspection State
  const [zoomLevel, setZoomLevel] = useState<number>(3);
  const [zoomMode, setZoomMode] = useState<ZoomMode>('panel');
  const [isFullScreenZoomOpen, setIsFullScreenZoomOpen] = useState<boolean>(false);
  const [modalZoomScale, setModalZoomScale] = useState<number>(2.5);
  const [modalPan, setModalPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingModal, setIsDraggingModal] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const imageMediaIndices = useMemo(
    () =>
      mediaItems
        .map((item, index) => (item.type === 'image' ? index : -1))
        .filter((index) => index >= 0),
    [mediaItems]
  );

  // Fullscreen inspector keyboard shortcuts & scroll lock
  useEffect(() => {
    if (!isFullScreenZoomOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullScreenZoomOpen(false);
      } else if (e.key === '+' || e.key === '=') {
        setModalZoomScale((prev) => Math.min(4, +(prev + 0.5).toFixed(1)));
      } else if (e.key === '-' || e.key === '_') {
        setModalZoomScale((prev) => Math.max(1, +(prev - 0.5).toFixed(1)));
      } else if (e.key === '0') {
        setModalZoomScale(1);
        setModalPan({ x: 0, y: 0 });
      } else if (e.key === 'ArrowRight' && imageMediaIndices.length > 1) {
        const pos = imageMediaIndices.indexOf(activeMediaIdx);
        const nextIdx = imageMediaIndices[(pos + 1) % imageMediaIndices.length];
        setActiveMediaIdx(nextIdx);
        setModalPan({ x: 0, y: 0 });
      } else if (e.key === 'ArrowLeft' && imageMediaIndices.length > 1) {
        const pos = imageMediaIndices.indexOf(activeMediaIdx);
        const prevIdx =
          imageMediaIndices[(pos - 1 + imageMediaIndices.length) % imageMediaIndices.length];
        setActiveMediaIdx(prevIdx);
        setModalPan({ x: 0, y: 0 });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullScreenZoomOpen, activeMediaIdx, imageMediaIndices]);

  const handleModalMouseDown = (e: React.MouseEvent) => {
    if (modalZoomScale <= 1) return;
    setIsDraggingModal(true);
    dragStartRef.current = { x: e.clientX - modalPan.x, y: e.clientY - modalPan.y };
  };

  const handleModalMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingModal) return;
    setModalPan({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleModalMouseUp = () => {
    setIsDraggingModal(false);
  };

  const handleModalTouchStart = (e: React.TouchEvent) => {
    if (modalZoomScale <= 1 || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setIsDraggingModal(true);
    dragStartRef.current = { x: touch.clientX - modalPan.x, y: touch.clientY - modalPan.y };
  };

  const handleModalTouchMove = (e: React.TouchEvent) => {
    if (!isDraggingModal || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setModalPan({
      x: touch.clientX - dragStartRef.current.x,
      y: touch.clientY - dragStartRef.current.y,
    });
  };

  const handleModalTouchEnd = () => {
    setIsDraggingModal(false);
  };

  const handleModalWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      setModalZoomScale((prev) => Math.min(4, +(prev + 0.25).toFixed(2)));
    } else {
      setModalZoomScale((prev) => Math.max(1, +(prev - 0.25).toFixed(2)));
    }
  };

  useEffect(() => {
    if (isApparelProduct) {
      setSelectedSize('Small');
    } else if (isHairCareProduct) {
      const vars = getEffectiveProductSizeVariants(product);
      setSelectedSize(vars.length === 1 ? vars[0].size : '');
    } else {
      setSelectedSize(product.sizes[0] || 'Standard');
    }
    setSizeError(null);
    const initialColor = product?.colors && product.colors.length > 0 ? product.colors[0].name : '';
    setSelectedColor(initialColor);
    setHoveredColor(null);
    setSavedMeasurements(null);
    setQuantity(1);
  }, [product.id, isApparelProduct, isHairCareProduct]);

  const activeVariantInfo = useMemo((): ResolvedVariantDetails => {
    if (!product) {
      return {
        size: '',
        price: 0,
        salePrice: undefined,
        effectivePrice: 0,
        stock: 0,
        sku: '',
        inStock: false,
        lowStock: false,
        hasSale: false,
        discountPercent: 0,
      };
    }
    return getVariantPricingAndStock(
      product,
      selectedSize || (hairCareVariants.length === 1 ? hairCareVariants[0].size : '')
    );
  }, [product, selectedSize, hairCareVariants]);

  if (!product) {
    return (
      <div className="py-24 text-center">
        <p>Product not found.</p>
        <button onClick={() => navigate('shop')} className="mt-4 text-[#B91C1C] underline">
          Back to Shop
        </button>
      </div>
    );
  }

  const isFavorited = isInWishlist(product.id);
  const displayPrice = activeVariantInfo.price;
  const hasSale = activeVariantInfo.hasSale;
  const currentPrice = activeVariantInfo.effectivePrice;
  const discountPercent = activeVariantInfo.discountPercent;
  const activeStock = activeVariantInfo.stock;
  const activeSku = activeVariantInfo.sku || product.sku;
  const isOutOfStock = !activeVariantInfo.inStock;

  // Available color variants with fallback
  const availableColors = useMemo(() => {
    if (product.colors && product.colors.length > 0) {
      return product.colors;
    }
    return [{ name: 'Standard Edition', hex: '#211C1D' }];
  }, [product.colors]);

  // Fetch category-based products for "You May Also Like" with smart subcategory prioritization
  const relatedCategoryProducts = useMemo(() => {
    if (!product) return [];

    // 1. Same category items (excluding current product)
    const sameCategory = products.filter(
      (p) => !p.isArchived && p.id !== product.id && p.category === product.category
    );

    // Prioritize products matching subcategory first, then other products in this category
    const matchingSubcategory = sameCategory.filter(
      (p) => product.subcategory && p.subcategory === product.subcategory
    );
    const otherCategory = sameCategory.filter(
      (p) => !product.subcategory || p.subcategory !== product.subcategory
    );

    let list = [...matchingSubcategory, ...otherCategory];

    // If category has fewer than 4 items, supplement with same collection or top catalog items
    if (list.length < 4) {
      const sameCollection = products.filter(
        (p) =>
          !p.isArchived &&
          p.id !== product.id &&
          p.category !== product.category &&
          product.collection &&
          p.collection === product.collection &&
          !list.some((item) => item.id === p.id)
      );
      list = [...list, ...sameCollection];
    }

    if (list.length < 4) {
      const bestsellers = products.filter(
        (p) =>
          !p.isArchived &&
          p.id !== product.id &&
          !list.some((item) => item.id === p.id)
      );
      list = [...list, ...bestsellers];
    }

    // Up to 12 items for a rich horizontal browsing rail
    return list.slice(0, 12);
  }, [products, product?.id, product?.category, product?.subcategory, product?.collection]);

  const categoryDisplayName = useMemo(() => {
    if (!product?.category) return 'Ready to Wear';
    switch (product.category) {
      case 'women':
        return "Women’s Pret";
      case 'western-wear':
        return 'Western Wear';
      case 'men':
        return 'Menswear';
      case 'kids':
        return 'Kids Collection';
      case 'herbal-oil':
        return 'Botanical Hair Care';
      case 'accessories':
        return 'Accessories';
      default:
        return 'Curated Edits';
    }
  }, [product?.category]);

  // Horizontal scroll state & controllers for "You May Also Like"
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 10);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [relatedCategoryProducts.length]);

  const handleScrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -320, behavior: 'smooth' });
      setTimeout(checkScroll, 350);
    }
  };

  const handleScrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 320, behavior: 'smooth' });
      setTimeout(checkScroll, 350);
    }
  };

  // Reviews for this product - unified with real reviews & category defaults
  const productReviews = useMemo(() => {
    const fromContext = reviews.filter((r) => r.productId === product.id && r.isApproved);
    if (fromContext.length > 0) return fromContext;

    const catDefaults = CATEGORY_DEFAULT_REVIEWS[product.category] || CATEGORY_DEFAULT_REVIEWS.women || [];
    return catDefaults.map((d, i) => ({
      ...d,
      id: `default-rev-${product.id}-${i}`,
      productId: product.id,
      productName: product.name,
    }));
  }, [reviews, product.id, product.category, product.name]);

  const avgProductRating = useMemo(() => {
    if (productReviews.length === 0) return product.rating || 5;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return Math.round((sum / productReviews.length) * 10) / 10;
  }, [productReviews, product.rating]);

  // Smooth scroll to reviews section without disturbing routing hash
  const scrollToReviews = () => {
    const el = document.getElementById('reviews-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddToCart = () => {
    if (isHairCareProduct && availableSizes.length > 1 && !selectedSize) {
      setSizeError('Please select a size before adding to cart.');
      showToast('Please select a size option first.', 'warning');
      return;
    }
    const finalSize = selectedSize || (availableSizes.length === 1 ? availableSizes[0] : '');
    if (isOutOfStock) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }
    if (finalSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }
    setSizeError(null);
    addToCart(product, finalSize, selectedColor, quantity, savedMeasurements || undefined);
    showToast('Added to cart successfully.');
  };

  const handleBuyNow = () => {
    if (isHairCareProduct && availableSizes.length > 1 && !selectedSize) {
      setSizeError('Please select a size before proceeding to checkout.');
      showToast('Please select a size option first.', 'warning');
      return;
    }
    const finalSize = selectedSize || (availableSizes.length === 1 ? availableSizes[0] : '');
    if (isOutOfStock) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }
    if (finalSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }
    setSizeError(null);
    addToCart(product, finalSize, selectedColor, quantity, savedMeasurements || undefined);
    navigate('checkout');
  };

  // Generate accurate, permanent direct link to this specific product
  const directProductUrl = useMemo(() => {
    if (!product) return '';
    try {
      const origin = window.location.origin;
      const pathname = window.location.pathname.replace(/\/$/, '');
      return `${origin}${pathname}#/product/${product.id}`;
    } catch {
      return window.location.href;
    }
  }, [product?.id]);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Notify Me for Out-of-Stock items
  const [isNotifyModalOpen, setIsNotifyModalOpen] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifySize, setNotifySize] = useState<string>('');
  const [notifySuccess, setNotifySuccess] = useState(false);
  const [isSubmittingNotify, setIsSubmittingNotify] = useState(false);

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEmail || !notifyEmail.includes('@') || !notifyEmail.includes('.')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    setIsSubmittingNotify(true);
    try {
      const existingRaw = localStorage.getItem('roshis_back_in_stock_notifications');
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      const newEntry = {
        id: `notify_${Date.now()}`,
        productId: product.id,
        productName: product.name,
        email: notifyEmail.trim().toLowerCase(),
        size: notifySize || selectedSize || 'Any Size',
        color: selectedColor || product.colors?.[0]?.name || 'Standard',
        createdAt: new Date().toISOString(),
      };
      list.push(newEntry);
      localStorage.setItem('roshis_back_in_stock_notifications', JSON.stringify(list));

      // Synchronize with persistent server endpoint
      try {
        await fetch('/api/back-in-stock-notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newEntry),
        });
      } catch {}

      setNotifySuccess(true);
      showToast(`We'll notify ${notifyEmail} as soon as this item is restocked!`, 'success');
    } catch {
      showToast('Notification request submitted successfully!', 'success');
      setNotifySuccess(true);
    } finally {
      setIsSubmittingNotify(false);
    }
  };

  // Safe clipboard copy helper with legacy fallback for sandboxed/restrictive environments
  const copyDirectLink = async (): Promise<boolean> => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(directProductUrl);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = directProductUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '0';
        textArea.setAttribute('readonly', '');
        document.body.appendChild(textArea);
        textArea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setIsCopied(true);
      showToast('Product direct link copied to clipboard!', 'success');
      setTimeout(() => setIsCopied(false), 3000);
    } else {
      showToast('Unable to copy automatically. Please copy the link below.', 'error');
    }
    return success;
  };

  const handleShareClick = async () => {
    // 1. Immediately copy the direct product link to clipboard
    await copyDirectLink();
    // 2. Open the comprehensive sharing modal with 1-click social channels
    setIsShareModalOpen(true);
  };

  const toggleAccordion = (key: string) => {
    setOpenAccordion(openAccordion === key ? '' : key);
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-24">
      {/* Breadcrumbs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 border-b border-[#211C1D]/10">
        <nav className="flex items-center gap-2 text-xs text-stone-500 font-sans">
          <button onClick={() => navigate('home')} className="hover:text-[#B91C1C]">
            Home
          </button>
          <span>{product.category === 'herbal-oil' ? '→' : '/'}</span>
          <button
            onClick={() => navigate(product.category, undefined, product.category, null)}
            className="hover:text-[#B91C1C]"
          >
            {product.category === 'kids'
              ? 'Kids Collection'
              : product.category === 'men'
              ? 'Men’s Collection'
              : product.category === 'women'
              ? 'Women’s Pret'
              : product.category === 'accessories'
              ? 'Other Accessories'
              : product.category === 'herbal-oil'
              ? 'Hair Care'
              : product.category}
          </button>
          {product.subcategory && (
            <>
              <span>{product.category === 'herbal-oil' ? '→' : '/'}</span>
              <button
                onClick={() => navigate(product.category, undefined, product.category, product.subcategory)}
                className="hover:text-[#B91C1C]"
              >
                {product.subcategory}
              </button>
            </>
          )}
          <span>{product.category === 'herbal-oil' ? '→' : '/'}</span>
          <span className="text-[#211C1D] font-medium truncate max-w-xs">{product.name}</span>
        </nav>
      </div>

      {/* Main PDP Grid: Gallery Left, Contiguous Purchase Module Right */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          
          {/* Media Left (7 columns) */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-4">
            {/* Thumbnails strip (Hidden for Hair Care to remove gallery switching) */}
            {!isHairCareProduct && mediaItems.length > 1 && (
              <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto shrink-0 md:w-20 scrollbar-none">
                {mediaItems.map((item, idx) => (
                  <button
                    key={`${item.type}-${item.url}-${idx}`}
                    onClick={() => setActiveMediaIdx(idx)}
                    className={`relative aspect-[3/4] w-16 md:w-full overflow-hidden border-2 transition-all cursor-pointer bg-stone-900 ${
                      activeMediaIdx === idx ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/20 shadow-xs' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                    title={item.label}
                  >
                    {item.type === 'image' ? (
                      <img
                        src={item.url}
                        alt={item.label}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenMediaUrls((prev) =>
                            prev[item.url] ? prev : { ...prev, [item.url]: true }
                          )
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full relative bg-stone-950 flex flex-col items-center justify-center">
                        <video src={item.url} preload="metadata" className="w-full h-full object-cover opacity-60 pointer-events-none" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <div className="w-6 h-6 rounded-full bg-[#B91C1C] flex items-center justify-center shadow-xs">
                            <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                          </div>
                        </div>
                        <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] font-mono text-center text-white py-0.5 leading-none">
                          VIDEO {mediaItems.filter((m, i) => m.type === 'video' && i <= idx).length}
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Main Media Stage: Clean direct image/video for Hair Care (no zoom/fullscreen/gallery), zoom inspector for Apparel */}
            {mediaItems[activeMediaIdx]?.type === 'video' ? (
              <div className="flex-1 relative aspect-[3/4] bg-black overflow-hidden border border-[#211C1D]/10 shadow-sm flex items-center justify-center">
                <video
                  key={mediaItems[activeMediaIdx].url}
                  src={mediaItems[activeMediaIdx].url}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-4 left-4 z-10 pointer-events-none">
                  <span className="text-[10px] uppercase tracking-widest font-semibold px-2.5 py-1 bg-black/80 text-white backdrop-blur-xs flex items-center gap-1.5 shadow-sm border border-white/10">
                    <Film className="w-3 h-3 text-[#C9AA72]" />
                    <span>{mediaItems[activeMediaIdx].label}</span>
                  </span>
                </div>
                <div className="absolute top-4 right-4 z-10">
                  <button
                    type="button"
                    onClick={handleShareClick}
                    className="w-10 h-10 rounded-full bg-white/95 hover:bg-white text-stone-800 hover:text-[#B91C1C] flex items-center justify-center transition-colors shadow-sm cursor-pointer border border-stone-200/80"
                    title="Share product direct link"
                    aria-label="Share product direct link"
                  >
                    {isCopied ? (
                      <Check className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ) : isHairCareProduct ? (
              <div className="flex-1 relative aspect-[3/4] bg-[#F5EFE6] overflow-hidden border border-[#211C1D]/10 shadow-sm">
                <img
                  src={mediaItems[activeMediaIdx]?.url || product.images[0]}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    const currentUrl = mediaItems[activeMediaIdx]?.url;
                    if (currentUrl) {
                      setBrokenMediaUrls((prev) =>
                        prev[currentUrl] ? prev : { ...prev, [currentUrl]: true }
                      );
                    }
                  }}
                  className="w-full h-full object-cover object-top"
                />
                {product.badge && (
                  <div className="absolute top-4 left-4 z-10 pointer-events-none">
                    <span className="text-xs uppercase tracking-widest font-semibold px-2.5 py-1 bg-[#211C1D] text-white shadow-xs">
                      {product.badge}
                    </span>
                  </div>
                )}
                <div className="absolute top-4 right-4 z-10">
                  <button
                    type="button"
                    onClick={handleShareClick}
                    className="w-10 h-10 rounded-full bg-white/95 hover:bg-white text-stone-800 hover:text-[#B91C1C] flex items-center justify-center transition-colors shadow-sm cursor-pointer border border-stone-200/80"
                    title="Share product direct link"
                    aria-label="Share product direct link"
                  >
                    {isCopied ? (
                      <Check className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <ProductImageZoom
                src={mediaItems[activeMediaIdx]?.url || product.images[0]}
                alt={product.name}
                fabricNote={product.fabric}
                badge={product.badge}
                zoomLevel={zoomLevel}
                onZoomLevelChange={setZoomLevel}
                zoomMode={zoomMode}
                onZoomModeChange={setZoomMode}
                onOpenFullscreen={() => {
                  setModalZoomScale(2.5);
                  setModalPan({ x: 0, y: 0 });
                  setIsFullScreenZoomOpen(true);
                }}
                onShareClick={handleShareClick}
                isCopied={isCopied}
              />
            )}
          </div>

          {/* Purchase Module Right (5 columns) */}
          <div className="lg:col-span-5 flex flex-col justify-start">
            {/* Header info */}
            <div className="border-b border-[#211C1D]/10 pb-6 mb-6">
              <div className="flex items-center justify-between text-xs text-stone-500 uppercase tracking-wider mb-2">
                <span>
                  {product.category} · {product.collection}
                </span>
                <span className="font-mono text-stone-400">SKU: {activeSku}</span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#211C1D] font-medium leading-tight">
                {product.name}
              </h1>

              {/* Rating & Review summary */}
              <div className="flex items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={scrollToReviews}
                  className="flex items-center gap-2 group cursor-pointer text-left focus:outline-none"
                  title="View customer reviews & star ratings"
                >
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 transition-colors ${
                          s <= Math.round(avgProductRating)
                            ? 'text-[#C9AA72] fill-[#C9AA72]'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-xs font-bold text-stone-900 group-hover:text-[#B91C1C] transition-colors">
                    {avgProductRating.toFixed(1)}
                  </span>
                  <span className="text-xs text-stone-500 group-hover:text-[#B91C1C] underline decoration-stone-300 group-hover:decoration-[#B91C1C] underline-offset-2 font-sans transition-colors">
                    ({productReviews.length} customer review{productReviews.length === 1 ? '' : 's'})
                  </span>
                </button>
              </div>

              {/* Price block */}
              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-mono text-2xl font-semibold text-[#211C1D] tabular-nums">
                  PKR {currentPrice.toLocaleString()}
                </span>
                {hasSale && (
                  <>
                    <span className="font-mono text-sm text-stone-400 line-through tabular-nums">
                      PKR {displayPrice.toLocaleString()}
                    </span>
                    <span className="text-xs font-semibold text-[#B91C1C] uppercase tracking-wider">
                      Save {discountPercent}%
                    </span>
                  </>
                )}
              </div>
              {isHairCareProduct && packagingType && (
                <p className="mt-2 text-xs text-stone-600 font-sans">
                  Packaging: <strong className="text-[#211C1D] font-medium">{packagingType}</strong>
                </p>
              )}
            </div>

            {/* Description quote */}
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-6 font-sans">
              {product.description}
            </p>

            {/* Color Swatches & Variant Selector */}
            <div className="mb-6 pb-5 border-b border-[#211C1D]/10">
              {/* Header with Title, Active Color Label, and Variant Counter */}
              <div className="flex items-center justify-between text-xs mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[#211C1D] uppercase tracking-wider flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Color:</span>
                  </span>
                  <span className="font-serif font-bold text-[#211C1D] text-sm tracking-tight">
                    {hoveredColor || selectedColor || 'Standard'}
                  </span>
                  {hoveredColor && hoveredColor !== selectedColor && (
                    <span className="text-[10px] text-[#B91C1C] font-mono italic animate-pulse">
                      (Previewing)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono text-stone-500 uppercase tracking-wider bg-stone-100/90 px-2.5 py-0.5 rounded-2xs border border-stone-200/60">
                  <span className="font-semibold text-stone-800">{availableColors.length}</span>
                  <span>{availableColors.length === 1 ? 'Variant' : 'Variants'}</span>
                </div>
              </div>

              {/* Circular Color Swatches */}
              <div className="flex flex-wrap items-center gap-3" role="radiogroup" aria-label="Product color variants">
                {availableColors.map((color) => {
                  const isSelected = selectedColor === color.name;
                  const isLight = isLightColor(color.hex);
                  return (
                    <button
                      key={color.name}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setSelectedColor(color.name);
                        setHoveredColor(null);
                      }}
                      onMouseEnter={() => setHoveredColor(color.name)}
                      onMouseLeave={() => setHoveredColor(null)}
                      className={`relative p-0.5 rounded-full transition-all duration-200 cursor-pointer focus:outline-hidden ${
                        isSelected
                          ? 'ring-2 ring-[#B91C1C] ring-offset-2 ring-offset-[#FCFAF7] scale-105 shadow-xs'
                          : 'ring-1 ring-stone-300 hover:ring-stone-500 hover:scale-110 active:scale-95'
                      }`}
                      title={`${color.name}${isSelected ? ' (Selected)' : ''}`}
                      aria-label={`Select ${color.name} color variant`}
                    >
                      <div
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-transform ${
                          isLight
                            ? 'border border-black/15 shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]'
                            : 'shadow-[inset_0_1px_2px_rgba(255,255,255,0.15)]'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      >
                        {isSelected && (
                          <Check
                            className={`w-4 h-4 stroke-[2.5] ${
                              isLight ? 'text-[#211C1D]' : 'text-white drop-shadow-xs'
                            }`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Descriptive Variant Pills for clear reading and quick tap selection */}
              {availableColors.length > 1 && (
                <div className="flex flex-wrap items-center gap-2 mt-3 pt-2">
                  {availableColors.map((color) => {
                    const isSelected = selectedColor === color.name;
                    const isLight = isLightColor(color.hex);
                    return (
                      <button
                        key={`chip-${color.name}`}
                        type="button"
                        onClick={() => {
                          setSelectedColor(color.name);
                          setHoveredColor(null);
                        }}
                        onMouseEnter={() => setHoveredColor(color.name)}
                        onMouseLeave={() => setHoveredColor(null)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xs text-xs font-sans transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-[#211C1D] border-[#211C1D] text-white shadow-2xs font-medium'
                            : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400 hover:bg-stone-50'
                        }`}
                      >
                        <span
                          className={`w-3 h-3 rounded-full shrink-0 ${isLight ? 'border border-black/20' : ''}`}
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.name}</span>
                        {isSelected && (
                          <span className="text-[10px] text-[#C9AA72] font-mono uppercase tracking-wider ml-0.5">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Status footer for selected variant */}
              <div className="mt-3 flex items-center justify-between text-[11px] text-stone-600 font-sans">
                <span className="flex items-center gap-1.5">
                  <span className="text-stone-400">Current Selection:</span>
                  <strong className="text-stone-900 font-medium">{selectedColor || 'Standard'}</strong>
                </span>
                {product.stock <= 0 || product.availability === 'out_of_stock' ? (
                  <span className="text-red-600 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    <span>Out of Stock</span>
                  </span>
                ) : product.stock <= product.lowStockThreshold ? (
                  <span className="text-amber-700 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                    <span>Low Stock ({product.stock} left)</span>
                  </span>
                ) : (
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>In Stock</span>
                  </span>
                )}
              </div>
            </div>

            {/* Size / Pack Volume Selector */}
            {availableSizes.length > 0 && (
            <div className="mb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                <span className="font-semibold text-[#211C1D] uppercase tracking-wider">
                  {isHairCareProduct ? 'Select Size:' : 'Select Size:'}{' '}
                  <strong className={selectedSize ? 'text-[#B91C1C] font-mono' : 'text-stone-400 font-sans normal-case font-medium'}>
                    {selectedSize || (availableSizes.length > 1 ? 'Choose a size' : '')}
                  </strong>
                </span>

                {isApparelProduct && (
                <div className="flex items-center gap-3">
                  {/* AI Smart Size Recommender Trigger */}
                  <button
                    type="button"
                    onClick={() => setIsSmartRecommenderOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50/90 hover:bg-amber-100/90 border border-[#C9AA72]/60 text-xs font-semibold text-[#B91C1C] rounded-xs shadow-2xs transition-colors cursor-pointer group"
                    title="Get AI recommended size based on your height, weight & fit preference"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#C9AA72] group-hover:rotate-12 transition-transform" />
                    <span>Smart Size Recommender</span>
                    <span className="px-1 py-0.2 bg-[#B91C1C] text-white text-[9px] font-bold uppercase tracking-wider rounded-2xs">
                      AI
                    </span>
                  </button>

                  <button
                    onClick={() => openSizeGuide(product.category)}
                    className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-stone-900 font-medium cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5 text-stone-500" />
                    <span>Size Chart</span>
                  </button>
                </div>
                )}
              </div>

              {/* Active AI Recommendation Alert / Banner */}
              {aiRecommendation && (
                <div className="mb-3 p-2.5 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-xs flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C9AA72] shrink-0" />
                    <span className="text-stone-800">
                      AI Suggested: <strong className="text-[#B91C1C] font-semibold">{aiRecommendation.recommendedSize}</strong>{' '}
                      <span className="text-stone-500 font-mono">({aiRecommendation.confidence}% match)</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSmartRecommenderOpen(true)}
                    className="text-[11px] text-[#B91C1C] hover:underline font-medium cursor-pointer shrink-0"
                  >
                    Details & Recalculate
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {availableSizes.map((size) => {
                  const isSelected = selectedSize === size;
                  const isCustom = size === 'Customized';
                  const isAiRecommended = aiRecommendation?.recommendedSize?.toLowerCase() === size.toLowerCase();

                  return (
                    <button
                      key={size}
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(null);
                        setQuantity(1);
                        if (isCustom && !savedMeasurements) {
                          setCustomModalOpen(true);
                        }
                      }}
                      className={`relative px-4 py-2 text-xs border transition-colors cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? isCustom
                            ? 'bg-[#211C1D] border-[#211C1D] text-white font-semibold'
                            : 'bg-[#B91C1C] border-[#B91C1C] text-white font-semibold'
                          : isAiRecommended
                          ? 'bg-amber-50/70 border-[#C9AA72] text-[#211C1D] font-semibold ring-1 ring-[#C9AA72]/60'
                          : isCustom
                          ? 'bg-amber-50/80 border-[#C9AA72] text-[#211C1D] hover:bg-amber-100/60'
                          : 'bg-white border-stone-300 text-[#211C1D] hover:border-stone-400'
                      }`}
                    >
                      {isCustom && <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />}
                      <span className={isCustom ? 'font-serif font-medium' : 'font-mono font-medium'}>{size}</span>
                      {isAiRecommended && (
                        <span className={`text-[9px] px-1 py-0.2 rounded-2xs font-bold uppercase tracking-wider ${
                          isSelected ? 'bg-white text-[#B91C1C]' : 'bg-[#C9AA72] text-[#211C1D]'
                        }`}>
                          Best Fit
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {sizeError && (
                <p className="mt-2 text-xs text-red-700 font-medium">
                  {sizeError}
                </p>
              )}

              {/* Customized Measurement Form Status & Trigger */}
              {selectedSize === 'Customized' && (
                <div className="mt-3 p-3 bg-amber-50/90 border border-[#C9AA72]/50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#B91C1C] shrink-0" />
                    <span className="text-stone-800">
                      {savedMeasurements
                        ? `Measurements recorded for ${savedMeasurements.fullName || 'Customer'}`
                        : 'Provide your body or garment measurements for bespoke stitching.'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomModalOpen(true)}
                    className="inline-flex items-center gap-1 text-[#B91C1C] hover:text-[#7F1D1D] font-semibold underline cursor-pointer shrink-0"
                  >
                    <span>{savedMeasurements ? 'Edit Measurements' : 'Open Measurement Form'}</span>
                  </button>
                </div>
              )}
            </div>
            )}

            {/* Stock status indicator */}
            <div className="mb-6">
              {isOutOfStock ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-red-600 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    Out of Stock
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifySuccess(false);
                      setIsNotifyModalOpen(true);
                    }}
                    className="text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-semibold underline flex items-center gap-1 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Notify Me</span>
                  </button>
                </div>
              ) : activeVariantInfo.lowStock ? (
                <span className="text-xs text-amber-700 font-medium">
                  Low Stock — Only {activeStock} items remaining
                </span>
              ) : (
                <span className="text-xs text-emerald-700 font-medium flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" />
                  <span>In Stock — Dispatches within 24 hours from Lahore</span>
                </span>
              )}
            </div>

            {/* Quantity & CTAs */}
            <div className="space-y-4 mb-8">
              {/* Stepper, Subtotal, and Wishlist */}
              <div className="flex items-center gap-3">
                {/* Stepper */}
                <div className="flex items-center border border-stone-300 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3.5 py-2.5 text-sm hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    -
                  </button>
                  <span data-testid="pdp-quantity-value" className="px-4 py-2.5 font-mono text-xs font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={activeStock <= 0 || quantity >= activeStock}
                    onClick={() => setQuantity(Math.min(Math.max(1, activeStock), quantity + 1))}
                    className="px-3.5 py-2.5 text-sm hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <span className="text-xs text-stone-500 font-sans hidden sm:inline">
                  Subtotal: <strong className="font-mono text-[#211C1D] text-sm">PKR {(currentPrice * quantity).toLocaleString()}</strong>
                </span>

                {/* Actions: Share & Wishlist */}
                <div className="ml-auto flex items-center gap-2">
                  {/* Dedicated Share Button */}
                  <button
                    type="button"
                    onClick={handleShareClick}
                    className={`py-2.5 px-3.5 border transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider rounded-xs shadow-2xs ${
                      isCopied
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                        : 'border-stone-300 bg-white hover:bg-stone-50 text-stone-700 hover:text-[#B91C1C]'
                    }`}
                    title="Share direct link to this product"
                    aria-label="Share product direct link"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="text-emerald-700 font-bold">Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-[#B91C1C] shrink-0" />
                        <span>Share</span>
                      </>
                    )}
                  </button>

                  {/* Wishlist */}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    className={`p-2.5 sm:px-3 sm:py-2.5 border transition-colors cursor-pointer rounded-xs flex items-center gap-1.5 text-xs font-semibold shadow-2xs ${
                      isFavorited
                        ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                        : 'border-stone-300 bg-white text-stone-700 hover:text-[#B91C1C]'
                    }`}
                    title={isFavorited ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    aria-label="Wishlist"
                  >
                    <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
                    <span className="hidden sm:inline">{isFavorited ? 'Saved' : 'Wishlist'}</span>
                  </button>
                </div>
              </div>

              {/* MANDATORY PURCHASE BUTTONS IN ORDER: Buy Now (Primary) | Add to Cart (Secondary) */}
              {product.stock <= 0 || product.availability === 'out_of_stock' ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled
                    className="w-full py-3.5 px-6 bg-stone-200 text-stone-500 text-xs uppercase tracking-[0.16em] font-semibold text-center select-none cursor-not-allowed border border-stone-300"
                  >
                    Out of Stock — Unavailable
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifySuccess(false);
                      setIsNotifyModalOpen(true);
                    }}
                    className="w-full py-3.5 px-6 bg-[#211C1D] hover:bg-black active:scale-[0.99] text-white text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer border border-[#C9AA72]/50"
                  >
                    <Bell className="w-4 h-4 text-[#C9AA72]" />
                    <span>Notify Me When Back in Stock</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* 1. Buy Now (Primary Purchase Action) */}
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="w-full py-3.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.99] text-white text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-[#C9AA72]" />
                    <span>Buy Now</span>
                  </button>

                  {/* 2. Add to Cart (Secondary Purchase Action) */}
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="w-full py-3.5 px-6 bg-[#211C1D] hover:bg-black active:scale-[0.99] text-white text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-[#C9AA72]" />
                    <span>Add to Cart</span>
                  </button>
                </div>
              )}
            </div>

            {/* Quick Assurance Icons */}
            <div className="grid grid-cols-3 gap-3 p-4 bg-[#F5EFE6]/80 border border-[#211C1D]/10 text-center mb-8">
              <div className="flex flex-col items-center">
                <Truck className="w-4 h-4 text-[#B91C1C] mb-1" />
                <span className="text-[10px] uppercase font-semibold text-[#211C1D]">Free Delivery</span>
                <span className="text-[9px] text-stone-500">Above PKR {(storeSettings.freeShippingThreshold ?? 3000).toLocaleString()}</span>
              </div>
              <div className="flex flex-col items-center">
                <RotateCcw className="w-4 h-4 text-[#B91C1C] mb-1" />
                <span className="text-[10px] uppercase font-semibold text-[#211C1D]">Easy Exchange</span>
                <span className="text-[9px] text-stone-500">Within 7 Days</span>
              </div>
              <div className="flex flex-col items-center">
                <ShieldCheck className="w-4 h-4 text-[#B91C1C] mb-1" />
                <span className="text-[10px] uppercase font-semibold text-[#211C1D]">Cash on Delivery</span>
                <span className="text-[9px] text-stone-500">All Pakistan</span>
              </div>
            </div>

            {/* Accordions */}
            <div className="border-t border-[#211C1D]/10 divide-y divide-[#211C1D]/10 text-xs">
              {/* Product Details */}
              <div>
                <button
                  onClick={() => toggleAccordion('details')}
                  className="w-full py-3.5 flex items-center justify-between font-semibold uppercase tracking-wider text-[#211C1D]"
                >
                  <span>Product Details</span>
                  {openAccordion === 'details' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openAccordion === 'details' && (
                  <div className="pb-4 text-stone-600 space-y-2 leading-relaxed font-sans">
                    <p>• Category: {product.category === 'herbal-oil' ? 'HAIR CARE' : product.category.toUpperCase()} · {product.subcategory}</p>
                    <p>• Collection: {product.collection}</p>
                    <p>• Selected Variant: <strong className="text-stone-900">{selectedColor || 'Standard'}</strong> ({availableColors.map((c) => c.name).join(', ')})</p>
                    {product.category === 'herbal-oil' ? (
                      <>
                        <p>• 100% pure cold-pressed botanical formula prepared without harsh sulfates or parabens.</p>
                        <p>• Dermatologically tested for scalp comfort and everyday hair nourishment.</p>
                      </>
                    ) : (
                      <>
                        <p>• Pre-shrunk tailoring with double-twisted thread reinforcement.</p>
                        <p>• Clean side-seam pockets on kurtas and tunics.</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Fabric & Care / Ingredients & Usage */}
              <div>
                <button
                  onClick={() => toggleAccordion('fabric')}
                  className="w-full py-3.5 flex items-center justify-between font-semibold uppercase tracking-wider text-[#211C1D]"
                >
                  <span>{product.category === 'herbal-oil' ? 'Ingredients & Usage' : 'Fabric & Care'}</span>
                  {openAccordion === 'fabric' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openAccordion === 'fabric' && (
                  <div className="pb-4 text-stone-600 space-y-2 leading-relaxed font-sans">
                    {product.category === 'herbal-oil' ? (
                      <>
                        <p>
                          <strong>Key Botanicals:</strong>{' '}
                          {product.fabric && !/cotton|silk|lawn|linen|cambric|chiffon|velvet|wool|khaddar/i.test(product.fabric)
                            ? product.fabric
                            : '100% Pure Cold-Pressed Botanical Oils & Extracts'}
                        </p>
                        <p><strong>How to Use:</strong> {product.care || 'Apply gently to scalp or damp hair as directed.'}</p>
                      </>
                    ) : (
                      <>
                        <p><strong>Fabric Composition:</strong> {product.fabric}</p>
                        <p><strong>Care Instructions:</strong> {product.care}</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Shipping Information */}
              <div>
                <button
                  onClick={() => toggleAccordion('shipping')}
                  className="w-full py-3.5 flex items-center justify-between font-semibold uppercase tracking-wider text-[#211C1D]"
                >
                  <span>Shipping Information</span>
                  {openAccordion === 'shipping' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openAccordion === 'shipping' && (
                  <div className="pb-4 text-stone-600 space-y-2 leading-relaxed font-sans">
                    <p>• Standard courier delivery in Lahore, Karachi, and Islamabad within 2-3 working days.</p>
                    <p>• Rest of Pakistan delivered within 3-5 working days via TCS, Call Courier, and Leopards.</p>
                    <p>• Free shipping automatically applies on all orders above PKR {(storeSettings.freeShippingThreshold ?? 3000).toLocaleString()}.</p>
                  </div>
                )}
              </div>

              {/* Returns Information */}
              <div>
                <button
                  onClick={() => toggleAccordion('returns')}
                  className="w-full py-3.5 flex items-center justify-between font-semibold uppercase tracking-wider text-[#211C1D]"
                >
                  <span>Returns & Exchanges</span>
                  {openAccordion === 'returns' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openAccordion === 'returns' && (
                  <div className="pb-4 text-stone-600 space-y-2 leading-relaxed font-sans">
                    {isHairCareProduct ? (
                      <>
                        <p>• 7-day return policy for sealed, unopened bottles across Pakistan.</p>
                        <p>• Product must remain unused with original ROSHI’S packaging and safety seal intact.</p>
                        <p>• Contact our customer concierge via WhatsApp or phone for assistance.</p>
                      </>
                    ) : (
                      <>
                        <p>• 7-day hassle-free size exchange policy across Pakistan.</p>
                        <p>• Garment must be unworn, unwashed with original ROSHI’S brand tags intact.</p>
                        <p>• Contact our customer concierge via WhatsApp or phone to request an exchange slip.</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Reviews */}
              <div>
                <button
                  onClick={() => toggleAccordion('reviews')}
                  className="w-full py-3.5 flex items-center justify-between font-semibold uppercase tracking-wider text-[#211C1D]"
                >
                  <span>Reviews ({productReviews.length})</span>
                  {openAccordion === 'reviews' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openAccordion === 'reviews' && (
                  <div className="pb-4 text-stone-600 space-y-3 leading-relaxed font-sans">
                    <div className="flex items-center justify-between pb-2 border-b border-stone-200/60">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-stone-900">{avgProductRating.toFixed(1)} ★</span>
                        <span className="text-xs text-stone-500">({productReviews.length} verified review{productReviews.length === 1 ? '' : 's'})</span>
                      </div>
                      <button
                        type="button"
                        onClick={scrollToReviews}
                        className="text-xs font-bold text-[#B91C1C] hover:text-[#7F1D1D] hover:underline cursor-pointer"
                      >
                        + Write a Review
                      </button>
                    </div>
                    {productReviews.length === 0 ? (
                      <p className="text-xs text-stone-500 italic">
                        No reviews yet for this {isHairCareProduct ? 'product' : 'specific garment'}.
                      </p>
                    ) : (
                      <>
                        {productReviews.slice(0, 3).map((rev) => (
                          <div key={rev.id} className="p-3 bg-[#F5EFE6]/60 border border-stone-200 rounded-xs">
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-semibold text-[#211C1D]">{rev.firstName} {rev.lastName || ''}</span>
                              <span className="text-[10px] text-stone-400">{rev.date}</span>
                            </div>
                            <div className="flex gap-0.5 mb-1.5">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3 h-3 ${i < rev.rating ? 'text-[#C9AA72] fill-current' : 'text-stone-300'}`}
                                />
                              ))}
                            </div>
                            <p className="text-xs text-stone-700 italic">“{rev.reviewText}”</p>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={scrollToReviews}
                          className="w-full mt-3 py-2 px-3 text-center text-xs font-semibold text-[#B91C1C] bg-[#F5EFE6] hover:bg-[#EAE3D8] border border-[#C9AA72]/40 rounded-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <span>View All Customer Reviews & Detailed Rating Breakdown</span>
                          <span>↓</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* Customer Reviews & Submit Review Form Section */}
        <ProductReviewsSection product={product} />

        {/* You May Also Like - Horizontal Scroll Rail based on Category */}
        {relatedCategoryProducts.length > 0 && (
          <div className="mt-20 pt-14 border-t border-[#211C1D]/10">
            {/* Header: Title, Category Subtitle, Navigation Arrows */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-1">
                  {isHairCareProduct ? categoryDisplayName : `Complete The Look · ${categoryDisplayName}`}
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-semibold tracking-tight">
                  YOU MAY ALSO LIKE
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Curated selections from {categoryDisplayName} that complement this piece.
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {/* Explore category link */}
                <button
                  type="button"
                  onClick={() => navigate(product.category, undefined, product.category, null)}
                  className="text-xs font-semibold text-[#B91C1C] hover:text-[#7F1D1D] hover:underline transition-colors hidden md:inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Explore all {categoryDisplayName}</span>
                  <span>→</span>
                </button>

                {/* Left / Right horizontal navigation buttons */}
                <div className="flex items-center gap-1.5 bg-white border border-stone-200 p-1 rounded-full shadow-2xs">
                  <button
                    type="button"
                    onClick={handleScrollLeft}
                    disabled={!canScrollLeft}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      canScrollLeft
                        ? 'text-[#211C1D] hover:bg-[#B91C1C] hover:text-white cursor-pointer active:scale-95'
                        : 'text-stone-300 cursor-not-allowed opacity-50'
                    }`}
                    aria-label="Scroll related products left"
                    title="Previous products"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleScrollRight}
                    disabled={!canScrollRight}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      canScrollRight
                        ? 'text-[#211C1D] hover:bg-[#B91C1C] hover:text-white cursor-pointer active:scale-95'
                        : 'text-stone-300 cursor-not-allowed opacity-50'
                    }`}
                    aria-label="Scroll related products right"
                    title="More products"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Horizontal Scroll Rail */}
            <div className="relative -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
              <div
                ref={scrollContainerRef}
                onScroll={checkScroll}
                className="flex gap-4 sm:gap-6 overflow-x-auto pb-4 pt-1 scroll-smooth snap-x snap-mandatory scrollbar-thin scrollbar-thumb-stone-300 scrollbar-track-transparent"
                style={{
                  scrollbarWidth: 'thin',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                {relatedCategoryProducts.map((p) => (
                  <div
                    key={p.id}
                    className="w-[240px] sm:w-[270px] md:w-[290px] shrink-0 snap-start"
                  >
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Recently Viewed Products - Session-based Revisit Rail */}
        {recentlyViewedProducts.length > 0 && (
          <div className="mt-16 pt-12 border-t border-[#211C1D]/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-1">
                  Your Browsing History
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-semibold tracking-tight">
                  RECENTLY VIEWED
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Styles and formulations you explored during your current session.
                </p>
              </div>

              <button
                type="button"
                onClick={clearRecentlyViewed}
                className="text-xs text-stone-500 hover:text-[#B91C1C] transition-colors cursor-pointer self-start sm:self-auto"
              >
                Clear History
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {recentlyViewedProducts.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}

      </div>

      {/* Bespoke Customized Measurement Form Modal */}
      <CustomizedMeasurementModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        product={product}
        initialMeasurements={savedMeasurements}
        onSave={(measurements) => {
          setSavedMeasurements(measurements);
          setSelectedSize('Customized');
        }}
      />

      {/* AI-Powered Smart Size Recommender Modal */}
      <SmartSizeRecommenderModal
        isOpen={isSmartRecommenderOpen}
        onClose={() => setIsSmartRecommenderOpen(false)}
        product={product}
        currentSelectedSize={selectedSize}
        onApplySize={(size) => {
          setSelectedSize(size);
          showToast(`Applied AI Recommended Size: ${size}`, 'success');
        }}
      />

      {/* Product Share Direct Link & Social Channels Modal */}
      {isShareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={() => setIsShareModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-dialog-title"
        >
          <div
            className="bg-[#FCFAF7] border border-[#C9AA72]/60 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-stone-200">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#B91C1C] block mb-1">
                  ROSHI’S Direct Share
                </span>
                <h3 id="share-dialog-title" className="font-serif text-xl sm:text-2xl font-semibold text-[#211C1D]">
                  Share This {isHairCareProduct ? 'Product' : 'Garment'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(false)}
                className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 rounded-lg transition-colors cursor-pointer"
                aria-label="Close share dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Snapshot Card */}
            <div className="flex items-center gap-3.5 p-3 bg-white rounded-xl border border-stone-200">
              <div className="w-16 h-20 rounded-lg bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                <img
                  src={mediaItems[0]?.url || product.images?.[0] || ''}
                  alt={product.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase font-semibold text-stone-500 tracking-wider truncate">
                  {product.category} · {product.collection || 'Ready to Wear'}
                </p>
                <h4 className="font-serif font-bold text-sm text-[#211C1D] truncate mt-0.5">
                  {product.name}
                </h4>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-mono text-sm font-bold text-[#B91C1C]">
                    PKR {currentPrice.toLocaleString()}
                  </span>
                  {hasSale && (
                    <span className="font-mono text-xs text-stone-400 line-through">
                      PKR {displayPrice.toLocaleString()}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-stone-400 font-mono block mt-0.5">
                  SKU: {activeSku}
                </span>
              </div>
            </div>

            {/* Direct Link Field with 1-Click Copy */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-stone-800">
                Direct Product Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={directProductUrl}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="flex-1 px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-mono text-stone-700 select-all outline-hidden focus:border-[#C9AA72]"
                />
                <button
                  type="button"
                  onClick={copyDirectLink}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    isCopied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#B91C1C] hover:bg-[#7F1D1D] text-white'
                  }`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-stone-500">
                Opening this link takes shoppers directly to this {isHairCareProduct ? 'product' : 'garment'}.
              </p>
            </div>

            {/* Quick Share Channels */}
            <div className="space-y-2 pt-2 border-t border-stone-200">
              <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider block">
                Quick Share via Apps:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* WhatsApp */}
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `Check out ${product.name} (PKR ${currentPrice.toLocaleString()}) on ROSHI’S:\n${directProductUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>

                {/* Facebook */}
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(directProductUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-blue-600" />
                  <span>Facebook</span>
                </a>

                {/* X / Twitter */}
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                    `Discover ${product.name} at ROSHI’S Ready To Wear`
                  )}&url=${encodeURIComponent(directProductUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-stone-700" />
                  <span>X (Twitter)</span>
                </a>

                {/* Email */}
                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    `ROSHI’S: ${product.name}`
                  )}&body=${encodeURIComponent(
                    `Hi,\n\nI thought you might love this from ROSHI’S:\n\n${product.name}\nPrice: PKR ${currentPrice.toLocaleString()}\n\nView product here:\n${directProductUrl}\n`
                  )}`}
                  className="p-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Mail className="w-4 h-4 text-rose-600" />
                  <span>Email</span>
                </a>
              </div>

              {/* Native Device Share Sheet (if supported) */}
              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.share({
                        title: product.name,
                        text: `Check out ${product.name} at ROSHI’S`,
                        url: directProductUrl,
                      });
                    } catch (e: any) {
                      if (e?.name !== 'AbortError') {
                        copyDirectLink();
                      }
                    }
                  }}
                  className="w-full mt-2 py-2.5 px-4 bg-white hover:bg-stone-100 border border-stone-300 text-stone-800 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#B91C1C]" />
                  <span>More sharing options (Device Share Sheet)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen High-Resolution Fabric Inspection Lightbox Modal (Apparel only) */}
      {!isHairCareProduct && isFullScreenZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#141112]/95 backdrop-blur-md flex flex-col animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-label="High Resolution Fabric Inspection"
        >
          {/* Top Bar: Title, Zoom Controls, Close */}
          <div className="flex items-center justify-between gap-4 px-4 sm:px-8 py-3.5 border-b border-white/10 bg-black/50 select-none">
            <div className="min-w-0">
              <h3 className="text-white font-serif text-sm sm:text-base font-semibold truncate max-w-xs sm:max-w-md">
                {product.name}
              </h3>
              <p className="text-xs text-stone-400 font-sans flex items-center gap-2 truncate">
                <span>Fabric &amp; Design Inspection</span>
                {product.fabric && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#C9AA72] truncate">{product.fabric}</span>
                  </>
                )}
                {selectedColor && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-stone-300 whitespace-nowrap">{selectedColor}</span>
                  </>
                )}
              </p>
            </div>

            {/* Zoom Controls & Close */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1 border border-white/15">
                <button
                  type="button"
                  onClick={() => setModalZoomScale((prev) => Math.max(1, +(prev - 0.5).toFixed(1)))}
                  disabled={modalZoomScale <= 1}
                  className="p-1.5 rounded text-white hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                  title="Zoom Out (-)"
                  aria-label="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>

                <span className="px-2 font-mono tabular-nums text-xs text-amber-200 min-w-14 text-center font-bold">
                  {Math.round(modalZoomScale * 100)}%
                </span>

                <button
                  type="button"
                  onClick={() => setModalZoomScale((prev) => Math.min(4, +(prev + 0.5).toFixed(1)))}
                  disabled={modalZoomScale >= 4}
                  className="p-1.5 rounded text-white hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer transition-colors"
                  title="Zoom In (+)"
                  aria-label="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setModalZoomScale(1);
                    setModalPan({ x: 0, y: 0 });
                  }}
                  className="px-2 py-1 rounded text-stone-300 hover:text-white hover:bg-white/20 cursor-pointer ml-0.5 text-xs font-sans font-medium transition-colors whitespace-nowrap"
                  title="Reset Zoom (0)"
                >
                  Reset
                </button>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setIsFullScreenZoomOpen(false)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-white/15"
                title="Close Inspector (Esc)"
                aria-label="Close Inspector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Interactive Inspection Canvas */}
          <div
            className={`flex-1 overflow-hidden relative flex items-center justify-center select-none touch-none ${
              modalZoomScale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
            }`}
            onMouseDown={handleModalMouseDown}
            onMouseMove={handleModalMouseMove}
            onMouseUp={handleModalMouseUp}
            onMouseLeave={handleModalMouseUp}
            onTouchStart={handleModalTouchStart}
            onTouchMove={handleModalTouchMove}
            onTouchEnd={handleModalTouchEnd}
            onWheel={handleModalWheel}
            onClick={() => {
              if (modalZoomScale === 1) {
                setModalZoomScale(2.5);
              }
            }}
          >
            {/* Prev / Next Image Controls */}
            {imageMediaIndices.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const pos = imageMediaIndices.indexOf(activeMediaIdx);
                    const prevIdx =
                      imageMediaIndices[(pos - 1 + imageMediaIndices.length) % imageMediaIndices.length];
                    setActiveMediaIdx(prevIdx);
                    setModalPan({ x: 0, y: 0 });
                  }}
                  className="absolute left-4 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Previous product image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const pos = imageMediaIndices.indexOf(activeMediaIdx);
                    const nextIdx = imageMediaIndices[(pos + 1) % imageMediaIndices.length];
                    setActiveMediaIdx(nextIdx);
                    setModalPan({ x: 0, y: 0 });
                  }}
                  className="absolute right-4 z-20 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Next product image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div
              style={{
                transform: `translate3d(${modalPan.x}px, ${modalPan.y}px, 0) scale(${modalZoomScale})`,
                transition: isDraggingModal ? 'none' : 'transform 0.15s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="relative max-w-full max-h-full flex items-center justify-center will-change-transform"
            >
              <img
                src={getHighResImageUrl(mediaItems[activeMediaIdx]?.url || product.images[0])}
                alt={product.name}
                referrerPolicy="no-referrer"
                draggable={false}
                className="max-h-[72vh] w-auto object-contain rounded-xs shadow-2xl pointer-events-none"
              />
            </div>

            {/* Drag & Pan Helper Hint */}
            <div className="absolute top-4 inset-x-0 flex justify-center pointer-events-none px-4">
              <span className="px-3.5 py-1.5 bg-black/65 backdrop-blur-xs text-stone-200 text-xs font-sans border border-white/10 flex items-center gap-2">
                <Move className="w-3.5 h-3.5 text-[#C9AA72] shrink-0" />
                <span>
                  {modalZoomScale > 1
                    ? 'Drag to pan fabric weave · Scroll or use +/− to zoom'
                    : 'Click image or press + to inspect fine details'}
                </span>
              </span>
            </div>
          </div>

          {/* Bottom Filmstrip Thumbnails & Shortcuts */}
          <div className="border-t border-white/10 bg-black/60 px-4 sm:px-8 py-3 select-none flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 overflow-x-auto max-w-full py-1">
              {imageMediaIndices.map((idx) => {
                const item = mediaItems[idx];
                return (
                  <button
                    key={`modal-${item.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveMediaIdx(idx);
                      setModalPan({ x: 0, y: 0 });
                    }}
                    className={`relative aspect-[3/4] w-12 sm:w-14 rounded-xs overflow-hidden border-2 transition-all cursor-pointer ${
                      activeMediaIdx === idx
                        ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/40'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                    title={item.label}
                  >
                    <img
                      src={item.url}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-2 font-mono text-xs text-stone-400">
              <span>[+/-] Zoom</span>
              <span aria-hidden="true">·</span>
              <span>[←/→] Images</span>
              <span aria-hidden="true">·</span>
              <span>[0] Reset</span>
              <span aria-hidden="true">·</span>
              <span>[ESC] Close</span>
            </div>
          </div>
        </div>
      )}

      {/* Out-of-Stock 'Notify Me' Modal */}
      {isNotifyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notify-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            className="bg-white max-w-md w-full border border-stone-200 shadow-2xl rounded-xs p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 text-left"
          >
            <div className="flex items-start justify-between pb-4 border-b border-stone-100 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-stone-900 text-[#C9AA72] flex items-center justify-center shrink-0 border border-[#C9AA72]/30">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold block">
                    Restock Alert
                  </span>
                  <h3 id="notify-modal-title" className="font-serif text-lg font-semibold text-[#211C1D]">
                    Notify Me When Available
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNotifyModalOpen(false);
                  setNotifySuccess(false);
                }}
                className="text-stone-400 hover:text-stone-700 p-1 cursor-pointer transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Product summary pill */}
            <div className="flex items-center gap-3 p-3 bg-stone-50 border border-stone-200 rounded-xs mb-5">
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-12 h-16 object-cover rounded-xs border border-stone-200 shrink-0"
              />
              <div className="min-w-0">
                <h4 className="font-serif text-xs font-semibold text-[#211C1D] truncate">
                  {product.name}
                </h4>
                <p className="text-[11px] text-stone-500 font-sans mt-0.5">
                  Color: <strong className="text-stone-700">{selectedColor || product.colors?.[0]?.name || 'Standard'}</strong>
                </p>
                <p className="font-mono text-xs font-semibold text-[#B91C1C] mt-1">
                  PKR {currentPrice.toLocaleString()}
                </p>
              </div>
            </div>

            {notifySuccess ? (
              <div className="text-center py-4 space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h4 className="font-serif text-base font-semibold text-stone-900">
                  You’re On the Priority List!
                </h4>
                <p className="text-xs text-stone-600 font-sans leading-relaxed">
                  We have registered your restock alert for <strong className="text-stone-900">{notifyEmail}</strong>. As soon as the <strong className="text-stone-900">{notifySize || 'item'}</strong> is restocked at our Lahore atelier, an automated notification will be sent directly to your inbox.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsNotifyModalOpen(false);
                    setNotifySuccess(false);
                  }}
                  className="mt-2 px-6 py-2.5 bg-[#211C1D] text-white text-xs font-semibold uppercase tracking-wider rounded-xs hover:bg-black transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="space-y-4">
                <p className="text-xs text-stone-600 font-sans leading-relaxed">
                  Enter your email address below to receive an automated notification as soon as fresh pieces are restocked.
                </p>

                <div>
                  <label htmlFor="notify-email" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                    Your Email Address *
                  </label>
                  <div className="relative">
                    <input
                      id="notify-email"
                      type="email"
                      required
                      value={notifyEmail}
                      onChange={(e) => setNotifyEmail(e.target.value)}
                      placeholder="e.g. customer@example.com"
                      className="w-full text-xs p-2.5 pl-8 bg-stone-50 border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C]"
                    />
                    <Mail className="w-4 h-4 text-stone-400 absolute left-2.5 top-3" />
                  </div>
                </div>

                <div>
                  <label htmlFor="notify-size" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                    Select Preferred Size:
                  </label>
                  <select
                    id="notify-size"
                    value={notifySize || selectedSize}
                    onChange={(e) => setNotifySize(e.target.value)}
                    className="w-full text-xs p-2.5 bg-stone-50 border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] cursor-pointer"
                  >
                    <option value="Any Size">Any Available Size</option>
                    {product.sizes?.map((sz) => (
                      <option key={sz} value={sz}>
                        Size: {sz}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => setIsNotifyModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:bg-stone-100 border border-stone-300 rounded-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingNotify}
                    className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {isSubmittingNotify ? (
                      <span>Saving...</span>
                    ) : (
                      <>
                        <Bell className="w-3.5 h-3.5" />
                        <span>Send Restock Alert</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
