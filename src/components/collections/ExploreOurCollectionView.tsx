import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from '../common/ProductCard';
import { Product, CollectionItem } from '../../types';
import {
  Sparkles,
  ArrowRight,
  ChevronRight,
  Layers,
  ArrowLeft,
  Filter,
} from 'lucide-react';

export const ExploreOurCollectionView: React.FC = () => {
  const { collections, products, navigate, setFilters } = useStore();
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | 'all'>('all');

  // Filter only enabled collections managed via Admin Panel, sorted by order
  const activeCollections = useMemo(() => {
    return (collections || [])
      .filter((c) => c.enabled !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [collections]);

  // Strict product matching for each collection
  // ISOLATION: Strictly NO Men, Kids, Hair Care, or Accessories
  const getProductsForCollection = (col: CollectionItem): Product[] => {
    const slug = (col.slug || '').toLowerCase().trim();
    const title = (col.title || '').toLowerCase().trim();

    return products.filter((p) => {
      if (p.isArchived) return false;

      // 1. Strict Exclusion of unrelated categories
      if (
        p.category === 'men' ||
        p.category === 'kids' ||
        p.category === 'herbal-oil' ||
        p.category === 'accessories' ||
        p.gender === 'men'
      ) {
        return false;
      }

      const sub = (p.subcategory || '').toLowerCase();
      const name = p.name.toLowerCase();
      const tags = (p.tags || []).map((t) => t.toLowerCase());

      // 2. Specific matching for core women's categories
      if (slug === 'one-piece' || title === 'one-piece' || title === '1-piece') {
        if (p.category !== 'women') return false;
        if (sub.includes('innerwear') || sub.includes('bottom') || sub.includes('trousers') || sub.includes('jeans')) return false;
        return (
          sub === 'kurtas & shirts' ||
          sub === 'kaftans & tunics' ||
          sub === 'tops' ||
          sub.includes('1-piece') ||
          sub.includes('one-piece') ||
          tags.includes('1-piece') ||
          tags.includes('one-piece') ||
          tags.includes('kurti') ||
          tags.includes('kurta') ||
          name.includes('1-piece') ||
          name.includes('one piece') ||
          name.includes('kurti') ||
          name.includes('kurta') ||
          name.includes('tunic') ||
          name.includes('shirt')
        );
      }

      if (slug === 'two-piece' || title === 'two-piece' || title === '2-piece') {
        if (p.category !== 'women') return false;
        return (
          sub === '2-piece suits' ||
          sub === 'two-piece' ||
          sub === 'co-ord sets' ||
          sub.includes('2-piece') ||
          sub.includes('two-piece') ||
          sub.includes('co-ord') ||
          tags.includes('2-piece') ||
          tags.includes('two-piece') ||
          tags.includes('co-ord') ||
          name.includes('2-piece') ||
          name.includes('two piece') ||
          name.includes('co-ord')
        );
      }

      if (slug === 'three-piece' || title === 'three-piece' || title === '3-piece') {
        if (p.category !== 'women') return false;
        return (
          sub === '3-piece suits' ||
          sub === 'three-piece' ||
          sub.includes('3-piece') ||
          sub.includes('three-piece') ||
          tags.includes('3-piece') ||
          tags.includes('three-piece') ||
          name.includes('3-piece') ||
          name.includes('three piece')
        );
      }

      if (slug === 'western' || title === 'western' || slug === 'western-wear' || title === 'western wear') {
        if (p.category === 'western-wear') return true;
        if (p.category === 'women') {
          return (
            sub.includes('blazer') ||
            sub.includes('jumpsuit') ||
            sub === 'dresses' ||
            tags.includes('western') ||
            tags.includes('blazer') ||
            name.includes('blazer') ||
            name.includes('dress')
          );
        }
        return false;
      }

      // 3. Named collection matching (e.g. Festive Edit, Signature Collection, Lawn & Chikankari)
      const pCol = (p.collection || '').toLowerCase().trim();
      if (pCol && (pCol === title || pCol === slug)) {
        return true;
      }

      if (tags.includes(slug) || tags.includes(title)) {
        return true;
      }

      // Partial name match as fallback for curated lines
      if (title.length > 4 && name.includes(title)) {
        return true;
      }

      return false;
    });
  };

  // Pre-calculate products for each active collection
  const collectionsWithProducts = useMemo(() => {
    return activeCollections.map((col) => {
      const items = getProductsForCollection(col);
      return {
        collection: col,
        products: items,
      };
    });
  }, [activeCollections, products]);

  // Total items across all Explore Our Collection sections
  const totalAssignedStyles = useMemo(() => {
    const idSet = new Set<string>();
    collectionsWithProducts.forEach((cp) => {
      cp.products.forEach((p) => idSet.add(p.id));
    });
    return idSet.size;
  }, [collectionsWithProducts]);

  // Navigate to specific collection in catalog
  const handleOpenCollectionCategory = (col: CollectionItem) => {
    const slug = (col.slug || '').toLowerCase().trim();
    const title = (col.title || '').toLowerCase().trim();

    if (slug === 'western' || title === 'western' || slug === 'western-wear') {
      setFilters((prev) => ({
        ...prev,
        category: 'western-wear',
        subcategory: null,
        collection: null,
      }));
      navigate('western-wear', undefined, 'western-wear');
    } else if (slug === 'one-piece' || title === 'one-piece' || title === '1-piece') {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: 'Kurtas & Shirts',
        collection: null,
      }));
      navigate('women', undefined, 'women', 'Kurtas & Shirts');
    } else if (slug === 'two-piece' || title === 'two-piece' || title === '2-piece') {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: '2-Piece Suits',
        collection: null,
      }));
      navigate('women', undefined, 'women', '2-Piece Suits');
    } else if (slug === 'three-piece' || title === 'three-piece' || title === '3-piece') {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: '3-Piece Suits',
        collection: null,
      }));
      navigate('women', undefined, 'women', '3-Piece Suits');
    } else {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: null,
        collection: col.title,
      }));
      navigate('shop');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtered view if user selected a single tab
  const displayedSections = useMemo(() => {
    if (selectedCollectionId === 'all') {
      return collectionsWithProducts;
    }
    return collectionsWithProducts.filter((cp) => cp.collection.id === selectedCollectionId);
  }, [collectionsWithProducts, selectedCollectionId]);

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-20">
      
      {/* 1. BREADCRUMBS & TOP NAV */}
      <div className="bg-[#F5EFE6] border-b border-[#211C1D]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
            <nav className="flex items-center gap-1.5 text-stone-600 font-sans" aria-label="Breadcrumb">
              <button
                onClick={() => navigate('home')}
                className="hover:text-[#B91C1C] transition-colors cursor-pointer flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Home</span>
              </button>
              <ChevronRight className="w-3 h-3 text-stone-400" />
              <span className="text-[#B91C1C] font-semibold tracking-wide">
                Explore Our Collection
              </span>
            </nav>

            <span className="text-[11px] font-mono text-stone-500 bg-white/70 px-2.5 py-0.5 rounded-full border border-stone-200/60">
              {activeCollections.length} Active Lines · {totalAssignedStyles} Curated Styles
            </span>
          </div>
        </div>
      </div>

      {/* 2. EDITORIAL HERO BANNER FOR THE DEDICATED PAGE */}
      <div className="relative bg-gradient-to-b from-[#F5EFE6] to-[#FCFAF7] py-8 sm:py-14 border-b border-[#211C1D]/10 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-[#C9AA72]/60 rounded-full mb-3 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#B91C1C]" />
              <span className="text-[10.5px] uppercase tracking-[0.22em] text-[#B91C1C] font-semibold">
                ROSHI’S Complete Curated Lines
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl text-[#211C1D] font-bold tracking-tight">
              EXPLORE OUR COLLECTION
            </h1>

            <div className="w-16 h-[2px] bg-[#C9AA72] mx-auto my-3.5" />

            <p className="text-stone-600 text-xs sm:text-sm font-sans max-w-2xl mx-auto leading-relaxed">
              Every curated line from our signature ready-to-wear catalog in one dedicated view. Browse each collection below, explore distinctive fabrics, and discover contemporary Pakistani fashion made for effortless living.
            </p>
          </div>
        </div>
      </div>

      {/* 3. QUICK COLLECTION SELECTOR TABS */}
      <div className="sticky top-[110px] sm:top-[120px] z-30 bg-[#FCFAF7]/95 backdrop-blur-md border-b border-[#211C1D]/10 py-3 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-1">
            <div className="flex items-center gap-1 text-[11px] uppercase tracking-wider font-semibold text-stone-500 mr-1 shrink-0 hidden md:flex">
              <Filter className="w-3.5 h-3.5 text-[#B91C1C]" />
              <span>Filter Line:</span>
            </div>

            {/* All Collections Tab */}
            <button
              type="button"
              onClick={() => setSelectedCollectionId('all')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                selectedCollectionId === 'all'
                  ? 'bg-[#B91C1C] text-white shadow-xs'
                  : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
              }`}
            >
              <span>All Collections</span>
              <span className={`ml-1.5 text-[10px] font-mono ${selectedCollectionId === 'all' ? 'text-white/85' : 'text-stone-400'}`}>
                ({totalAssignedStyles})
              </span>
            </button>

            {/* Individual Collection Tabs */}
            {collectionsWithProducts.map(({ collection: col, products: pList }) => {
              const isSelected = selectedCollectionId === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedCollectionId(col.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#B91C1C] text-white font-semibold shadow-xs'
                      : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  <span>{col.title}</span>
                  <span className={`ml-1.5 text-[10px] font-mono ${isSelected ? 'text-white/85' : 'text-stone-400'}`}>
                    ({pList.length})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. MAIN COLLECTIONS CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        {displayedSections.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-stone-200 p-8">
            <Layers className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h3 className="font-serif text-xl font-bold text-stone-800">
              No Collections Found
            </h3>
            <p className="text-xs sm:text-sm text-stone-500 mt-1 max-w-md mx-auto">
              No products are currently assigned to this collection. Check back shortly for our new seasonal drops.
            </p>
            <button
              onClick={() => setSelectedCollectionId('all')}
              className="mt-4 px-5 py-2 bg-[#B91C1C] text-white rounded-lg text-xs font-semibold uppercase tracking-wider"
            >
              View All Collections
            </button>
          </div>
        ) : (
          <div className="space-y-12 sm:space-y-16">
            {displayedSections.map(({ collection: col, products: pList }, idx) => (
              <section
                key={col.id}
                id={`collection-${col.id}`}
                className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-2xs p-4 sm:p-6 md:p-8 overflow-hidden transition-shadow hover:shadow-md"
              >
                {/* Collection Header Banner / Card */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-stone-100">
                  <div className="flex items-center gap-4">
                    {/* Thumbnail Image */}
                    <div className="relative w-16 h-20 sm:w-20 sm:h-24 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 shadow-2xs">
                      <img
                        src={col.image}
                        alt={col.title}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                      <div className="absolute top-1 left-1 bg-black/70 text-white text-[9px] font-mono px-1.5 py-0.2 rounded-xs">
                        0{idx + 1}
                      </div>
                    </div>

                    {/* Title & Tagline */}
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#B91C1C] font-bold">
                          {col.tagline || 'Curated Line'}
                        </span>
                        <span className="text-[9.5px] font-mono bg-[#F5EFE6] text-[#211C1D] px-2 py-0.5 rounded-full border border-[#C9AA72]/40 font-medium">
                          {pList.length} Styles
                        </span>
                      </div>
                      <h2 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-[#211C1D] tracking-tight mt-0.5">
                        {col.title}
                      </h2>
                      {col.description && (
                        <p className="text-xs sm:text-sm text-stone-500 font-sans mt-1 max-w-2xl line-clamp-2">
                          {col.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Open Dedicated Category Action Button */}
                  <button
                    onClick={() => handleOpenCollectionCategory(col)}
                    className="self-start md:self-center shrink-0 inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5EFE6] hover:bg-[#B91C1C] text-[#211C1D] hover:text-white rounded-xl text-xs font-semibold uppercase tracking-wider border border-[#C9AA72]/50 hover:border-[#B91C1C] transition-all cursor-pointer shadow-2xs group"
                  >
                    <span>Open {col.title} Catalog</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#B91C1C] group-hover:text-white transition-transform group-hover:translate-x-1" />
                  </button>
                </div>

                {/* Products Grid for this specific collection */}
                <div className="pt-6">
                  {pList.length === 0 ? (
                    <div className="text-center py-8 text-stone-400 text-xs font-sans">
                      New styles arriving soon for this curated collection.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4 md:gap-5">
                      {pList.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  )}
                </div>
              </section>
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
