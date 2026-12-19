import React, { useMemo, useState } from 'react';
import { ChevronDown, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../../types';
import { useStore, FilterState } from '../../context/StoreContext';
import { ProductPurchaseActions } from '../common/ProductPurchaseActions';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

interface HairCareDirectMediaGalleryProps {
  subcategoryName: string;
  photos: string[];
  videos: string[];
  products: Product[];
  sortBy?: FilterState['sortBy'];
  onSortChange?: (sortBy: FilterState['sortBy']) => void;
  sortAriaLabel?: string;
  gridTestId?: string;
  directCardAction?: boolean;
}

interface DirectGridCardItem {
  key: string;
  type: 'image' | 'video';
  url: string;
  product: Product;
  isPrimaryForProduct: boolean;
}

export const HairCareDirectMediaGallery: React.FC<HairCareDirectMediaGalleryProps> = ({
  subcategoryName,
  photos,
  videos,
  products,
  sortBy = 'featured',
  onSortChange,
  sortAriaLabel,
  gridTestId = 'haircare-direct-product-grid',
  directCardAction = true,
}) => {
  const { navigate, toggleWishlist, isInWishlist } = useStore();
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  const markUrlBroken = (url: string) => {
    const clean = (url || '').trim();
    if (!clean) return;
    setBrokenUrls((prev) => (prev[clean] ? prev : { ...prev, [clean]: true }));
  };

  // Build one unified responsive product grid showing every Hair Care product and its
  // uploaded images & videos directly as buyable product cards (zero galleries/sliders).
  const gridItems = useMemo<DirectGridCardItem[]>(() => {
    if (!products || products.length === 0) return [];

    const seenMediaUrls = new Set<string>();
    const items: DirectGridCardItem[] = [];

    for (const product of products) {
      const validImages = (product.images || [])
        .map((u) => (typeof u === 'string' ? u.trim() : ''))
        .filter((u) => u && !brokenUrls[u]);

      const validVideos = (product.videos || [])
        .map((u) => (typeof u === 'string' ? u.trim() : ''))
        .filter((u) => u && !brokenUrls[u]);

      let placedPrimary = false;

      for (const imgUrl of validImages) {
        if (seenMediaUrls.has(imgUrl)) continue;
        seenMediaUrls.add(imgUrl);
        items.push({
          key: `${product.id}-img-${imgUrl}`,
          type: 'image',
          url: imgUrl,
          product,
          isPrimaryForProduct: !placedPrimary,
        });
        placedPrimary = true;
      }

      for (const vidUrl of validVideos) {
        if (seenMediaUrls.has(vidUrl)) continue;
        seenMediaUrls.add(vidUrl);
        items.push({
          key: `${product.id}-vid-${vidUrl}`,
          type: 'video',
          url: vidUrl,
          product,
          isPrimaryForProduct: !placedPrimary,
        });
        placedPrimary = true;
      }

      // If all media URLs for this product were missing/broken, keep its product card visible
      if (!placedPrimary) {
        items.push({
          key: `${product.id}-fallback`,
          type: 'image',
          url: '',
          product,
          isPrimaryForProduct: true,
        });
      }
    }

    // Include any additional admin-uploaded photos/videos directly inside the same product grid
    // attributed to the first product in this subcategory (only when at least 1 product exists).
    const leadProduct = products[0];
    for (const rawPhoto of photos || []) {
      const clean = typeof rawPhoto === 'string' ? rawPhoto.trim() : '';
      if (!clean || seenMediaUrls.has(clean) || brokenUrls[clean]) continue;
      seenMediaUrls.add(clean);
      items.push({
        key: `${leadProduct.id}-subimg-${clean}`,
        type: 'image',
        url: clean,
        product: leadProduct,
        isPrimaryForProduct: false,
      });
    }

    for (const rawVideo of videos || []) {
      const clean = typeof rawVideo === 'string' ? rawVideo.trim() : '';
      if (!clean || seenMediaUrls.has(clean) || brokenUrls[clean]) continue;
      seenMediaUrls.add(clean);
      items.push({
        key: `${leadProduct.id}-subvid-${clean}`,
        type: 'video',
        url: clean,
        product: leadProduct,
        isPrimaryForProduct: false,
      });
    }

    return items;
  }, [products, photos, videos, brokenUrls]);

  const handleOpenProduct = (item: DirectGridCardItem) => {
    try {
      if (item.url) {
        sessionStorage.setItem('roshis_pdp_focus_media_url', item.url);
      } else {
        sessionStorage.removeItem('roshis_pdp_focus_media_url');
      }
    } catch {
      // Ignore storage errors
    }
    navigate('product-detail', item.product.id);
  };

  if (products.length === 0) {
    return (
      <div className="p-8 sm:p-10 bg-[#F5EFE6]/50 border border-[#C9AA72]/30 text-center">
        <p className="font-serif text-lg sm:text-xl text-[#211C1D] font-medium mb-1">
          No {subcategoryName} Products Added Yet
        </p>
        <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
          Products added to {subcategoryName} in the Admin Panel will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar: Product Count & Sort Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#211C1D]/10">
        <div className="flex items-center gap-2 text-xs text-stone-600 font-sans">
          <ShoppingBag className="w-3.5 h-3.5 text-[#B91C1C]" />
          <span>
            Showing <strong className="text-[#211C1D]">{products.length}</strong>{' '}
            {products.length === 1 ? 'product' : 'products'} in{' '}
            <strong className="text-[#B91C1C]">{subcategoryName}</strong>
          </span>
        </div>

        {onSortChange && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500 font-sans hidden sm:inline">Sort by:</span>
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as FilterState['sortBy'])}
                aria-label={sortAriaLabel || `Sort ${subcategoryName} products`}
                className="py-1.5 pl-3 pr-8 bg-white border border-[#211C1D]/20 text-xs font-medium text-[#211C1D] focus:outline-none focus:border-[#B91C1C] appearance-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="newest">New Arrivals</option>
                <option value="bestseller">Customer Favorites</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}
      </div>

      {/* Unified Direct Product Grid: 2 products per row on mobile, 4 per row on laptop/desktop */}
      <section aria-label={`${subcategoryName} products`}>
        <div
          data-testid={gridTestId}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6"
        >
          {gridItems.map((item) => {
            const { product } = item;
            const isFavorited = isInWishlist(product.id);
            const hasSale =
              product.salePrice !== undefined && product.salePrice < product.price;
            const currentPrice = hasSale ? product.salePrice! : product.price;
            const packLabel = product.sizes?.[0] || product.subcategory || subcategoryName;

            return (
              <article
                key={item.key}
                className="group flex flex-col h-full bg-white border border-[#211C1D]/10 hover:border-[#C9AA72] transition-colors"
              >
                {/* Product Image or Direct Playable Video */}
                <div
                  onClick={() => handleOpenProduct(item)}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5EFE6] cursor-pointer"
                >
                  {item.type === 'video' ? (
                    <div
                      className="w-full h-full bg-black relative flex items-center justify-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <video
                        src={item.url}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover bg-black"
                      />
                    </div>
                  ) : item.url ? (
                    <img
                      {...getResponsiveImageProps(
                        item.url,
                        '(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw'
                      )}
                      alt={product.name}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      onError={() => markUrlBroken(item.url)}
                      className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-[#F5EFE6] to-[#EAE3D8]">
                      <span className="font-serif text-sm text-[#211C1D] font-medium">
                        {product.name}
                      </span>
                    </div>
                  )}

                  {/* Top-Left Product Badge on Primary Card */}
                  {item.type === 'image' && item.isPrimaryForProduct && product.badge && (
                    <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
                      <span className="text-[10px] tracking-widest uppercase font-semibold px-2 py-0.5 bg-[#211C1D] text-white">
                        {product.badge}
                      </span>
                    </div>
                  )}

                  {/* Wishlist Button */}
                  {item.type === 'image' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product.id);
                      }}
                      className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        isFavorited
                          ? 'bg-[#B91C1C] text-white shadow-md'
                          : 'bg-white/90 text-stone-700 hover:text-[#B91C1C] hover:bg-white shadow-xs border border-stone-200/70'
                      }`}
                      title={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
                      aria-label={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
                    >
                      <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
                    </button>
                  )}
                </div>

                {/* Product Name, Price, Buy Now & Add to Cart */}
                <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-stone-500 uppercase tracking-wider mb-1 truncate">
                    <span>{product.subcategory || subcategoryName}</span>
                    {packLabel && packLabel !== (product.subcategory || subcategoryName) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{packLabel}</span>
                      </>
                    )}
                  </div>

                  <h3
                    onClick={() => handleOpenProduct(item)}
                    className="text-xs sm:text-[15px] font-medium text-[#211C1D] line-clamp-2 hover:text-[#B91C1C] transition-colors cursor-pointer"
                  >
                    {product.name}
                  </h3>

                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="font-mono text-xs sm:text-[15px] font-semibold text-[#211C1D] tabular-nums">
                        PKR {currentPrice.toLocaleString()}
                      </span>
                      {hasSale && (
                        <span className="font-mono text-[10px] sm:text-xs text-stone-400 line-through tabular-nums">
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

                  <div className="mt-auto">
                    <ProductPurchaseActions
                      product={product}
                      layout="card"
                      directCardAction={directCardAction}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
