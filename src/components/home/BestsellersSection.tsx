import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import { ArrowRight, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

export const BestsellersSection: React.FC = () => {
  const { products, navigate, womenCategoryVisuals, storeSettings } = useStore();

  // All active bestsellers dynamically retrieved from Admin Panel with no arbitrary limits
  const activeBestsellers = useMemo(() => {
    if (storeSettings?.bestsellersCards && storeSettings.bestsellersCards.length > 0) {
      return storeSettings.bestsellersCards.map((c) => ({
        id: c.id,
        name: c.title,
        price: c.price ?? 4200,
        originalPrice: c.originalPrice,
        images: [c.image],
        badge: c.badge || 'BESTSELLER',
        subcategory: c.tagline || 'Best Seller',
        category: 'women' as const,
        description: c.description || '',
        isArchived: false,
        featured: true,
        bestseller: true,
      } as unknown as Product));
    }

    const rawList = products.filter(
      (p) => !p.isArchived && p.bestseller === true
    );

    // If catalog has very few explicitly flagged items, fallback to top-rated unarchived products
    if (rawList.length === 0) {
      return products.filter((p) => !p.isArchived);
    }
    return rawList;
  }, [products, storeSettings?.bestsellersCards]);

  // Main Editorial Banner Image (dynamically customizable from Admin Panel or high-res editorial)
  const bannerImage =
    storeSettings?.bestsellersBannerImage ||
    womenCategoryVisuals?.['bestsellers']?.image ||
    '/uploads/roshi_bestseller_main_1794330217896.jpg';

  // Divide active bestsellers strictly into groups of 4
  // Group 0: Card 1 + Card 2 + Card 3 + Card 4
  // Group 1: Card 5 + Card 6 + Card 7 + Card 8
  // Group 2: Card 9 + Card 10 + Card 11 + Card 12 ...
  const bestsellerGroups = useMemo(() => {
    const result: Product[][] = [];
    for (let i = 0; i < activeBestsellers.length; i += 4) {
      const group = activeBestsellers.slice(i, i + 4);
      if (group.length > 0) {
        result.push(group);
      }
    }
    return result;
  }, [activeBestsellers]);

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
    if (isTransitioningRef.current || bestsellerGroups.length === 0) return;
    isTransitioningRef.current = true;
    setCurrentGroupIndex(newIndex);
    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 500);
  };

  const nextGroup = () => {
    if (bestsellerGroups.length <= 1) return;
    pauseAndResume(2200);
    goToGroup((currentGroupIndex + 1) % bestsellerGroups.length);
  };

  const prevGroup = () => {
    if (bestsellerGroups.length <= 1) return;
    pauseAndResume(2200);
    goToGroup(
      currentGroupIndex === 0 ? bestsellerGroups.length - 1 : currentGroupIndex - 1
    );
  };

  // Continuous, fast, and smooth automatic navigation (every 2.6s)
  useEffect(() => {
    if (bestsellerGroups.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      if (!isTransitioningRef.current) {
        goToGroup((currentGroupIndex + 1) % bestsellerGroups.length);
      }
    }, 2600);

    return () => clearInterval(timer);
  }, [bestsellerGroups.length, isPaused, currentGroupIndex]);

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

  return (
    <section className="py-12 sm:py-18 bg-[#F5EFE6] border-t border-[#211C1D]/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* 1. SECTION HEADING (Consistent with Explore Our Collection & New Arrivals) */}
        <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-1.5 flex items-center justify-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-[#C9AA72] fill-current" />
            <span>{storeSettings?.bestsellersBadge || 'Customer Favorites'}</span>
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl text-[#211C1D] font-semibold tracking-tight">
            {storeSettings?.bestsellersTitle || 'BESTSELLERS'}
          </h2>
          <div className="w-12 h-[1.5px] bg-[#C9AA72] mx-auto mt-3" />
          <p className="text-xs sm:text-sm text-stone-600 font-sans mt-2.5">
            {storeSettings?.bestsellersSubtitle || 'Loved by our customers. Most-coveted designs and timeless essentials.'}
          </p>
        </div>

        {/* 2. FEATURED GRAPHICAL / MODEL PICTURE (Fully Clickable - opens dedicated Best Seller page) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => {
            navigate('bestsellers');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate('bestsellers');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          className="relative mb-8 sm:mb-10 max-w-5xl mx-auto overflow-hidden rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-2xs group cursor-pointer transition-all duration-300 hover:shadow-lg hover:border-[#C9AA72]"
          aria-label="Open Best Sellers dedicated page"
        >
          <div className="relative aspect-[16/7] sm:aspect-[21/8] w-full overflow-hidden bg-stone-900">
            <img
              {...getResponsiveImageProps(bannerImage, '(max-width: 768px) 100vw, 1024px')}
              alt="ROSHI’S Best Sellers Editorial Campaign"
              referrerPolicy="no-referrer"
              loading="lazy"
              className="w-full h-full object-cover object-center group-hover:scale-103 transition-transform duration-700 ease-out"
            />
            {/* Clean Bottom Vignette for Signature Craft Text */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent transition-opacity group-hover:opacity-90" />
            <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-7 md:p-9 pointer-events-none">
              <div className="max-w-md">
                <h3 className="font-serif text-lg sm:text-2xl md:text-3xl text-white font-bold leading-tight drop-shadow-xs group-hover:text-[#FCFAF7] transition-colors">
                  Signature Craftsmanship & Timeless Drapes
                </h3>
                <p className="text-white/80 text-[11px] sm:text-xs mt-1 font-sans line-clamp-2 hidden sm:block">
                  Tried, tested, and treasured. Pieces that earn rave reviews for exemplary stitching, pure textiles, and flattering fits.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. HORIZONTAL BEST SELLERS NAVIGATION: EXACTLY 4 CARDS AT A TIME */}
        {/* Navigation Behavior: Group 1 [Card 1 + 2 + 3 + 4] -> Group 2 [Card 5 + 6 + 7 + 8] -> ... */}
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
              {bestsellerGroups.map((group, gIdx) => (
                <div
                  key={`group-${gIdx}`}
                  className="w-full shrink-0 grid grid-cols-4 gap-1.5 sm:gap-3 md:gap-4 px-0.5 sm:px-1"
                >
                  {group.map((product, cIdx) => {
                    const globalCardNumber = gIdx * 4 + cIdx + 1;
                    const productImage =
                      product.images?.[0] ||
                      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80';
                    const tagLabel = product.badge || 'BESTSELLER';
                    const subcategoryLabel =
                      product.subcategory || product.category?.toUpperCase() || 'Pret';

                    return (
                      <div
                        key={product.id}
                        onClick={() => {
                          navigate('product-detail', product.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="group cursor-pointer flex flex-col bg-white rounded-lg sm:rounded-2xl border border-stone-200/90 hover:border-[#C9AA72] transition-all duration-300 overflow-hidden shadow-2xs hover:shadow-md h-full"
                      >
                        {/* Compact Portrait Image (Aspect Ratio 3:4) */}
                        <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
                          <img
                            {...getResponsiveImageProps(productImage, '25vw')}
                            alt={product.name}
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
                              {tagLabel}
                            </span>
                          </div>

                          {/* Product Title & Subcategory at bottom of image */}
                          <div className="absolute bottom-1 left-1 right-1 sm:bottom-2.5 sm:left-2.5 sm:right-2.5 text-white">
                            <span className="text-[7px] sm:text-[9px] uppercase tracking-[0.14em] text-[#C9AA72] font-semibold block truncate">
                              {subcategoryLabel}
                            </span>
                            <h3 className="font-serif text-[10px] sm:text-sm md:text-base font-bold text-white leading-tight truncate">
                              {product.name}
                            </h3>
                          </div>
                        </div>

                        {/* Compact Card Footer */}
                        <div className="p-1 sm:p-2 md:p-2.5 flex items-center justify-between bg-white border-t border-stone-100 mt-auto">
                          <div className="flex items-baseline gap-1 truncate">
                            <span className="text-[8px] sm:text-xs font-serif font-bold text-[#211C1D]">
                              Rs. {(product.salePrice || product.price).toLocaleString()}
                            </span>
                            {product.salePrice && product.salePrice < product.price && (
                              <span className="text-[7px] sm:text-[9.5px] text-stone-400 line-through">
                                Rs. {product.price.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <span className="text-[8px] sm:text-[10px] font-semibold text-[#B91C1C] group-hover:text-[#7F1D1D] uppercase tracking-wider flex items-center gap-0.5 sm:gap-1 shrink-0">
                            <span>View</span>
                            <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3 transition-transform group-hover:translate-x-0.5 shrink-0" />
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
          {bestsellerGroups.length > 1 && (
            <div className="flex items-center justify-between mt-6 px-2 max-w-md mx-auto">
              {/* Prev Button */}
              <button
                type="button"
                onClick={prevGroup}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                aria-label="Previous 4 bestsellers"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Dots & Counter for Groups of 4 */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1.5 h-3 justify-center">
                  {bestsellerGroups.map((_, gIdx) => {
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
                        aria-label={`Go to bestsellers group ${gIdx + 1}`}
                      />
                    );
                  })}
                </div>
                <span className="text-[10px] sm:text-[11px] font-mono text-stone-500 font-semibold tracking-wider">
                  Group {String(currentGroupIndex + 1).padStart(2, '0')} / {String(bestsellerGroups.length).padStart(2, '0')}
                </span>
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={nextGroup}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                aria-label="Next 4 bestsellers"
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
