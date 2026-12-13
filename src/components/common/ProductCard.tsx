import React, { useState } from 'react';
import { Product } from '../../types';
import { useStore } from '../../context/StoreContext';
import { Heart, Eye, Film, ArrowLeftRight } from 'lucide-react';
import { ProductPurchaseActions } from './ProductPurchaseActions';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    navigate,
    toggleWishlist,
    isInWishlist,
    setQuickViewProduct,
    toggleCompareProduct,
    isInCompare,
  } = useStore();
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isFavorited = isInWishlist(product.id);
  const isCompared = isInCompare(product.id);
  const hasSale = product.salePrice && product.salePrice < product.price;
  const currentPrice = hasSale ? product.salePrice! : product.price;

  // Primary image and optional secondary hover image
  const primaryImg = product.images[0];
  const secondaryImg = product.images[1] || primaryImg;

  const handleQuickView = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const handleCardClick = () => {
    navigate('product-detail', product.id);
  };

  return (
    <div
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group cursor-pointer flex flex-col h-full bg-transparent transition-transform duration-300 ease-out"
    >
      {/* Image Container with 4:3 or 3:4 aspect ratio */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5EFE6] border border-[#211C1D]/5">
        {!imageError && primaryImg ? (
          <img
            {...getResponsiveImageProps(
              isHovered && secondaryImg ? secondaryImg : primaryImg,
              '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
            )}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImageError(true)}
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
              {product.fabric.split(' ')[0]} Pret
            </span>
          </div>
        )}

        {/* Subtle Badge & Video Indicator */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 items-start">
          {product.badge && (
            <span className="text-[10px] tracking-widest uppercase font-semibold px-2 py-1 bg-[#211C1D] text-white">
              {product.badge}
            </span>
          )}
          {product.videos && product.videos.length > 0 && (
            <span className="text-[9px] tracking-wider uppercase font-semibold px-1.5 py-0.5 bg-black/80 text-white backdrop-blur-xs flex items-center gap-1 border border-white/10 shadow-xs">
              <Film className="w-2.5 h-2.5 text-[#C9AA72]" />
              <span>{product.videos.length} {product.videos.length === 1 ? 'Video' : 'Videos'}</span>
            </span>
          )}
        </div>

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
          <ArrowLeftRight className={`w-3.5 h-3.5 stroke-[2] ${isCompared ? 'text-white' : 'text-stone-700'}`} />
        </button>

        {/* Quick Actions Overlay (Quick View & Compare) */}
        <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={handleQuickView}
            className="flex-1 py-2 px-2 bg-white/95 hover:bg-white text-[#211C1D] text-[10px] sm:text-[11px] uppercase tracking-wider font-medium flex items-center justify-center gap-1.5 shadow-md transition-colors"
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
            className={`py-2 px-2.5 text-[10px] sm:text-[11px] uppercase tracking-wider font-medium flex items-center justify-center gap-1 shadow-md transition-colors ${
              isCompared
                ? 'bg-[#211C1D] text-white hover:bg-[#B91C1C]'
                : 'bg-white/95 hover:bg-white text-[#211C1D]'
            }`}
            title={isCompared ? 'Remove from comparison' : 'Add to Compare (up to 3 items)'}
          >
            <ArrowLeftRight className={`w-3 h-3 ${isCompared ? 'text-white' : 'text-[#C9AA72]'}`} />
            <span>{isCompared ? 'Comparing' : 'Compare'}</span>
          </button>
        </div>
      </div>

      {/* Product Information */}
      <div className="pt-3 pb-1 flex flex-col flex-1">
        {/* Zero-Pill Clean Metadata with dot separator */}
        <div className="flex items-center justify-between gap-1.5 text-[11px] text-stone-500 uppercase tracking-wider mb-1">
          <div className="flex items-center gap-1.5">
            <span>{product.category}</span>
            <span aria-hidden="true">·</span>
            <span>{product.subcategory}</span>
          </div>
          {isCompared && (
            <span className="text-[9px] font-mono text-[#B91C1C] font-bold bg-[#B91C1C]/10 px-1.5 py-0.2 rounded-2xs">
              COMPARING
            </span>
          )}
        </div>

        {/* Product Title */}
        <h3 className="text-sm sm:text-[15px] font-medium text-[#211C1D] line-clamp-1 group-hover:text-[#B91C1C] transition-colors">
          {product.name}
        </h3>

        {/* Pricing & Stock Status */}
        <div className="mt-1 flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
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
            <span className="text-[10px] text-amber-700 uppercase tracking-wider font-medium">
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
