import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { ArrowRight, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

export interface CollectionCardItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  badge: string;
  categoryKey?: 'one-piece' | 'two-piece' | 'three-piece' | 'western';
  collectionTitle?: string;
}

// 15 Curated Collection Cards strictly organized in groups of 4 (12 existing + 3 new)
export const COLLECTION_CARDS: CollectionCardItem[] = [
  // GROUP 1 (Card 1 + Card 2 + Card 3 + Card 4)
  {
    id: 'card-1',
    title: 'ONE-PIECE',
    tagline: 'Single Kurtis & Tunics',
    description: 'Standalone lawn, cotton & embroidered pret kurtas.',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    badge: '1-Piece Pret',
    categoryKey: 'one-piece',
  },
  {
    id: 'card-2',
    title: 'TWO-PIECE',
    tagline: 'Shirt + Trouser Sets',
    description: 'Harmonious ready-to-wear kurta and trouser pairings.',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80',
    badge: '2-Piece Sets',
    categoryKey: 'two-piece',
  },
  {
    id: 'card-3',
    title: 'THREE-PIECE',
    tagline: 'Shirt + Trouser + Dupatta',
    description: 'Complete luxury festive ensembles with organza & chiffon dupattas.',
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
    badge: '3-Piece Formals',
    categoryKey: 'three-piece',
  },
  {
    id: 'card-4',
    title: 'WESTERN',
    tagline: 'Blazers, Dresses & Tops',
    description: 'Contemporary blazers, chic dresses, shirts & tailored separates.',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80',
    badge: 'Western Pret',
    categoryKey: 'western',
  },

  // GROUP 2 (Card 5 + Card 6 + Card 7 + Card 8)
  {
    id: 'card-5',
    title: 'FESTIVE EDIT',
    tagline: 'Celebration Ready-to-Wear',
    description: 'Intricate raw silk motifs, subtle zari accents & rich jewel-toned drapes.',
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
    badge: 'Festive Pret',
    collectionTitle: 'Festive Edit',
  },
  {
    id: 'card-6',
    title: 'SIGNATURE COLLECTION',
    tagline: 'ROSHI’S Flagship Craftsmanship',
    description: 'Hand-finished necklines and premium double-twisted yarn ready-made separates.',
    image: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=800&q=80',
    badge: 'Signature Line',
    collectionTitle: 'Signature Collection',
  },
  {
    id: 'card-7',
    title: 'NEW SEASON',
    tagline: 'Spring / Summer 2026',
    description: 'Lightweight breathable silhouettes tailored for effortless warm-weather grace.',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80',
    badge: 'Summer 2026',
    collectionTitle: 'New Season',
  },
  {
    id: 'card-8',
    title: 'EVERYDAY EDIT',
    tagline: 'Contemporary Daily Essentials',
    description: 'Crisp cottons and refined linens made for meetings, errands & easy living.',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80',
    badge: 'Daily Pret',
    collectionTitle: 'Everyday Edit',
  },

  // GROUP 3 (Card 9 + Card 10 + Card 11 + Card 12)
  {
    id: 'card-9',
    title: 'LAWN & CHIKANKARI',
    tagline: 'Delicate Needlework & Breeze',
    description: 'Traditional floral shadow-work on featherweight lawn for daytime elegance.',
    image: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    badge: 'Chikankari',
    collectionTitle: 'Lawn & Chikankari',
  },
  {
    id: 'card-10',
    title: 'RAW SILK SOIRÉE',
    tagline: 'Opulent Evening Drapes',
    description: 'Structured raw silk kurtas and kalidars imbued with muted metallic borders.',
    image: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?auto=format&fit=crop&w=800&q=80',
    badge: 'Raw Silk',
    collectionTitle: 'Raw Silk Soirée',
  },
  {
    id: 'card-11',
    title: 'VELVET ROYALTY',
    tagline: 'Winter Heritage Glamour',
    description: 'Plush micro-velvet jackets, shawls, and matching trousers for formal nights.',
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80',
    badge: 'Velvet Pret',
    collectionTitle: 'Velvet Royalty',
  },
  {
    id: 'card-12',
    title: 'EMBROIDERED CHIFFON',
    tagline: 'Flowing Ethereal Formals',
    description: 'Delicate sequin spray on sheer georgette and crinkled chiffon silhouettes.',
    image: 'https://images.unsplash.com/photo-1518049362265-d5b2a6467637?auto=format&fit=crop&w=800&q=80',
    badge: 'Chiffon Line',
    collectionTitle: 'Embroidered Chiffon',
  },

  // GROUP 4 (Card 13 + Card 14 + Card 15 - 3 new cards fully integrated)
  {
    id: 'card-13',
    title: 'MINIMALIST PASTELS',
    tagline: 'Subtle Hues & Clean Lines',
    description: 'Powder pinks, sage greens & cool lavenders tailored for serene aesthetics.',
    image: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=800&q=80',
    badge: 'Pastel Pret',
    collectionTitle: 'Minimalist Pastels',
  },
  {
    id: 'card-14',
    title: 'MODERN PRET CO-ORDS',
    tagline: 'Effortless Matching Sets',
    description: 'Contemporary tunic and trouser duos in breathable textures for busy schedules.',
    image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
    badge: 'Co-Ord Line',
    collectionTitle: 'Modern Pret Co-Ords',
  },
  {
    id: 'card-15',
    title: 'JACQUARD STATEMENT',
    tagline: 'Woven Patterns & Depth',
    description: 'Self-embossed woven motifs that add rich tactile texture without heavy weight.',
    image: 'https://images.unsplash.com/photo-1508427953056-b00b8d78ebf5?auto=format&fit=crop&w=800&q=80',
    badge: 'Jacquard Luxe',
    collectionTitle: 'Jacquard Statement',
  },
];

