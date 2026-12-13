import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import {
  Tag,
  Percent,
  Flame,
  ChevronRight,
  ShieldCheck,
  Truck,
  RefreshCw,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-react';

export const SaleView: React.FC = () => {
  const { products, salePageSettings, navigate } = useStore();
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'discount' | 'newest'>('featured');

  // Filter all active and published sale products across ALL categories unified together
  const saleProducts = useMemo(() => {
    const items = products.filter((p) => {
      // Must not be archived
      if (p.isArchived) return false;
      // If explicitly removed from sale
      if (p.isOnSale === false) return false;
      // If unpublished on sale
      if (p.salePublished === false) return false;
      // If explicitly marked as on sale
      if (p.isOnSale === true) return true;

      // Fallback for pre-existing catalog items with active salePrice or sale badge
      return Boolean(
        (typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price) ||
        p.badge === 'SALE'
      );
    });

    // Sort order
    return [...items].sort((a, b) => {
      if (sortBy === 'price-asc') {
        const pA = a.salePrice || a.price;
        const pB = b.salePrice || b.price;
        return pA - pB;
      }
      if (sortBy === 'price-desc') {
        const pA = a.salePrice || a.price;
        const pB = b.salePrice || b.price;
        return pB - pA;
      }
      if (sortBy === 'discount') {
        const discA = a.salePrice ? (a.price - a.salePrice) / a.price : 0;
        const discB = b.salePrice ? (b.price - b.salePrice) / b.price : 0;
        return discB - discA;
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
      // Default: sort by custom saleOrder if set, otherwise maintain catalog order
      const orderA = a.saleOrder ?? 9999;
      const orderB = b.saleOrder ?? 9999;
      if (orderA !== orderB) return orderA - orderB;
      return 0;
    });
  }, [products, sortBy]);

  return (
    <div className="bg-[#FCFAF7] min-h-screen text-[#211C1D]">
      {/* 1. Optional Top Announcement Ribbon (Configured via Admin) */}
      {salePageSettings?.announcementEnabled && salePageSettings?.topAnnouncement && (
        <div className="bg-[#B91C1C] text-white py-2 px-4 text-center text-xs tracking-wider uppercase font-semibold flex items-center justify-center gap-2 shadow-2xs">
          <Flame className="w-3.5 h-3.5 fill-current animate-pulse text-[#C9AA72]" />
          <span>{salePageSettings.topAnnouncement}</span>
          <Flame className="w-3.5 h-3.5 fill-current animate-pulse text-[#C9AA72]" />
        </div>
      )}

      {/* 2. Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
        {/* Breadcrumbs Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-500 mb-5 font-sans">
          <button
            onClick={() => navigate('home')}
            className="hover:text-[#B91C1C] transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
          <span className="text-[#B91C1C] font-semibold tracking-wider uppercase">
            SALE
          </span>
        </nav>

        {/* 3. Direct Clean Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between pb-6 mb-8 border-b border-[#211C1D]/10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] text-[11px] font-semibold uppercase tracking-widest mb-2 border border-[#B91C1C]/20">
              <Percent className="w-3 h-3 text-[#B91C1C]" />
              <span>Official Sale Collection</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-stone-900 leading-tight">
              {salePageSettings?.pageTitle || "ROSHI'S SALE"}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 font-sans mt-1.5 max-w-2xl">
              {salePageSettings?.pageSubtitle ||
                "All available sale products across every collection, presented together in one unified shopping edit."}
            </p>
          </div>

          {/* Controls: Product Counter & Clean Sort Dropdown */}
          <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto shrink-0">
            <span className="text-xs font-mono font-medium text-stone-600 bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
              {saleProducts.length} {saleProducts.length === 1 ? 'Product' : 'Products'} on Sale
            </span>

            <div className="flex items-center gap-1.5 bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 shadow-2xs">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#B91C1C]" />
              <label htmlFor="sale-sort" className="sr-only">Sort Products</label>
              <select
                id="sale-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent text-xs text-stone-800 focus:outline-hidden cursor-pointer font-sans"
              >
                <option value="featured">Sort: Featured First</option>
                <option value="discount">Sort: Highest Discount %</option>
                <option value="price-asc">Sort: Price (Low to High)</option>
                <option value="price-desc">Sort: Price (High to Low)</option>
                <option value="newest">Sort: Newest First</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4. Unified Direct Products Grid (All Sale Products Together) */}
        {saleProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {saleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="py-20 text-center bg-white rounded-2xl border border-stone-200 p-8 shadow-2xs max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4 border border-stone-200">
              <Tag className="w-8 h-8 text-stone-400" />
            </div>
            <h2 className="font-serif text-xl font-bold text-stone-900 mb-2">
              No Sale Products Currently Active
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 mb-6 max-w-sm mx-auto leading-relaxed">
              New promotional markdowns and seasonal collections are being curated. Please explore our full ready-to-wear collections in the meantime.
            </p>
            <button
              onClick={() => navigate('shop')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B91C1C] hover:bg-[#881313] text-white text-xs font-semibold uppercase tracking-wider rounded-lg shadow-md transition-colors cursor-pointer"
            >
              <span>Explore All Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 5. Roshi's Quality Guarantees */}
        <div className="mt-16 sm:mt-24 pt-10 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
          <div className="flex flex-col items-center p-3">
            <div className="w-10 h-10 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center mb-2.5">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-sm font-bold text-stone-900">
              100% Authentic Pret Craftsmanship
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Hand-picked raw silks, breathable lawns, and luxury bespoke tailoring.
            </p>
          </div>

          <div className="flex flex-col items-center p-3">
            <div className="w-10 h-10 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center mb-2.5">
              <Truck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-sm font-bold text-stone-900">
              Nationwide Delivery & Cash on Delivery
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Swift courier shipping to Karachi, Lahore, Islamabad, and across Pakistan.
            </p>
          </div>

          <div className="flex flex-col items-center p-3">
            <div className="w-10 h-10 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center mb-2.5">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-sm font-bold text-stone-900">
              7-Day Size Exchanges & Support
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Hassle-free size replacement and concierge support directly via WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
