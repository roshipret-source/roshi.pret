import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { X, Check, ShoppingBag, Zap, Heart, Ruler, ArrowRight, Play, Film, Sparkles } from 'lucide-react';
import { CustomizedMeasurementModal } from './CustomizedMeasurementModal';
import { CustomizedMeasurements } from '../../types';
import {
  getEffectivePackagingType,
  getEffectiveProductSizeVariants,
  getVariantPricingAndStock,
  isHairCareCategory,
} from '../../utils/hairCareSizes';

export const QuickViewModal: React.FC = () => {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    openSizeGuide,
    navigate,
    showToast,
  } = useStore();

  const product = quickViewProduct;

  const isHairCareProduct = Boolean(product && isHairCareCategory(product.category));
  const isApparelProduct = Boolean(product && !isHairCareProduct && product.category !== 'accessories');

  const availableSizes = useMemo(() => {
    if (!product) return [];
    if (isHairCareProduct) {
      return getEffectiveProductSizeVariants(product).map((v) => v.size);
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
  }, [product, isApparelProduct, isHairCareProduct]);

  const packagingType = useMemo(
    () => (isHairCareProduct ? getEffectivePackagingType(product) : undefined),
    [isHairCareProduct, product]
  );

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);

  // Customized modal state
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [savedMeasurements, setSavedMeasurements] = useState<CustomizedMeasurements | null>(null);

  // Unified Media: up to 5 images + up to 2 videos
  const mediaItems = useMemo(() => {
    if (!product) return [];
    const items: { type: 'image' | 'video'; url: string; label: string }[] = [];
    (product.images || []).slice(0, 5).forEach((url, i) => {
      if (url && url.trim()) {
        items.push({ type: 'image', url: url.trim(), label: `Image ${i + 1}` });
      }
    });
    (product.videos || []).slice(0, 2).forEach((url, i) => {
      if (url && url.trim()) {
        items.push({ type: 'video', url: url.trim(), label: `Video ${i + 1}` });
      }
    });
    return items;
  }, [product]);

  // Synchronize defaults when modal opens
  React.useEffect(() => {
    if (product) {
      if (isHairCareProduct) {
        const vars = getEffectiveProductSizeVariants(product);
        setSelectedSize(vars.length === 1 ? vars[0].size : '');
      } else {
        setSelectedSize(isApparelProduct ? 'Small' : (product.sizes[0] || 'Standard'));
      }
      setSizeError(null);
      setSelectedColor(product.colors[0]?.name || 'Standard');
      setQuantity(1);
      setActiveMediaIdx(0);
      setSavedMeasurements(null);
    }
  }, [product, isApparelProduct, isHairCareProduct]);

  if (!product) return null;

  const variantInfo = getVariantPricingAndStock(
    product,
    selectedSize || (availableSizes.length === 1 ? availableSizes[0] : '')
  );
  const isFavorited = isInWishlist(product.id);
  const hasSale = variantInfo.hasSale;
  const currentPrice = variantInfo.effectivePrice;
  const activeStock = variantInfo.stock;

  const handleAddToCart = () => {
    if (isHairCareProduct && availableSizes.length > 1 && !selectedSize) {
      setSizeError('Please select a size before adding to cart.');
      showToast('Please select a size first.', 'warning');
      return;
    }
    const finalSize = selectedSize || (availableSizes.length === 1 ? availableSizes[0] : 'Standard');
    if (finalSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }
    addToCart(product, finalSize, selectedColor, quantity, savedMeasurements || undefined);
    setQuickViewProduct(null);
  };

  const handleBuyNow = () => {
    if (isHairCareProduct && availableSizes.length > 1 && !selectedSize) {
      setSizeError('Please select a size before proceeding.');
      showToast('Please select a size first.', 'warning');
      return;
    }
    const finalSize = selectedSize || (availableSizes.length === 1 ? availableSizes[0] : 'Standard');
    if (finalSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }
    addToCart(product, finalSize, selectedColor, quantity, savedMeasurements || undefined);
    setQuickViewProduct(null);
    navigate('checkout');
  };

  const handleGoToProduct = () => {
    setQuickViewProduct(null);
    navigate('product-detail', product.id);
  };

  const currentMedia = mediaItems[activeMediaIdx] || { type: 'image', url: product.images[0] };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <div
          className="relative w-full max-w-3xl bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-3 right-3 z-20 p-1.5 text-stone-500 hover:text-[#211C1D] bg-white/80 rounded-full cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Left: Gallery Media */}
          <div className="md:w-1/2 bg-[#F5EFE6] flex flex-col justify-between p-4 border-r border-[#211C1D]/10">
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-white border border-stone-200">
              {currentMedia.type === 'video' ? (
                <video
                  src={currentMedia.url}
                  controls
                  playsInline
                  autoPlay
                  muted
                  loop
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src={currentMedia.url}
                  alt={product.name}
                  className="w-full h-full object-cover object-top"
                />
              )}
            </div>

            {/* Thumbnail selector */}
            {mediaItems.length > 1 && (
              <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
                {mediaItems.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveMediaIdx(idx)}
                    className={`relative w-12 h-14 shrink-0 overflow-hidden border transition-all cursor-pointer ${
                      activeMediaIdx === idx
                        ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]'
                        : 'border-stone-300 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {item.type === 'video' ? (
                      <div className="w-full h-full bg-stone-900 flex items-center justify-center">
                        <Play className="w-4 h-4 text-[#C9AA72]" />
                      </div>
                    ) : (
                      <img src={item.url} alt="" className="w-full h-full object-cover" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Details & Purchase Controls */}
          <div className="md:w-1/2 p-6 flex flex-col overflow-y-auto">
            <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold mb-1">
              {product.category} · {product.subcategory}
            </span>

            <h2 className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium leading-tight mb-2">
              {product.name}
            </h2>

            {/* Price */}
            <div className="flex items-baseline gap-2 mb-4">
              <span className="font-mono text-lg font-semibold text-[#211C1D] tabular-nums">
                PKR {currentPrice.toLocaleString()}
              </span>
              {hasSale && (
                <span className="font-mono text-xs text-stone-400 line-through tabular-nums">
                  PKR {variantInfo.price.toLocaleString()}
                </span>
              )}
            </div>
            {isHairCareProduct && packagingType && (
              <p className="text-[11px] text-stone-600 mb-3">
                Packaging: <strong className="text-[#211C1D]">{packagingType}</strong>
              </p>
            )}

            <p className="text-xs text-stone-600 line-clamp-3 mb-5 leading-relaxed font-sans">
              {product.shortDescription || product.description}
            </p>

            {/* Color Selector */}
            {product.colors && product.colors.length > 0 && (
              <div className="mb-4">
                <span className="text-xs font-medium text-[#211C1D] block mb-1.5">
                  Color: <strong className="text-stone-800">{selectedColor}</strong>
                </span>
                <div className="flex items-center gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color.name}
                      onClick={() => setSelectedColor(color.name)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                        selectedColor === color.name
                          ? 'border-[#B91C1C] scale-110'
                          : 'border-stone-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    >
                      {selectedColor === color.name && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            color.hex.toLowerCase() === '#fcfaf7' || color.hex.toLowerCase() === '#f5efe6'
                              ? 'text-[#211C1D]'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector with 4 core options */}
            <div className="mb-5">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#211C1D]">
                  Size:{' '}
                  <strong className={selectedSize ? 'text-[#B91C1C]' : 'text-stone-400 font-normal'}>
                    {selectedSize || (availableSizes.length > 1 ? 'Select a size' : '')}
                  </strong>
                </span>
                {isApparelProduct && (
                  <button
                    type="button"
                    onClick={() => openSizeGuide(product.category)}
                    className="flex items-center gap-1 text-[#B91C1C] hover:underline font-medium cursor-pointer"
                  >
                    <Ruler className="w-3 h-3" />
                    <span>Size Guide</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {availableSizes.map((size) => {
                  const isSelected = selectedSize === size;
                  const isCustom = size === 'Customized';

                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(null);
                        setQuantity(1);
                        if (isCustom && !savedMeasurements) {
                          setCustomModalOpen(true);
                        }
                      }}
                      className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? isCustom
                            ? 'border-[#211C1D] bg-[#211C1D] text-white font-semibold'
                            : 'border-[#B91C1C] bg-[#B91C1C] text-white font-semibold'
                          : isCustom
                          ? 'border-[#C9AA72] bg-amber-50 text-[#211C1D] hover:bg-amber-100/50'
                          : 'border-stone-300 bg-white text-[#211C1D] hover:border-stone-400'
                      }`}
                    >
                      {isCustom && <Sparkles className="w-3 h-3 text-[#C9AA72]" />}
                      <span>{size}</span>
                    </button>
                  );
                })}
              </div>
              {sizeError && (
                <p className="mt-1.5 text-[11px] text-red-700 font-medium">{sizeError}</p>
              )}

              {selectedSize === 'Customized' && (
                <div className="mt-2 p-2 bg-amber-50/80 border border-[#C9AA72]/40 text-[11px] flex items-center justify-between">
                  <span className="text-stone-700">
                    {savedMeasurements ? 'Measurements recorded' : 'Provide your measurements'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomModalOpen(true)}
                    className="text-[#B91C1C] font-semibold underline hover:text-[#7F1D1D] cursor-pointer"
                  >
                    {savedMeasurements ? 'Edit Form' : 'Fill Form'}
                  </button>
                </div>
              )}
            </div>

            {/* Quantity & Actions */}
            <div className="mt-auto space-y-3">
              <div className="flex items-center gap-3">
                {/* Quantity Stepper */}
                <div className="flex items-center border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-2 text-sm hover:bg-stone-100 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-3 py-2 font-mono text-xs tabular-nums font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(Math.max(1, activeStock), quantity + 1))}
                    className="px-3 py-2 text-sm hover:bg-stone-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* Wishlist */}
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`p-2.5 border transition-colors cursor-pointer ${
                    isFavorited
                      ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                      : 'border-stone-300 bg-white text-stone-700 hover:text-[#B91C1C]'
                  }`}
                  aria-label="Wishlist"
                >
                  <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* MANDATORY BUTTON ORDER: Buy Now (Primary) | Add to Cart (Secondary) */}
              {!variantInfo.inStock ? (
                <div className="py-3 px-3 bg-stone-100 border border-stone-300 text-stone-500 text-xs uppercase tracking-wider font-semibold text-center select-none rounded-xs">
                  Out of Stock — Unavailable
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="py-3 px-3 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.98] text-white text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  >
                    <Zap className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Buy Now</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="py-3 px-3 bg-[#211C1D] hover:bg-black active:scale-[0.98] text-white text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Add to Cart</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleGoToProduct}
                className="w-full text-center text-xs tracking-wider text-stone-600 hover:text-[#B91C1C] flex items-center justify-center gap-1 py-1.5 font-medium cursor-pointer"
              >
                <span>
                  {product.category === 'herbal-oil'
                    ? 'View complete product details'
                    : 'View complete product details & fabric specifications'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Customized Measurement Modal */}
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
    </>
  );
};
