import React from 'react';
import { useStore } from '../../context/StoreContext';
import { ArrowLeftRight, X, Sparkles, ChevronRight, Check } from 'lucide-react';

export const ProductCompareBar: React.FC = () => {
  const {
    products,
    compareProductIds,
    toggleCompareProduct,
    clearCompare,
    setIsCompareModalOpen,
  } = useStore();

  if (compareProductIds.length === 0) return null;

  const comparedProducts = products.filter((p) => compareProductIds.includes(p.id));
  const maxSlots = 3;

  return (
    <div
      role="region"
      aria-label="Product comparison tray"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-45 w-[calc(100vw-2rem)] max-w-2xl bg-[#211C1D]/95 backdrop-blur-md text-white rounded-xs shadow-[0_12px_40px_rgba(0,0,0,0.45)] border border-[#C9AA72]/40 p-3 sm:px-4 sm:py-3 animate-in fade-in slide-in-from-bottom-6 duration-300"
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left Side: Selected Items Thumbnails */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-full bg-[#B91C1C] flex items-center justify-center text-white shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="hidden sm:block">
              <span className="text-[10px] uppercase tracking-wider text-[#C9AA72] font-bold block leading-none">
                Compare Items
              </span>
              <span className="text-xs font-mono font-bold text-white leading-tight">
                {comparedProducts.length} of {maxSlots}
              </span>
            </div>
          </div>

          {/* Product Thumbnails with Remove Badge */}
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            {comparedProducts.map((p) => (
              <div
                key={p.id}
                className="relative group shrink-0 w-9 h-11 sm:w-11 sm:h-13 rounded-2xs overflow-hidden border border-white/20 bg-stone-900"
                title={`${p.name} - PKR ${(p.salePrice || p.price).toLocaleString()}`}
              >
                <img
                  src={p.images[0]}
                  alt={p.name}
                  className="w-full h-full object-cover object-top"
                />
                <button
                  type="button"
                  onClick={() => toggleCompareProduct(p.id)}
                  aria-label={`Remove ${p.name} from comparison`}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {/* Dotted empty slots */}
            {Array.from({ length: maxSlots - comparedProducts.length }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="shrink-0 w-9 h-11 sm:w-11 sm:h-13 rounded-2xs border border-dashed border-white/25 flex items-center justify-center text-white/30 text-[10px] font-mono"
                title="Select another product to compare"
              >
                +{idx + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Right Side: CTA Button & Clear */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={clearCompare}
            className="text-[11px] text-stone-400 hover:text-white transition-colors underline cursor-pointer hidden md:inline px-1"
          >
            Clear
          </button>

          <button
            type="button"
            onClick={() => setIsCompareModalOpen(true)}
            className="px-4 py-2 sm:px-5 sm:py-2 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.98] text-white text-xs uppercase tracking-wider font-semibold rounded-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <span>Compare Now</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
