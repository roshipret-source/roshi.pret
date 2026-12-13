import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product } from '../../types';
import {
  Sparkles,
  ArrowRight,
  ChevronRight,
  Layers,
  ArrowLeft,
  Filter,
  ArrowUpDown,
  Search,
} from 'lucide-react';

export const NewArrivalsView: React.FC = () => {
  const { products, navigate, womenCategoryVisuals } = useStore();
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'price-low' | 'price-high' | 'rating'>('newest');

  // 1. Dynamically retrieve all items marked as New Arrivals from Admin Panel
  // No artificial limits: automatically reflects all added, updated, or removed items
  const allNewArrivalProducts = useMemo(() => {
    const rawList = products.filter(
      (p) => !p.isArchived && (p.newArrival === true || p.badge === 'NEW')
    );

    // If catalog has very few explicitly flagged items, fallback to non-archived items
    if (rawList.length === 0) {
      return products.filter((p) => !p.isArchived);
    }
    return rawList;
  }, [products]);

  // Editorial banner image (customizable via Admin Panel or fallback)
  const editorialBannerImage =
    womenCategoryVisuals?.['new-arrivals']?.image ||
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=85';

  // Count by department for quick filter tabs
  const departmentCounts = useMemo(() => {
    return {
      all: allNewArrivalProducts.length,
      women: allNewArrivalProducts.filter((p) => p.category === 'women').length,
      men: allNewArrivalProducts.filter((p) => p.category === 'men').length,
      'western-wear': allNewArrivalProducts.filter((p) => p.category === 'western-wear').length,
      kids: allNewArrivalProducts.filter((p) => p.category === 'kids').length,
      other: allNewArrivalProducts.filter(
        (p) => p.category === 'accessories' || p.category === 'herbal-oil'
      ).length,
    };
  }, [allNewArrivalProducts]);

  // 2. Filter & Sort products based on user selection
  const displayedProducts = useMemo(() => {
    let list = [...allNewArrivalProducts];

    // Department Filter
    if (selectedDepartment === 'women') {
      list = list.filter((p) => p.category === 'women');
    } else if (selectedDepartment === 'men') {
      list = list.filter((p) => p.category === 'men');
    } else if (selectedDepartment === 'western-wear') {
      list = list.filter((p) => p.category === 'western-wear');
    } else if (selectedDepartment === 'kids') {
      list = list.filter((p) => p.category === 'kids');
    } else if (selectedDepartment === 'other') {
      list = list.filter(
        (p) => p.category === 'accessories' || p.category === 'herbal-oil'
      );
    }

    // Search Query Filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subcategory?.toLowerCase().includes(q) ||
          p.collection?.toLowerCase().includes(q) ||
          p.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sorting
    if (sortBy === 'price-low') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } else {
      // Default: newest drops (by createdAt or naturally ordered)
      list.sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
    }

    return list;
  }, [allNewArrivalProducts, selectedDepartment, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-[#FCFAF7] pb-24">
      
      {/* 1. TOP BREADCRUMB & BACK NAVIGATION */}
      <div className="bg-white border-b border-[#211C1D]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between">
            <nav className="flex items-center gap-2 text-xs font-sans text-stone-600">
              <button
                onClick={() => {
                  navigate('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#B91C1C] transition-colors cursor-pointer"
              >
                Home
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-[#B91C1C] font-semibold">New Arrivals</span>
            </nav>

            <button
              onClick={() => {
                navigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. PAGE EDITORIAL HEADER */}
      <div className="bg-[#F5EFE6] border-b border-[#211C1D]/10 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-white/80 border border-[#C9AA72]/60 rounded-full mb-3 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
              <span className="text-[10.5px] uppercase tracking-[0.22em] text-[#B91C1C] font-semibold">
                ROSHI’S Fresh Off The Rack · 2026 Drops
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#211C1D] font-bold tracking-tight">
              NEW ARRIVALS
            </h1>

            <div className="w-16 h-[2px] bg-[#C9AA72] mx-auto my-3.5" />

            <p className="text-stone-600 text-xs sm:text-sm font-sans max-w-2xl mx-auto leading-relaxed">
              Discover our latest fashion drops fresh from the artisan workshops. Handcrafted ready-to-wear silhouettes, luxury lawn, raw silks, and contemporary separates designed for effortless sophistication.
            </p>
          </div>

          {/* Featured Editorial Banner Card */}
          <div className="relative mt-8 sm:mt-10 max-w-5xl mx-auto overflow-hidden rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-sm bg-stone-900">
            <div className="relative aspect-[16/7] sm:aspect-[21/8] w-full overflow-hidden">
              <img
                src={editorialBannerImage}
                alt="ROSHI’S New Arrivals Editorial Campaign"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              {/* Clean Bottom Vignette for Craftsmanship Text */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 md:p-10 pointer-events-none">
                <div className="max-w-md">
                  <h2 className="font-serif text-xl sm:text-2xl md:text-3xl text-white font-bold leading-tight drop-shadow-xs">
                    Pure Craftsmanship & Modern Pret
                  </h2>
                  <p className="text-white/80 text-[11px] sm:text-xs mt-1 font-sans line-clamp-2 hidden sm:block">
                    Every piece is crafted with care, premium natural fibers, and contemporary fits tailored for your lifestyle.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. STICKY QUICK DEPARTMENT & SORT FILTER BAR */}
      <div className="sticky top-[110px] sm:top-[120px] z-30 bg-[#FCFAF7]/95 backdrop-blur-md border-b border-[#211C1D]/10 py-3 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Department Filter Tabs */}
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-1">
              <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider font-semibold text-stone-500 mr-1 shrink-0 hidden lg:flex">
                <Filter className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span>Department:</span>
              </div>

              {/* All New Arrivals */}
              <button
                type="button"
                onClick={() => setSelectedDepartment('all')}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  selectedDepartment === 'all'
                    ? 'bg-[#B91C1C] text-white shadow-xs'
                    : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                }`}
              >
                <span>All Drops</span>
                <span className={`ml-1.5 text-[10px] font-mono ${selectedDepartment === 'all' ? 'text-white/85' : 'text-stone-400'}`}>
                  ({departmentCounts.all})
                </span>
              </button>

              {/* Women */}
              {departmentCounts.women > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment('women')}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    selectedDepartment === 'women'
                      ? 'bg-[#B91C1C] text-white font-semibold shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  <span>Women</span>
                  <span className={`ml-1.5 text-[10px] font-mono ${selectedDepartment === 'women' ? 'text-white/85' : 'text-stone-400'}`}>
                    ({departmentCounts.women})
                  </span>
                </button>
              )}

              {/* Men */}
              {departmentCounts.men > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment('men')}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    selectedDepartment === 'men'
                      ? 'bg-[#B91C1C] text-white font-semibold shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  <span>Men</span>
                  <span className={`ml-1.5 text-[10px] font-mono ${selectedDepartment === 'men' ? 'text-white/85' : 'text-stone-400'}`}>
                    ({departmentCounts.men})
                  </span>
                </button>
              )}

              {/* Western Wear */}
              {departmentCounts['western-wear'] > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment('western-wear')}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    selectedDepartment === 'western-wear'
                      ? 'bg-[#B91C1C] text-white font-semibold shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  <span>Western</span>
                  <span className={`ml-1.5 text-[10px] font-mono ${selectedDepartment === 'western-wear' ? 'text-white/85' : 'text-stone-400'}`}>
                    ({departmentCounts['western-wear']})
                  </span>
                </button>
              )}

              {/* Kids */}
              {departmentCounts.kids > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment('kids')}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    selectedDepartment === 'kids'
                      ? 'bg-[#B91C1C] text-white font-semibold shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  <span>Kids</span>
                  <span className={`ml-1.5 text-[10px] font-mono ${selectedDepartment === 'kids' ? 'text-white/85' : 'text-stone-400'}`}>
                    ({departmentCounts.kids})
                  </span>
                </button>
              )}

              {/* Other / Accessories */}
              {departmentCounts.other > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment('other')}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    selectedDepartment === 'other'
                      ? 'bg-[#B91C1C] text-white font-semibold shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  <span>Accessories</span>
                  <span className={`ml-1.5 text-[10px] font-mono ${selectedDepartment === 'other' ? 'text-white/85' : 'text-stone-400'}`}>
                    ({departmentCounts.other})
                  </span>
                </button>
              )}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex items-center gap-2.5 shrink-0">
              {/* Quick Search */}
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="Filter arrivals..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-800 placeholder-stone-400 focus:outline-none focus:border-[#B91C1C]"
                />
              </div>

              {/* Sort Dropdown */}
              <div className="relative shrink-0">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="appearance-none pl-7 pr-8 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-800 font-medium cursor-pointer focus:outline-none focus:border-[#B91C1C]"
                >
                  <option value="newest">Newest First</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
                <ArrowUpDown className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* 4. MAIN NEW ARRIVALS PRODUCT GRID */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        
        {/* Results Count Banner */}
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#B91C1C]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-700">
              Showing {displayedProducts.length} of {allNewArrivalProducts.length} New Arrival Products
            </span>
          </div>

          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-[11px] text-[#B91C1C] hover:underline cursor-pointer"
            >
              Clear search filter
            </button>
          )}
        </div>

        {/* Empty State */}
        {displayedProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-stone-200 p-8 max-w-xl mx-auto shadow-2xs">
            <Layers className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h3 className="font-serif text-xl font-bold text-stone-800">
              No New Arrivals Found
            </h3>
            <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-md mx-auto">
              No products matched your active filters. Try resetting the department or clearing your search term.
            </p>
            <div className="flex items-center justify-center gap-3 mt-5">
              <button
                onClick={() => {
                  setSelectedDepartment('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2 bg-[#B91C1C] text-white rounded-lg text-xs font-semibold uppercase tracking-wider shadow-xs cursor-pointer hover:bg-[#7F1D1D]"
              >
                View All New Arrivals
              </button>
            </div>
          </div>
        ) : (
          /* Responsive Product Grid */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-5">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>

      {/* 5. BOTTOM NAVIGATION PROMPT */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 text-center">
        <div className="bg-[#F5EFE6] rounded-2xl border border-stone-200/80 p-6 sm:p-8 max-w-2xl mx-auto">
          <h3 className="font-serif text-lg sm:text-xl font-bold text-[#211C1D]">
            Looking for More Styles?
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 mt-1 mb-4 font-sans">
            Explore our complete catalog with search, price filters, and size options.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              onClick={() => {
                navigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-2.5 bg-white border border-stone-300 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C] rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Back to Home
            </button>
            <button
              onClick={() => {
                navigate('shop');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
            >
              Browse Full Catalog
            </button>
          </div>
        </div>
      </div>

    </div>
  );
};
