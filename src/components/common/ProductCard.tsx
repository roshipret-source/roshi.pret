import React, { useMemo, useState } from 'react';
import { Product } from '../../types';
import { useStore } from '../../context/StoreContext';
import {
  Heart,
  Eye,
  Film,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Image as ImageIcon,
} from 'lucide-react';
import { ProductPurchaseActions } from './ProductPurchaseActions';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

interface ProductCardProps {
  product: Product;
  displayMode?: 'compact' | 'subcategory';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  displayMode = 'compact',
}) => {
  const {
    navigate,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
    toggleCompareProduct,
    isInCompare,
  } = useStore();

  const [imageError, setImageError] = useState(false);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [isHovered, setIsHovered] = useState(false);
  const [activeMedia, setActiveMedia] = useState<{
    type: 'image' | 'video';
    index: number;
  }>({ type: 'image', index: 0 });

  const isSubcategoryMode = displayMode === 'subcategory';
  const isFavorited = isInWishlist(product.id);
  const isCompared = isInCompare(product.id);
  const hasSale = product.salePrice && product.salePrice < product.price;
  const currentPrice = hasSale ? product.salePrice! : product.price;

  const uniqueImages = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const img of product.images || []) {
      const clean = typeof img === 'string' ? img.trim() : '';
      if (clean && !seen.has(clean) && !brokenUrls[clean]) {
        seen.add(clean);
        list.push(clean);
      }
    }
    return list;
  }, [product.images, brokenUrls]);

  const markUrlBroken = (url?: string) => {
    const clean = (url || '').trim();
    if (!clean) {
      setImageError(true);
      return;
    }
    setBrokenUrls((prev) => (prev[clean] ? prev : { ...prev, [clean]: true }));
  };

  const uniqueVideos = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const vid of product.videos || []) {
      const clean = typeof vid === 'string' ? vid.trim() : '';
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        list.push(clean);
      }
    }
    return list;
  }, [product.videos]);

  const primaryImg = uniqueImages[0];
  const secondaryImg = uniqueImages[1] || primaryImg;
  const activeImgIndex =
    activeMedia.type === 'image' && activeMedia.index < uniqueImages.length
      ? activeMedia.index
      : 0;
  const displayedImg = isSubcategoryMode
    ? uniqueImages[activeImgIndex] || primaryImg
    : isHovered && secondaryImg
    ? secondaryImg
    : primaryImg;

  const showingVideoInline =
    isSubcategoryMode &&
    activeMedia.type === 'video' &&
    Boolean(uniqueVideos[activeMedia.index]);

  const descriptionText = (product.shortDescription || product.description || '').trim();

  const handleQuickView = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const handleCardClick = () => {
    navigate('product-detail', product.id);
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (uniqueImages.length <= 1) return;
    setImageError(false);
    setActiveMedia({
      type: 'image',
      index: (activeImgIndex - 1 + uniqueImages.length) % uniqueImages.length,
    });
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (uniqueImages.length <= 1) return;
    setImageError(false);
    setActiveMedia({
      type: 'image',
      index: (activeImgIndex + 1) % uniqueImages.length,
    });
  };

  return (
    <div
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group cursor-pointer flex flex-col h-full bg-transparent transition-transform duration-300 ease-out"
    >
      {/* Image / Inline Video Stage */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5EFE6] border border-[#211C1D]/5">
        {showingVideoInline ? (
          <div
            className="w-full h-full bg-black relative flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              key={uniqueVideos[activeMedia.index]}
              src={uniqueVideos[activeMedia.index]}
              controls
              playsInline
              preload="metadata"
              className="w-full h-full object-contain bg-black"
            />
            {uniqueImages.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setImageError(false);
                  setActiveMedia({ type: 'image', index: 0 });
                }}
                className="absolute top-3 left-3 z-20 px-2 py-1 bg-black/80 hover:bg-[#B91C1C] text-white text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1 border border-white/15 cursor-pointer transition-colors"
              >
                <ImageIcon className="w-3 h-3 text-[#C9AA72]" />
                <span>Photo</span>
              </button>
            )}
          </div>
        ) : !imageError && displayedImg ? (
          <img
            {...getResponsiveImageProps(
              displayedImg,
              '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
            )}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => {
              markUrlBroken(displayedImg);
            }}
            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          /* Graceful editorial styled fallback container */
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#F5EFE6] to-[#EAE3D8]">
            <div className="w-12 h-12 rounded-full border border-[#C9AA72] flex items-center justify-center mb-3">
              <span className="font-serif text-lg text-[#B91C1C] font-bold">R</span>
            </div>
            <span className="font-serif text-sm text-[#211C1D] uppercase tracking-widest font-medium">
              {product.name}
            </span>
            <span className="text-[11px] text-stone-500 mt-1 uppercase tracking-wider">
              {(product.fabric || 'ROSHI').split(' ')[0]} Pret
            </span>
          </div>
        )}

        {/* Inline Prev / Next Arrows on Subcategory Cards with multiple photos */}
        {isSubcategoryMode && !showingVideoInline && uniqueImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label={`Previous photo of ${product.name}`}
              className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-[#211C1D] shadow-sm flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label={`Next photo of ${product.name}`}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-[#211C1D] shadow-sm flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Subtle Badge & Video Indicator */}
        {!showingVideoInline && (
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 items-start">
            {product.badge && (
              <span className="text-[10px] tracking-widest uppercase font-semibold px-2 py-1 bg-[#211C1D] text-white">
                {product.badge}
              </span>
            )}
            {uniqueVideos.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  if (!isSubcategoryMode) return;
                  e.stopPropagation();
                  setActiveMedia({ type: 'video', index: 0 });
                }}
                className="text-[9px] tracking-wider uppercase font-semibold px-1.5 py-0.5 bg-black/80 text-white backdrop-blur-xs flex items-center gap-1 border border-white/10 shadow-xs cursor-pointer"
              >
                <Film className="w-2.5 h-2.5 text-[#C9AA72]" />
                <span>
                  {uniqueVideos.length} {uniqueVideos.length === 1 ? 'Video' : 'Videos'}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          className={`group/heart absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 hover:scale-110 cursor-pointer ${
            isFavorited
              ? 'bg-[#B91C1C] text-white shadow-md ring-2 ring-white/70'
              : 'bg-white/90 text-stone-700 hover:text-[#B91C1C] hover:bg-white shadow-xs backdrop-blur-xs border border-stone-200/60'
          }`}
          title={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-label={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart
            className={`w-4 h-4 transition-transform duration-200 ${
              isFavorited
                ? 'fill-current stroke-current scale-105'
                : 'stroke-[1.8] group-hover/heart:scale-110'
            }`}
          />
        </button>

        {/* Compare Toggle Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleCompareProduct(product.id);
          }}
          className={`group/compare absolute top-12 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 hover:scale-110 cursor-pointer ${
            isCompared
              ? 'bg-[#211C1D] text-white shadow-md ring-2 ring-white/70'
              : 'bg-white/90 text-stone-700 hover:text-[#211C1D] hover:bg-white shadow-xs backdrop-blur-xs border border-stone-200/60'
          }`}
          title={isCompared ? 'Remove from comparison' : 'Compare product (select up to 3)'}
          aria-label={isCompared ? 'Remove from comparison' : 'Compare product'}
        >
          <ArrowLeftRight
            className={`w-3.5 h-3.5 stroke-[2] ${
              isCompared ? 'text-white' : 'text-stone-700'
            }`}
          />
        </button>

        {/* Quick Actions Overlay (Quick View & Compare) */}
        {!showingVideoInline && (
          <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            <button
              type="button"
              onClick={handleQuickView}
              className="flex-1 py-2 px-2 bg-white/95 hover:bg-white text-[#211C1D] text-[10px] sm:text-[11px] uppercase tracking-wider font-medium flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#B91C1C]" />
              <span>Quick View</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleCompareProduct(product.id);
              }}
              className={`py-2 px-2.5 text-[10px] sm:text-[11px] uppercase tracking-wider font-medium flex items-center justify-center gap-1 shadow-md transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-[#211C1D] text-white hover:bg-[#B91C1C]'
                  : 'bg-white/95 hover:bg-white text-[#211C1D]'
              }`}
              title={isCompared ? 'Remove from comparison' : 'Add to Compare (up to 3 items)'}
            >
              <ArrowLeftRight
                className={`w-3 h-3 ${isCompared ? 'text-white' : 'text-[#C9AA72]'}`}
              />
              <span>{isCompared ? 'Comparing' : 'Compare'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Inline Multi-Image & Video Strip (Subcategory Mode Only: All Product Photos Directly Visible!) */}
      {isSubcategoryMode && (uniqueImages.length > 1 || uniqueVideos.length > 0) && (
        <div
          className="flex items-center gap-1.5 pt-2 overflow-x-auto scrollbar-none"
          onClick={(e) => e.stopPropagation()}
        >
          {uniqueImages.map((imgUrl, idx) => {
            const isSelected = activeMedia.type === 'image' && activeImgIndex === idx;
            return (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setImageError(false);
                  setActiveMedia({ type: 'image', index: idx });
                }}
                aria-label={`View image ${idx + 1} of ${product.name}`}
                className={`relative w-10 h-12 sm:w-11 sm:h-13 shrink-0 overflow-hidden border transition-all cursor-pointer bg-[#F5EFE6] ${
                  isSelected
                    ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]'
                    : 'border-stone-200 opacity-80 hover:opacity-100 hover:border-[#211C1D]'
                }`}
              >
                <img
                  src={imgUrl}
                  alt={`${product.name} view ${idx + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => markUrlBroken(imgUrl)}
                  className="w-full h-full object-cover object-top"
                />
              </button>
            );
          })}
          {uniqueVideos.map((vidUrl, vIdx) => {
            const isSelected = activeMedia.type === 'video' && activeMedia.index === vIdx;
            return (
              <button
                key={`${vidUrl}-${vIdx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMedia({ type: 'video', index: vIdx });
                }}
                aria-label={`Play video ${vIdx + 1} for ${product.name}`}
                title={`Play Video ${vIdx + 1}`}
                className={`relative w-10 h-12 sm:w-11 sm:h-13 shrink-0 overflow-hidden border transition-all cursor-pointer bg-[#171213] flex flex-col items-center justify-center ${
                  isSelected
                    ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]'
                    : 'border-stone-700 opacity-90 hover:opacity-100 hover:border-[#C9AA72]'
                }`}
              >
                <Play className="w-3.5 h-3.5 text-[#C9AA72] fill-[#C9AA72]" />
                <span className="text-[8px] font-mono text-white mt-0.5 uppercase tracking-tighter">
                  VID {vIdx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Product Information */}
      <div className="pt-3 pb-1 flex flex-col flex-1">
        {/* Zero-Pill Clean Metadata with dot separator */}
        <div className="flex items-center justify-between gap-1.5 text-[11px] text-stone-500 uppercase tracking-wider mb-1">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.subcategory}</span>
          </div>
          {isCompared && (
            <span className="text-[9px] font-mono text-[#B91C1C] font-bold bg-[#B91C1C]/10 px-1.5 py-0.2 rounded-2xs shrink-0">
              COMPARING
            </span>
          )}
        </div>

        {/* Product Title */}
        <h3 className="text-sm sm:text-[15px] font-medium text-[#211C1D] line-clamp-1 group-hover:text-[#B91C1C] transition-colors">
          {product.name}
        </h3>

        {/* Product Description (Subcategory Mode Only when available) */}
        {isSubcategoryMode && descriptionText && (
          <p className="text-xs text-stone-600 line-clamp-2 mt-1 leading-relaxed font-sans">
            {descriptionText}
          </p>
        )}

        {/* Pricing & Stock Status */}
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-sm sm:text-[15px] font-semibold text-[#211C1D] tabular-nums">
              PKR {currentPrice.toLocaleString()}
            </span>
            {hasSale && (
              <span className="font-mono text-xs text-stone-400 line-through tabular-nums">
                PKR {product.price.toLocaleString()}
              </span>
            )}
          </div>

          {product.availability === 'low_stock' && (
            <span className="text-[10px] text-amber-700 uppercase tracking-wider font-medium shrink-0">
              Only {product.stock} Left
            </span>
          )}
        </div>

        {/* GLOBAL REUSABLE PURCHASE ACTIONS: AUTOMATICALLY APPLIES TO EVERY PRODUCT IN EVERY CATEGORY */}
        <ProductPurchaseActions product={product} layout="card" />
      </div>
    </div>
  );
};
