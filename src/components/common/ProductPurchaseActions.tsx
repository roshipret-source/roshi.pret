import React, { useState } from 'react';
import { Product, CustomizedMeasurements } from '../../types';
import { useStore } from '../../context/StoreContext';
import { ShoppingBag, Zap, Check, X, Ruler, Sparkles } from 'lucide-react';
import { CustomizedMeasurementModal } from './CustomizedMeasurementModal';
import {
  getEffectivePackagingType,
  getEffectiveProductSizeVariants,
  getVariantPricingAndStock,
  isHairCareCategory,
} from '../../utils/hairCareSizes';

export interface ProductPurchaseActionsProps {
  product: Product;
  layout?: 'card' | 'detail' | 'quick-view';
  selectedSize?: string;
  selectedColor?: string;
  quantity?: number;
  directCardAction?: boolean;
  onSizeSelect?: (size: string) => void;
  onColorSelect?: (color: string) => void;
  onQuantityChange?: (qty: number) => void;
  className?: string;
}

export const ProductPurchaseActions: React.FC<ProductPurchaseActionsProps> = ({
  product,
  layout = 'card',
  selectedSize: externalSelectedSize,
  selectedColor: externalSelectedColor,
  quantity: externalQuantity,
  directCardAction = false,
  onSizeSelect,
  onColorSelect,
  onQuantityChange,
  className = '',
}) => {
  const { addToCart, navigate, openSizeGuide, showToast } = useStore();

  const isHairCareProduct = isHairCareCategory(product.category);
  const isApparelProduct = !isHairCareProduct && product.category !== 'accessories';

  // Compute available sizes:
  // For apparel, always ensure Small, Medium, Large, Customized are available
  // For Hair Care, show ONLY this product's actual normalized ML/G/KG sizes
  const availableSizes = React.useMemo(() => {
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

  const packagingType = isHairCareProduct ? getEffectivePackagingType(product) : undefined;

  // Internal state when used on card level
  const [internalSize, setInternalSize] = useState<string>(() => {
    if (isHairCareProduct) {
      return availableSizes.length === 1 ? availableSizes[0] : '';
    }
    return availableSizes[0] || 'Small';
  });
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [internalColor, setInternalColor] = useState<string>(product.colors[0]?.name || 'Standard');
  const [internalQty, setInternalQty] = useState<number>(1);
  const [isOptionModalOpen, setIsOptionModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'buyNow' | 'addToCart'>('buyNow');

  // Customized modal state
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [savedMeasurements, setSavedMeasurements] = useState<CustomizedMeasurements | null>(null);

  const activeSize = externalSelectedSize ?? internalSize;
  const activeColor = externalSelectedColor ?? internalColor;
  const activeQty = externalQuantity ?? internalQty;

  const activeVariantInfo = getVariantPricingAndStock(
    product,
    activeSize || (availableSizes.length === 1 ? availableSizes[0] : '')
  );

  const hasMultipleSizes = availableSizes && availableSizes.length > 1;
  const hasMultipleColors = product.colors && product.colors.length > 1;
  const hasRequiredOptions = hasMultipleSizes || hasMultipleColors;

  const isOutOfStock = !activeVariantInfo.inStock;

  const handleSelectSize = (size: string) => {
    setInternalSize(size);
    setSizeError(null);
    onSizeSelect?.(size);
    if (size === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
    }
  };

  const handleSelectColor = (colorName: string) => {
    setInternalColor(colorName);
    onColorSelect?.(colorName);
  };

  const handleCustomModalSave = (measurements: CustomizedMeasurements) => {
    setSavedMeasurements(measurements);
    setInternalSize('Customized');
    onSizeSelect?.('Customized');
  };

  const handleBuyNowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }

    if (activeSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }

    if (layout === 'detail') {
      // In product detail view, options are already on the page
      addToCart(product, activeSize, activeColor, activeQty, savedMeasurements || undefined);
      navigate('checkout');
      return;
    }

    // On card level: if product has multiple sizes/colors, prompt selection unless directCardAction is enabled
    if (!directCardAction && hasRequiredOptions) {
      setModalMode('buyNow');
      setIsOptionModalOpen(true);
    } else {
      addToCart(product, activeSize, activeColor, 1);
      navigate('checkout');
    }
  };

  const handleAddToCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }

    if (activeSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }

    if (layout === 'detail') {
      addToCart(product, activeSize, activeColor, activeQty, savedMeasurements || undefined);
      showToast('Added to cart successfully.');
      return;
    }

    // On card level: if multiple sizes and customer hasn't selected one explicitly, open modal unless directCardAction is enabled
    if (!directCardAction && hasRequiredOptions) {
      setModalMode('addToCart');
      setIsOptionModalOpen(true);
    } else {
      addToCart(product, activeSize, activeColor, 1);
      showToast('Added to cart successfully.');
    }
  };

  const handleModalConfirm = () => {
    if (isHairCareProduct && hasMultipleSizes && !activeSize) {
      setSizeError('Please select a size to continue.');
      showToast('Please select a size option first.', 'warning');
      return;
    }
    const finalSize = activeSize || (availableSizes.length === 1 ? availableSizes[0] : 'Standard');
    if (isOutOfStock) {
      showToast('This item is currently out of stock.', 'error');
      setIsOptionModalOpen(false);
      return;
    }

    if (finalSize === 'Customized' && !savedMeasurements) {
      setCustomModalOpen(true);
      return;
    }

    addToCart(product, finalSize, activeColor, activeQty, savedMeasurements || undefined);
    setIsOptionModalOpen(false);

    if (modalMode === 'buyNow') {
      navigate('checkout');
    } else {
      showToast('Added to cart successfully.');
    }
  };

  if (layout === 'detail') {
    if (isOutOfStock) {
      return (
        <div className={`space-y-3 ${className}`}>
          <div className="w-full py-3.5 px-6 bg-stone-100 border border-stone-300 text-stone-500 text-xs uppercase tracking-[0.16em] font-semibold text-center select-none">
            Out of Stock — Unavailable
          </div>
        </div>
      );
    }

    return (
      <div className={`space-y-3 ${className}`}>
        {/* MANDATORY BUTTON ORDER: Buy Now (Primary) | Add to Cart (Secondary) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* 1. Buy Now (Primary Purchase Action) */}
          <button
            type="button"
            onClick={handleBuyNowClick}
            className="flex-1 py-3.5 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.99] text-white text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 text-[#C9AA72]" />
            <span>Buy Now</span>
          </button>

          {/* 2. Add to Cart (Secondary Purchase Action) */}
          <button
            type="button"
            onClick={handleAddToCartClick}
            className="flex-1 py-3.5 px-6 bg-[#211C1D] hover:bg-black active:scale-[0.99] text-white text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#C9AA72]" />
            <span>Add to Cart</span>
          </button>
        </div>

        {/* Customized Measurement Modal */}
        <CustomizedMeasurementModal
          isOpen={customModalOpen}
          onClose={() => setCustomModalOpen(false)}
          product={product}
          initialMeasurements={savedMeasurements}
          onSave={handleCustomModalSave}
        />
      </div>
    );
  }

  // Card & Quick-View Default Layout
  return (
    <div className={`mt-3 w-full ${className}`}>
      {/* 2-BUTTON MANDATORY LAYOUT ON PRODUCT CARDS: Buy Now (Primary) | Add to Bag (Secondary) */}
      <div className="grid grid-cols-2 gap-1.5 w-full">
        {/* 1. Primary Buy Now Button */}
        <button
          type="button"
          onClick={handleBuyNowClick}
          disabled={isOutOfStock}
          className={`py-2 px-1 text-[10px] sm:text-[11px] uppercase tracking-tight sm:tracking-wider font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
            isOutOfStock
              ? 'bg-stone-200 text-stone-400 cursor-not-allowed border border-stone-300'
              : 'bg-[#B91C1C] hover:bg-[#7F1D1D] text-white shadow-xs cursor-pointer'
          }`}
          title={isOutOfStock ? 'Currently Out of Stock' : 'Direct Quick Purchase'}
          aria-label={isOutOfStock ? 'Sold out' : `Buy ${product.name} now`}
        >
          <Zap className="w-3 h-3 text-[#C9AA72] shrink-0" />
          <span>Buy Now</span>
        </button>

        {/* 2. Secondary Add to Cart Button */}
        <button
          type="button"
          onClick={handleAddToCartClick}
          disabled={isOutOfStock}
          className={`py-2 px-1 text-[10px] sm:text-[11px] uppercase tracking-tight sm:tracking-wider font-semibold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
            isOutOfStock
              ? 'bg-stone-100 text-stone-400 cursor-not-allowed border border-stone-200'
              : 'bg-[#211C1D] hover:bg-black text-white shadow-xs cursor-pointer'
          }`}
          title={isOutOfStock ? 'Currently Out of Stock' : 'Add to Cart'}
          aria-label={isOutOfStock ? 'Sold out' : `Add ${product.name} to cart`}
        >
          <ShoppingBag className="w-3 h-3 text-[#C9AA72] shrink-0" />
          <span>Add to Cart</span>
        </button>
      </div>

      {/* QUICK OPTION SELECTION MODAL (When multiple sizes/colors need explicit selection from card) */}
      {isOptionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={(e) => {
            e.stopPropagation();
            setIsOptionModalOpen(false);
          }}
        >
          <div
            className="relative w-full max-w-sm bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl p-5 text-left max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#211C1D]/10">
              <div className="flex items-center gap-3">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-12 h-14 object-cover bg-stone-100 border border-stone-200"
                />
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#B91C1C] font-semibold block">
                    {modalMode === 'buyNow' ? 'Quick Purchase' : 'Select Options'}
                  </span>
                  <h4 className="font-serif text-base sm:text-lg text-[#211C1D] font-medium leading-snug line-clamp-1">
                    {product.name}
                  </h4>
                  <span className="font-mono text-xs font-semibold text-[#211C1D]">
                    PKR {activeVariantInfo.effectivePrice.toLocaleString()}
                  </span>
                  {isHairCareProduct && packagingType && (
                    <span className="block text-[10px] text-stone-500">
                      Packaging: {packagingType}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOptionModalOpen(false)}
                className="text-stone-400 hover:text-[#211C1D] p-1 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Options Selection Form */}
            <div className="py-4 space-y-4 text-xs">
              {/* Size Selector */}
              {availableSizes && availableSizes.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-semibold text-[#211C1D] uppercase tracking-wider text-[11px]">
                      Select Size:{' '}
                      <strong className={activeSize ? 'text-[#B91C1C]' : 'text-stone-400 normal-case font-normal'}>
                        {activeSize || (hasMultipleSizes ? 'Choose a size' : '')}
                      </strong>
                    </span>
                    {isApparelProduct && (
                      <button
                        type="button"
                        onClick={() => openSizeGuide(product.category)}
                        className="text-[11px] text-[#B91C1C] hover:underline flex items-center gap-1 font-medium cursor-pointer"
                      >
                        <Ruler className="w-3 h-3" />
                        <span>Size Guide</span>
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {availableSizes.map((s) => {
                      const isCustom = s === 'Customized';
                      const isSelected = activeSize === s;

                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleSelectSize(s)}
                          className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer flex items-center gap-1 ${
                            isSelected
                              ? isCustom
                                ? 'bg-[#211C1D] border-[#211C1D] text-white font-semibold'
                                : 'bg-[#B91C1C] border-[#B91C1C] text-white font-semibold'
                              : isCustom
                              ? 'bg-amber-50 border-[#C9AA72] text-[#211C1D] hover:bg-amber-100/50'
                              : 'bg-white border-stone-300 text-[#211C1D] hover:border-stone-500'
                          }`}
                        >
                          {isCustom && <Sparkles className="w-3 h-3 text-[#C9AA72]" />}
                          <span>{s}</span>
                        </button>
                      );
                    })}
                  </div>
                  {sizeError && (
                    <p className="mt-1.5 text-[11px] text-red-700 font-medium">{sizeError}</p>
                  )}

                  {activeSize === 'Customized' && (
                    <div className="mt-2 p-2 bg-amber-50/80 border border-[#C9AA72]/40 text-[11px] flex items-center justify-between">
                      <span className="text-stone-700">
                        {savedMeasurements ? 'Measurements recorded' : 'Custom measurements required'}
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
              )}

              {/* Color Selector */}
              {product.colors && product.colors.length > 0 && (
                <div>
                  <span className="font-semibold text-[#211C1D] uppercase tracking-wider text-[11px] block mb-1.5">
                    Color: <span className="font-normal text-stone-700">{activeColor}</span>
                  </span>
                  <div className="flex items-center gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => handleSelectColor(c.name)}
                        className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          activeColor === c.name
                            ? 'border-[#B91C1C] scale-110 shadow-xs'
                            : 'border-stone-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                        aria-label={c.name}
                      >
                        {activeColor === c.name && (
                          <Check
                            className={`w-3 h-3 ${
                              c.hex.toLowerCase() === '#fcfaf7' ||
                              c.hex.toLowerCase() === '#ffffff' ||
                              c.hex.toLowerCase() === '#faf7f2'
                                ? 'text-black'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold text-[#211C1D] uppercase tracking-wider text-[11px]">
                  Quantity:
                </span>
                <div className="flex items-center border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => {
                      const newQ = Math.max(1, activeQty - 1);
                      setInternalQty(newQ);
                      onQuantityChange?.(newQ);
                    }}
                    className="px-2.5 py-1 text-xs hover:bg-stone-100 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-3 py-1 font-mono text-xs font-semibold tabular-nums">
                    {activeQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const newQ = Math.min(product.stock, activeQty + 1);
                      setInternalQty(newQ);
                      onQuantityChange?.(newQ);
                    }}
                    className="px-2.5 py-1 text-xs hover:bg-stone-100 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Actions: Buy Now (Primary) | Add to Cart (Secondary) */}
            <div className="pt-3 border-t border-[#211C1D]/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleModalConfirm}
                className={`w-full py-2.5 px-4 text-white text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer ${
                  modalMode === 'buyNow'
                    ? 'bg-[#B91C1C] hover:bg-[#7F1D1D]'
                    : 'bg-[#211C1D] hover:bg-black'
                }`}
              >
                {modalMode === 'buyNow' ? (
                  <>
                    <Zap className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Proceed to Checkout (Buy Now)</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Add to Shopping Bag</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customized Measurement Modal */}
      <CustomizedMeasurementModal
        isOpen={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        product={product}
        initialMeasurements={savedMeasurements}
        onSave={handleCustomModalSave}
      />
    </div>
  );
};