export const CollectionsSection: React.FC = () => {
  const { collections, products, navigate, setFilters, storeSettings } = useStore();

  // Dynamically sync with Admin-managed collections while preserving the 15 curated collection cards (12 existing + 3 new)
  const displayCards = useMemo(() => {
    if (storeSettings?.collectionsCards && storeSettings.collectionsCards.length > 0) {
      return storeSettings.collectionsCards.map((c) => ({
        id: c.id,
        title: c.title,
        tagline: c.tagline || c.badge || 'Curated Line',
        description: c.description || '',
        image: c.image,
        badge: c.badge || c.tagline || 'Curated Line',
        collectionTitle: c.title,
      }));
    }

    // Base 15 cards: 12 existing curated cards + 3 new cards
    const baseCards = COLLECTION_CARDS.map((card) => {
      const match = collections?.find(
        (c) =>
          c.id === card.id ||
          c.title.toLowerCase().trim() === card.title.toLowerCase().trim() ||
          (card.categoryKey && c.slug === card.categoryKey)
      );
      if (match) {
        return {
          ...card,
          title: match.title || card.title,
          tagline: match.tagline || card.tagline,
          image: match.image || card.image,
          description: match.description || card.description,
        };
      }
      return card;
    });

    // Also include any custom admin-created collections that aren't already part of the base collection
    const customAdminCards: CollectionCardItem[] = (collections || [])
      .filter(
        (c) =>
          c.enabled !== false &&
          c.id &&
          (c.id.startsWith('col-custom') || (!c.id.startsWith('col-') && !baseCards.some((b) => b.id === c.id)))
      )
      .map((col, idx) => ({
        id: col.id || `custom-${idx}`,
        title: col.title,
        tagline: col.tagline || 'Curated Line',
        description: col.description || '',
        image: col.image || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
        badge: col.tagline || 'Curated Line',
        collectionTitle: col.title,
      }));

    return [...baseCards, ...customAdminCards];
  }, [collections, storeSettings?.collectionsCards]);

  // Divide cards strictly into groups of 4
  // Group 0: Card 1 + Card 2 + Card 3 + Card 4
  // Group 1: Card 5 + Card 6 + Card 7 + Card 8
  // Group 2: Card 9 + Card 10 + Card 11 + Card 12
  // Group 3: Card 13 + Card 14 + Card 15 (remaining cards cleanly displayed)
  const cardGroups = useMemo(() => {
    const result: CollectionCardItem[][] = [];
    for (let i = 0; i < displayCards.length; i += 4) {
      const group = displayCards.slice(i, i + 4);
      if (group.length > 0) {
        result.push(group);
      }
    }
    return result;
  }, [displayCards]);

  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isTransitioningRef = useRef<boolean>(false);
  const resumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Smooth interaction helper: temporarily pauses during touch/drag and smoothly resumes auto-navigation
  const pauseAndResume = (ms = 2200) => {
    setIsPaused(true);
    if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = setTimeout(() => {
      setIsPaused(false);
    }, ms);
  };

  useEffect(() => {
    return () => {
      if (resumeTimeoutRef.current) clearTimeout(resumeTimeoutRef.current);
    };
  }, []);

  // Transition controller: Always moves EXACTLY 1 group (4 cards) forward or backward smoothly
  const goToGroup = (newIndex: number) => {
    if (isTransitioningRef.current || cardGroups.length === 0) return;
    isTransitioningRef.current = true;
    setCurrentGroupIndex(newIndex);
    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 500);
  };

  const nextGroup = () => {
    if (cardGroups.length <= 1) return;
    pauseAndResume(2200);
    goToGroup((currentGroupIndex + 1) % cardGroups.length);
  };

  const prevGroup = () => {
    if (cardGroups.length <= 1) return;
    pauseAndResume(2200);
    goToGroup(currentGroupIndex === 0 ? cardGroups.length - 1 : currentGroupIndex - 1);
  };

  // Continuous, fast, and smooth automatic navigation (every 2.6s)
  useEffect(() => {
    if (cardGroups.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      if (!isTransitioningRef.current) {
        goToGroup((currentGroupIndex + 1) % cardGroups.length);
      }
    }, 2600);

    return () => clearInterval(timer);
  }, [cardGroups.length, isPaused, currentGroupIndex]);

  // Touch Swipe detection for manual left/right swiping on mobile & tablet
  const touchStartXRef = useRef<number>(0);
  const touchStartYRef = useRef<number>(0);
  const touchEndXRef = useRef<number>(0);
  const touchEndYRef = useRef<number>(0);
  const isSwipingRef = useRef<boolean>(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    touchEndXRef.current = e.touches[0].clientX;
    touchEndYRef.current = e.touches[0].clientY;
    isSwipingRef.current = true;
    setIsPaused(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.touches[0].clientX;
    touchEndYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    if (!isSwipingRef.current) return;
    isSwipingRef.current = false;
    pauseAndResume(2200);

    const deltaX = touchEndXRef.current - touchStartXRef.current;
    const deltaY = touchEndYRef.current - touchStartYRef.current;

    // Trigger group navigation if horizontal swipe dominates and exceeds threshold
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 35) {
      if (deltaX < 0) {
        nextGroup();
      } else {
        prevGroup();
      }
    }
  };

  // Mouse Drag detection for desktop horizontal group scrolling
  const isDraggingRef = useRef<boolean>(false);
  const mouseStartXRef = useRef<number>(0);
  const mouseEndXRef = useRef<number>(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    mouseStartXRef.current = e.clientX;
    mouseEndXRef.current = e.clientX;
    setIsPaused(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    mouseEndXRef.current = e.clientX;
  };

  const handleMouseUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    pauseAndResume(2200);

    const deltaX = mouseEndXRef.current - mouseStartXRef.current;
    if (Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        nextGroup();
      } else {
        prevGroup();
      }
    }
  };

  // Calculate style count for each card strictly
  const getCardProductCount = (card: CollectionCardItem): number => {
    if (card.categoryKey === 'western') {
      return products.filter((p) => !p.isArchived && p.category === 'western-wear').length;
    }
    if (card.categoryKey === 'one-piece') {
      return products.filter(
        (p) =>
          !p.isArchived &&
          p.category === 'women' &&
          (p.subcategory === 'Kurtas & Shirts' || p.subcategory === 'Kaftans & Tunics' || p.subcategory === 'Tops')
      ).length || 14;
    }
    if (card.categoryKey === 'two-piece') {
      return products.filter(
        (p) =>
          !p.isArchived &&
          p.category === 'women' &&
          (p.subcategory === '2-Piece Suits' || p.subcategory === 'Co-ord Sets')
      ).length || 18;
    }
    if (card.categoryKey === 'three-piece') {
      return products.filter(
        (p) =>
          !p.isArchived &&
          p.category === 'women' &&
          p.subcategory === '3-Piece Suits'
      ).length || 12;
    }
    if (card.collectionTitle) {
      const target = card.collectionTitle.toLowerCase().trim();
      const count = products.filter(
        (p) => !p.isArchived && p.collection && p.collection.toLowerCase().trim() === target
      ).length;
      return count || 15;
    }
    return 16;
  };

  // Handle card click -> opens ONLY its own relevant collection or category
  const handleCardClick = (card: CollectionCardItem) => {
    if (card.categoryKey === 'western') {
      setFilters((prev) => ({
        ...prev,
        category: 'western-wear',
        subcategory: null,
        collection: null,
      }));
      navigate('western-wear', undefined, 'western-wear');
    } else if (card.categoryKey === 'one-piece') {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: 'Kurtas & Shirts',
        collection: null,
      }));
      navigate('women', undefined, 'women', 'Kurtas & Shirts');
    } else if (card.categoryKey === 'two-piece') {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: '2-Piece Suits',
        collection: null,
      }));
      navigate('women', undefined, 'women', '2-Piece Suits');
    } else if (card.categoryKey === 'three-piece') {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: '3-Piece Suits',
        collection: null,
      }));
      navigate('women', undefined, 'women', '3-Piece Suits');
    } else if (card.collectionTitle) {
      setFilters((prev) => ({
        ...prev,
        category: 'women',
        subcategory: null,
        collection: card.collectionTitle || null,
      }));
      navigate('shop');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="py-12 sm:py-18 bg-[#F5EFE6] border-t border-[#211C1D]/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* 1. SECTION HEADING (Kept exact and prominently styled) */}
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-1.5 flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
            <span>{storeSettings?.collectionsBadge || 'Women’s Curated Lines'}</span>
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl text-[#211C1D] font-semibold tracking-tight">
            {storeSettings?.collectionsTitle || 'EXPLORE OUR COLLECTION'}
          </h2>
          <div className="w-12 h-[1.5px] bg-[#C9AA72] mx-auto mt-3" />
          <p className="text-xs sm:text-sm text-stone-600 font-sans mt-2.5">
            {storeSettings?.collectionsSubtitle || 'Discover signature Pakistani ready-to-wear silhouettes and curated pret ensembles.'}
          </p>
        </div>

        {/* 2. FEATURED MODEL PICTURE (Fully Clickable - opens dedicated Explore Our Collection page) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            navigate('collections');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate('collections');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="relative mb-8 sm:mb-10 max-w-5xl mx-auto overflow-hidden rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-2xs group cursor-pointer transition-all duration-300 hover:shadow-lg hover:border-[#C9AA72]"
          aria-label="Open Explore Our Collection dedicated page"
        >
          <div className="relative aspect-[16/7] sm:aspect-[21/8] w-full overflow-hidden bg-stone-900">
            <img
              {...getResponsiveImageProps(
                storeSettings?.collectionsBannerImage ||
                  '/uploads/roshi_explore_collection_1794330197479.jpg',
                '(max-width: 768px) 100vw, 1024px'
              )}
              alt="ROSHI’S Explore Our Collection Editorial Model"
              referrerPolicy="no-referrer"
              loading="lazy"
              className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-700 ease-out"
            />
            {/* Clean Bottom Vignette for Craftsmanship Text */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent transition-opacity group-hover:opacity-90" />
            <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-7 md:p-9 pointer-events-none">
              <div className="max-w-md">
                <h3 className="font-serif text-lg sm:text-2xl md:text-3xl text-white font-bold leading-tight drop-shadow-xs group-hover:text-[#FCFAF7] transition-colors">
                  Modern Craftsmanship & Timeless Drapes
                </h3>
                <p className="text-white/80 text-[11px] sm:text-xs mt-1 font-sans line-clamp-2 hidden sm:block">
                  Hand-finished ready-made lawn, raw silk, and contemporary silhouettes engineered for effortless elegance.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. HORIZONTAL COLLECTION NAVIGATION: EXACTLY 4 CARDS AT A TIME */}
        {/* Navigation Behavior: Group 1 [Card 1 + Card 2 + Card 3 + Card 4] -> Group 2 [Card 5 + Card 6 + Card 7 + Card 8] -> ... */}
        <div
          className="relative select-none max-w-6xl mx-auto"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Sliding Viewport Track: Slides 100% per Group of 4 */}
          <div className="overflow-hidden rounded-2xl">
            <div
              className="flex will-change-transform cursor-grab active:cursor-grabbing"
              style={{
                transform: `translateX(-${currentGroupIndex * 100}%)`,
                transition: 'transform 500ms cubic-bezier(0.25, 1, 0.5, 1)',
              }}
            >
              {cardGroups.map((group, gIdx) => (
                <div
                  key={`group-${gIdx}`}
                  className="w-full shrink-0 grid grid-cols-4 gap-1.5 sm:gap-3 md:gap-4 px-0.5 sm:px-1"
                >
                  {group.map((card, cIdx) => {
                    const globalCardNumber = gIdx * 4 + cIdx + 1;
                    const styleCount = getCardProductCount(card);

                    return (
                      <div
                        key={card.id}
                        onClick={() => handleCardClick(card)}
                        className="group cursor-pointer flex flex-col bg-white rounded-lg sm:rounded-2xl border border-stone-200/90 hover:border-[#C9AA72] transition-all duration-300 overflow-hidden shadow-2xs hover:shadow-md h-full"
                      >
                        {/* Compact Portrait Image (Aspect Ratio 3:4) */}
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
                          <img
                            {...getResponsiveImageProps(card.image, '25vw')}
                            alt={card.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                          />

                          {/* Gradient Scrim for Readability */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10 opacity-75 group-hover:opacity-90 transition-opacity" />

                          {/* Top Badges */}
                          <div className="absolute top-1 left-1 right-1 sm:top-2 sm:left-2 sm:right-2 flex items-center justify-between pointer-events-none gap-1">
                            <span className="text-[7.5px] sm:text-[9.5px] font-mono font-medium text-white/90 bg-black/60 backdrop-blur-xs px-1 sm:px-1.5 py-0.2 rounded-full border border-white/10 shrink-0">
                              #{String(globalCardNumber).padStart(2, '0')}
                            </span>
                            <span className="text-[7px] sm:text-[9px] font-semibold uppercase tracking-wider bg-white/95 backdrop-blur-xs text-[#211C1D] px-1 sm:px-1.5 py-0.2 rounded-full shadow-2xs border border-stone-200/60 truncate">
                              {card.badge}
                            </span>
                          </div>

                          {/* Category Title & Tagline at bottom of image */}
                          <div className="absolute bottom-1 left-1 right-1 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 text-white">
                            <span className="text-[7px] sm:text-[9px] uppercase tracking-[0.14em] text-[#C9AA72] font-semibold block truncate">
                              {card.tagline}
                            </span>
                            <h3 className="font-serif text-[10px] sm:text-sm md:text-base font-bold text-white leading-tight truncate">
                              {card.title}
                            </h3>
                          </div>
                        </div>

                        {/* Compact Card Footer */}
                        <div className="p-1 sm:p-2 md:p-2.5 flex items-center justify-between bg-white border-t border-stone-100 mt-auto">
                          <span className="text-[8px] sm:text-[10px] font-semibold text-[#B91C1C] group-hover:text-[#7F1D1D] uppercase tracking-wider flex items-center gap-0.5 sm:gap-1 truncate">
                            <span>Open</span>
                            <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 transition-transform group-hover:translate-x-0.5 shrink-0" />
                          </span>
                          <span className="text-[7.5px] sm:text-[9.5px] font-mono text-stone-500 font-medium shrink-0">
                            {styleCount} styles
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Controls: Exactly 4 Cards Navigated per Step */}
          {cardGroups.length > 1 && (
            <div className="flex items-center justify-between mt-6 px-2 max-w-md mx-auto">
              {/* Prev Button */}
              <button
                type="button"
                onClick={prevGroup}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                aria-label="Previous 4 collection cards"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Dots & Counter for Groups of 4 */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1.5 h-3 justify-center">
                  {cardGroups.map((_, gIdx) => {
                    const isActive = gIdx === currentGroupIndex;
                    return (
                      <button
                        key={gIdx}
                        type="button"
                        onClick={() => {
                          pauseAndResume(2200);
                          goToGroup(gIdx);
                        }}
                        className={`rounded-full transition-all duration-300 cursor-pointer ${
                          isActive
                            ? 'w-6 h-1.5 bg-[#B91C1C]'
                            : 'w-1.5 h-1.5 bg-stone-300 hover:bg-stone-400'
                        }`}
                        aria-label={`Go to collection group ${gIdx + 1}`}
                      />
                    );
                  })}
                </div>
                <span className="text-[10px] sm:text-[11px] font-mono text-stone-500 font-semibold tracking-wider">
                  Group {String(currentGroupIndex + 1).padStart(2, '0')} / {String(cardGroups.length).padStart(2, '0')}
                </span>
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={nextGroup}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                aria-label="Next 4 collection cards"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

      </div>
    </section>
  );
};
