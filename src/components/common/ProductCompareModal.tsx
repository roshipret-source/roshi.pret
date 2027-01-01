import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import {
  getEffectivePackagingType,
  getEffectiveProductSizeVariants,
  getVariantPricingAndStock,
  isHairCareCategory,
} from '../../utils/hairCareSizes';
import {
  X,
  Check,
  ArrowLeftRight,
  ShoppingBag,
  ExternalLink,
  Trash2,
  Plus,
  Star,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  Layers,
  ChevronDown,
} from 'lucide-react';

export const ProductCompareModal: React.FC = () => {
  const {
    products,
    compareProductIds,
    toggleCompareProduct,
    clearCompare,
    isCompareModalOpen,
    setIsCompareModalOpen,
    addToCart,
    navigate,
    showToast,
  } = useStore();

  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [addingToCartId, setAddingToCartId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  if (!isCompareModalOpen) return null;

  const comparedProducts = products.filter((p) => compareProductIds.includes(p.id));
  const candidateProducts = products.filter((p) => !compareProductIds.includes(p.id));

  const handleAddToCart = (product: Product) => {
    const isHairCare = isHairCareCategory(product.category);
    const hairVariants = isHairCare ? getEffectiveProductSizeVariants(product) : [];
    const fallbackSize = isHairCare
      ? hairVariants.length === 1
        ? hairVariants[0].size
        : ''
      : product.sizes[0] || 'M';
    const size = selectedSizes[product.id] || fallbackSize;
    if (isHairCare && hairVariants.length > 1 && !size) {
      showToast('Please select a size before adding to bag.', 'warning');
      return;
    }
    const color = selectedColors[product.id] || product.colors[0]?.name || 'Standard';

    setAddingToCartId(product.id);
    addToCart(product, size, color, 1);

    setTimeout(() => {
      setAddingToCartId(null);
    }, 600);
  };

  const handleViewProduct = (productId: string) => {
    setIsCompareModalOpen(false);
    navigate('product-detail', productId);
  };

  const maxSlots = 3;
  const emptySlotsCount = Math.max(0, maxSlots - comparedProducts.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="bg-[#FCFAF7] border border-[#211C1D]/15 rounded-xs shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Modal Top Header */}
        <div className="p-4 sm:p-6 border-b border-[#211C1D]/10 bg-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#F5EFE6] border border-[#C9AA72]/60 flex items-center justify-center text-[#B91C1C] shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif tracking-[0.2em] text-[10px] uppercase font-bold text-[#8A703E]">
                  ROSHI’S SPECIFICATION MATRIX
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 bg-[#211C1D] text-white rounded-2xs font-semibold">
                  {comparedProducts.length} of 3 Selected
                </span>
              </div>
              <h2
                id="compare-modal-title"
                className="font-serif text-xl sm:text-2xl font-bold text-[#211C1D] tracking-tight mt-0.5"
              >
                Side-by-Side Product Comparison
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {comparedProducts.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs text-stone-500 hover:text-[#B91C1C] transition-colors px-2 py-1 cursor-pointer underline hidden sm:inline"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCompareModalOpen(false)}
              aria-label="Close comparison modal"
              className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-[#211C1D] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {comparedProducts.length === 0 ? (
            <div className="py-16 text-center max-w-md mx-auto">
              <div className="w-14 h-14 rounded-full bg-[#F5EFE6] border border-[#C9AA72] flex items-center justify-center mx-auto mb-4 text-[#B91C1C]">
                <ArrowLeftRight className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#211C1D]">
                No Items Selected
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 font-sans mt-2 leading-relaxed">
                Browse our product categories and tap the <strong>Compare</strong> button on up to 3 items to evaluate their features, pricing, and stock side-by-side.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCompareModalOpen(false);
                  navigate('shop');
                }}
                className="mt-6 px-6 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer"
              >
                Browse Categories
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Responsive Grid Table: 1 to 3 items side-by-side */}
              <div
                className={`grid gap-4 sm:gap-6 ${
                  comparedProducts.length === 1
                    ? 'grid-cols-1 md:grid-cols-2'
                    : comparedProducts.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
                }`}
              >
                {comparedProducts.map((product) => {
                  const isHairCare = isHairCareCategory(product.category);
                  const hairVariants = isHairCare ? getEffectiveProductSizeVariants(product) : [];
                  const displaySizes = isHairCare ? hairVariants.map((v) => v.size) : product.sizes;
                  const packagingType = isHairCare ? getEffectivePackagingType(product) : undefined;
                  const selectedSize =
                    selectedSizes[product.id] ||
                    (isHairCare
                      ? hairVariants.length === 1
                        ? hairVariants[0].size
                        : ''
                      : product.sizes[0] || 'M');
                  const variantInfo = getVariantPricingAndStock(product, selectedSize);
                  const hasSale = variantInfo.hasSale;
                  const currentPrice = variantInfo.effectivePrice;
                  const displayBasePrice = variantInfo.price;
                  const displayStock = variantInfo.stock;
                  const selectedColor = selectedColors[product.id] || product.colors[0]?.name || 'Standard';

                  return (
                    <div
                      key={product.id}
                      className="bg-white border border-[#211C1D]/10 rounded-xs shadow-xs p-4 flex flex-col justify-between relative group"
                    >
                      {/* Top Action / Remove Column */}
                      <button
                        type="button"
                        onClick={() => toggleCompareProduct(product.id)}
                        className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full bg-white/90 hover:bg-red-50 text-stone-400 hover:text-[#B91C1C] border border-stone-200 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                        title="Remove from comparison"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>

                      <div className="space-y-4">
                        {/* 1. Visual Image & Title */}
                        <div>
                          <div className="relative aspect-[3/4] w-full bg-[#F5EFE6] rounded-xs overflow-hidden border border-stone-200/60 mb-3">
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="w-full h-full object-cover object-top"
                            />
                            {product.badge && (
                              <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#211C1D] text-white text-[9px] uppercase tracking-wider font-semibold">
                                {product.badge}
                              </span>
                            )}
                          </div>

                          <div className="text-[10px] uppercase tracking-wider text-stone-500 font-medium">
                            {product.category} · {product.subcategory}
                          </div>

                          <h3
                            onClick={() => handleViewProduct(product.id)}
                            className="font-serif text-lg font-bold text-[#211C1D] hover:text-[#B91C1C] transition-colors cursor-pointer line-clamp-1 mt-0.5"
                          >
                            {product.name}
                          </h3>

                          {/* Rating & Reviews */}
                          <div className="flex items-center gap-1.5 mt-1 text-xs text-stone-600">
                            <div className="flex items-center text-[#D97706]">
                              <Star className="w-3.5 h-3.5 fill-current" />
                            </div>
                            <span className="font-bold text-stone-900">{product.rating.toFixed(1)}</span>
                            <span className="text-stone-400">({product.reviewCount} reviews)</span>
                          </div>
                        </div>

                        {/* 2. Price Section */}
                        <div className="p-3 bg-[#FCFAF7] border border-stone-200/80 rounded-xs">
                          <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-0.5">
                            Price:
                          </span>
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-mono text-base font-bold text-[#B91C1C]">
                              PKR {currentPrice.toLocaleString()}
                            </span>
                            {hasSale && (
                              <span className="font-mono text-xs text-stone-400 line-through">
                                PKR {displayBasePrice.toLocaleString()}
                              </span>
                            )}
                          </div>
                          {hasSale && (
                            <span className="inline-block mt-1 text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 border border-emerald-200 rounded-2xs">
                              Save PKR {(displayBasePrice - currentPrice).toLocaleString()}
                            </span>
                          )}
                        </div>

                        {/* 3. Availability & Stock */}
                        <div className="p-3 bg-[#FCFAF7] border border-stone-200/80 rounded-xs space-y-1">
                          <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block">
                            Availability:
                          </span>
                          <div className="flex items-center gap-1.5">
                            {displayStock > 5 ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="text-xs font-bold text-emerald-800">
                                  In Stock ({displayStock} units ready)
                                </span>
                              </>
                            ) : displayStock > 0 ? (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span className="text-xs font-bold text-amber-800">
                                  Low Stock (Only {displayStock} left)
                                </span>
                              </>
                            ) : (
                              <>
                                <X className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                <span className="text-xs font-bold text-red-800">Out of Stock</span>
                              </>
                            )}
                          </div>
                          <span className="text-[11px] text-stone-500 font-sans block">
                            Standard Dispatch: 2–4 Business Days
                          </span>
                        </div>

                        {/* 4. Fabric & Material */}
                        <div className="p-3 bg-[#FCFAF7] border border-stone-200/80 rounded-xs">
                          <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-0.5">
                            Fabric & Material:
                          </span>
                          <p className="text-xs font-medium text-stone-800 leading-snug">
                            {product.fabric}
                          </p>
                          <p className="text-[11px] text-stone-500 font-sans mt-1">
                            Care: {product.care}
                          </p>
                        </div>

                        {/* 5. Available Sizes */}
                        <div className="p-3 bg-[#FCFAF7] border border-stone-200/80 rounded-xs">
                          <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                            Available Sizes:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {displaySizes.map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setSelectedSizes((prev) => ({ ...prev, [product.id]: s }))}
                                className={`px-2 py-1 text-[11px] font-mono font-medium rounded-2xs border transition-colors cursor-pointer ${
                                  selectedSize === s
                                    ? 'bg-[#211C1D] text-white border-[#211C1D]'
                                    : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                          {packagingType && (
                            <span className="mt-1.5 block text-[11px] text-stone-500">
                              Packaging: <span className="font-medium text-stone-700">{packagingType}</span>
                            </span>
                          )}
                        </div>

                        {/* 6. Color Variants */}
                        <div className="p-3 bg-[#FCFAF7] border border-stone-200/80 rounded-xs">
                          <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                            Color Options:
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {product.colors.map((c) => (
                              <button
                                key={c.name}
                                type="button"
                                onClick={() => setSelectedColors((prev) => ({ ...prev, [product.id]: c.name }))}
                                className={`group/color flex items-center gap-1.5 px-2 py-0.5 rounded-2xs text-[11px] border transition-colors cursor-pointer ${
                                  selectedColor === c.name
                                    ? 'border-[#211C1D] bg-white text-stone-900 font-bold ring-1 ring-[#211C1D]'
                                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/20"
                                  style={{ backgroundColor: c.hex }}
                                />
                                <span>{c.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* 7. Bespoke Tailoring & Collection */}
                        <div className="text-[11px] text-stone-600 space-y-1">
                          <div className="flex justify-between">
                            <span className="text-stone-400">Collection:</span>
                            <span className="font-semibold text-stone-800">{product.collection}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-stone-400">Customized Sizing:</span>
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <Scissors className="w-3 h-3 text-[#C9AA72]" />
                              Available
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Direct Actions */}
                      <div className="mt-5 pt-4 border-t border-stone-200 space-y-2">
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          disabled={!variantInfo.inStock || addingToCartId === product.id}
                          className="w-full py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.99] text-white text-xs uppercase tracking-wider font-semibold rounded-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{addingToCartId === product.id ? 'Adding...' : 'Add to Bag'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleViewProduct(product.id)}
                          className="w-full py-2 border border-stone-300 hover:border-[#211C1D] text-stone-800 text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Full Details</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Empty Slot Placeholder (if user has selected fewer than 3 items) */}
                {emptySlotsCount > 0 && (
                  <div className="bg-[#F5EFE6]/50 border-2 border-dashed border-stone-300 rounded-xs p-6 flex flex-col items-center justify-center text-center min-h-[380px]">
                    <div className="w-12 h-12 rounded-full bg-white border border-[#C9AA72]/60 flex items-center justify-center text-[#B91C1C] mb-3 shadow-2xs">
                      <Plus className="w-5 h-5" />
                    </div>
                    <h4 className="font-serif text-lg font-bold text-[#211C1D]">
                      Add Another Item
                    </h4>
                    <p className="text-xs text-stone-500 font-sans mt-1 max-w-[200px] leading-relaxed">
                      You can select up to 3 items to evaluate specifications side-by-side.
                    </p>

                    {/* Quick Item Picker from Available Catalog */}
                    <div className="mt-4 w-full max-w-xs">
                      <button
                        type="button"
                        onClick={() => setPickerOpen(!pickerOpen)}
                        className="w-full py-2 px-3 bg-white border border-stone-300 rounded-xs text-xs text-stone-700 flex items-center justify-between font-medium shadow-2xs hover:border-[#B91C1C] transition-colors cursor-pointer"
                      >
                        <span>Choose product to add...</span>
                        <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                      </button>

                      {pickerOpen && candidateProducts.length > 0 && (
                        <div className="mt-1 max-h-56 overflow-y-auto bg-white border border-stone-300 rounded-xs shadow-lg text-left divide-y divide-stone-100 z-20 relative">
                          {candidateProducts.slice(0, 10).map((cand) => (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => {
                                toggleCompareProduct(cand.id);
                                setPickerOpen(false);
                              }}
                              className="w-full p-2.5 flex items-center gap-2.5 hover:bg-[#F5EFE6] transition-colors cursor-pointer text-left"
                            >
                              <img
                                src={cand.images[0]}
                                alt={cand.name}
                                className="w-9 h-11 object-cover rounded-2xs border border-stone-200 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <span className="block text-xs font-semibold text-[#211C1D] truncate">
                                  {cand.name}
                                </span>
                                <span className="block text-[10px] font-mono text-[#B91C1C]">
                                  PKR {(cand.salePrice || cand.price).toLocaleString()}
                                </span>
                              </div>
                              <Plus className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 sm:p-5 border-t border-[#211C1D]/10 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-stone-500 font-sans">
            Need styling advice? Chat with our atelier concierge on WhatsApp anytime.
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsCompareModalOpen(false)}
              className="w-full sm:w-auto px-5 py-2.5 border border-stone-300 hover:border-[#211C1D] text-stone-800 text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
