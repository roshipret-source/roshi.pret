import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Droplets,
  CheckCircle,
  ArrowRight,
  ShieldCheck,
  Star,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Tag,
} from 'lucide-react';
import { HerbalEssenceSlide } from '../../types';
import { getEffectiveProductSizeVariants } from '../../utils/hairCareSizes';

export const HerbalEssenceSection: React.FC = () => {
  const { products, navigate, addToCart, herbalEssenceSettings } = useStore();

  const oilProduct =
    products.find((p) => p.category === 'herbal-oil' && !p.isArchived) ||
    products.find((p) => p.id === 'prod-oil-01') ||
    products[0];

  const addOilOrOpenDetail = (targetRoute: 'checkout' | 'cart') => {
    if (!oilProduct) {
      navigate(targetRoute as any);
      return;
    }
    const variants = getEffectiveProductSizeVariants(oilProduct);
    if (variants.length > 1) {
      navigate('product-detail', oilProduct.id);
      return;
    }
    addToCart(
      oilProduct,
      variants[0]?.size || 'Standard',
      oilProduct.colors?.[0]?.name || 'Golden Amber Herbal Extract',
      1
    );
    navigate(targetRoute as any);
  };

  const goToHairCareMainPage = () => {
    navigate('herbal-oil', undefined, 'herbal-oil');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuyNow = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const link = herbalEssenceSettings?.secondaryButtonLink || 'checkout';
    if (link === 'checkout' || link === 'cart') {
      addOilOrOpenDetail(link);
    } else if (link === 'product-detail') {
      if (oilProduct) {
        navigate('product-detail', oilProduct.id);
      } else {
        navigate('shop');
      }
    } else {
      navigate(link as any);
    }
  };

  const handleShopNow = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const link = herbalEssenceSettings?.primaryButtonLink || 'herbal-oil';
    if (!link || link === 'product-detail' || link === 'herbal-oil' || link === 'hair-care' || link === 'haircare') {
      goToHairCareMainPage();
    } else if (link === 'checkout' || link === 'cart') {
      addOilOrOpenDetail(link);
    } else {
      navigate(link as any);
    }
  };

  const keyBenefits =
    herbalEssenceSettings?.benefits && herbalEssenceSettings.benefits.length > 0
      ? herbalEssenceSettings.benefits
      : [
          {
            title: 'Active Hair Growth Stimulation',
            desc: 'Formulated with organic Rosemary & Bhringraj extracts that penetrate hair follicles to awaken dormant roots.',
          },
          {
            title: 'Hair Fall & Breakage Defense',
            desc: 'Strengthens keratin bonds with Black Seed (Kalonji) and Amla, visibly reducing hair fall within 14 days.',
          },
          {
            title: 'Deep Scalp Therapy & Anti-Dandruff',
            desc: 'Soothes dry, itchy scalps, restores natural moisture barrier, and eliminates flake build-up.',
          },
          {
            title: 'Silky Frizz Control & Mirror Shine',
            desc: 'Infused with Sweet Almond and Pure Argan oils for feather-light, non-sticky hydration and split-end repair.',
          },
        ];

  const hasTopContent =
    (herbalEssenceSettings?.showHeading && herbalEssenceSettings?.heading) ||
    (herbalEssenceSettings?.showSubheading && herbalEssenceSettings?.subheading) ||
    (herbalEssenceSettings?.showDescription && herbalEssenceSettings?.description);

  // Default multi-slide advertisement promotions for Herbal Essence Oil
  const defaultSlides: HerbalEssenceSlide[] = useMemo(
    () => [
      {
        id: 'slide-01',
        imageUrl:
          herbalEssenceSettings?.imageUrl ||
          'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=1200&q=80',
        title: 'Pure Rosemary & Bhringraj Elixir',
        badge: herbalEssenceSettings?.imageBadge || '100% Cold-Pressed',
        highlight: herbalEssenceSettings?.offerBadge || 'Save PKR 400',
        description: 'Active root awakening formula with pure Kalonji and rosemary botanicals.',
        rating: herbalEssenceSettings?.rating || '4.95 / 5',
        reviewsCount: herbalEssenceSettings?.reviewsCount || '(42 reviews)',
        price: herbalEssenceSettings?.price || 2450,
        tag: 'Best Seller Drop',
      },
      {
        id: 'slide-02',
        imageUrl:
          'https://images.unsplash.com/photo-1617897903246-719242758050?auto=format&fit=crop&w=1200&q=80',
        title: 'Hair Fall & Breakage Defense',
        badge: 'Visible Results in 14 Days',
        highlight: 'Special Bundle Offer',
        description: 'Rich in organic Amla & Sweet Almond oils to fortify strand strength.',
        rating: '4.98 / 5',
        reviewsCount: '(68 reviews)',
        price: herbalEssenceSettings?.price || 2450,
        tag: 'Customer Favorite',
      },
      {
        id: 'slide-03',
        imageUrl:
          'https://images.unsplash.com/photo-1608248597359-57776495f5be?auto=format&fit=crop&w=1200&q=80',
        title: 'Scalp Therapy & Mirror Shine',
        badge: 'Zero Chemicals · Paraben Free',
        highlight: 'Limited Time Promo',
        description: 'Feather-light nourishment that restores luster and eliminates dry flakes.',
        rating: '4.92 / 5',
        reviewsCount: '(35 reviews)',
        price: herbalEssenceSettings?.price || 2450,
        tag: 'Exclusive Promo',
      },
      {
        id: 'slide-04',
        imageUrl:
          'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80',
        title: 'Family Hair Care Edition (200ml)',
        badge: 'Value Pack Bonus',
        highlight: 'Flat 20% Off',
        description: 'Generous 200ml luxury amber bottle designed for the entire household.',
        rating: '5.0 / 5',
        reviewsCount: '(51 reviews)',
        price: 4200,
        tag: 'Value Edition',
      },
    ],
    [
      herbalEssenceSettings?.imageUrl,
      herbalEssenceSettings?.imageBadge,
      herbalEssenceSettings?.offerBadge,
      herbalEssenceSettings?.rating,
      herbalEssenceSettings?.reviewsCount,
      herbalEssenceSettings?.price,
    ]
  );

  const slides: HerbalEssenceSlide[] = useMemo(() => {
    if (herbalEssenceSettings?.slides && herbalEssenceSettings.slides.length > 0) {
      return herbalEssenceSettings.slides;
    }
    return defaultSlides;
  }, [herbalEssenceSettings?.slides, defaultSlides]);

  // Carousel State & Timing (Matching Best Seller carousel structure)
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isTransitioningRef = useRef<boolean>(false);

  // Transition lock with smooth 650ms cubic-bezier transition
  const goToSlide = (newIndex: number) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    setCurrentSlideIndex(newIndex);
    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 650);
  };

  const nextSlide = () => {
    goToSlide((currentSlideIndex + 1) % slides.length);
  };

  const prevSlide = () => {
    goToSlide(currentSlideIndex === 0 ? slides.length - 1 : currentSlideIndex - 1);
  };

  // Touch Swipe detection for manual left/right swiping on mobile & tablet
  const touchStartXRef = useRef<number>(0);
  const touchStartYRef = useRef<number>(0);
  const touchEndXRef = useRef<number>(0);
  const touchEndYRef = useRef<number>(0);
  const isSwipingRef = useRef<boolean>(false);

  // Mouse Drag detection for desktop horizontal scrolling
  const isDraggingRef = useRef<boolean>(false);
  const mouseStartXRef = useRef<number>(0);
  const mouseStartYRef = useRef<number>(0);
  const mouseEndXRef = useRef<number>(0);
  const mouseEndYRef = useRef<number>(0);
  const didSwipeOrDragRef = useRef<boolean>(false);

  const handleHairCareCardClick = () => {
    if (didSwipeOrDragRef.current) {
      didSwipeOrDragRef.current = false;
      return;
    }
    goToHairCareMainPage();
  };

  // Automatic right-to-left carousel navigation: slides every 4.0 seconds, continuously looping
  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      if (
        !isTransitioningRef.current &&
        !isSwipingRef.current &&
        !isDraggingRef.current
      ) {
        goToSlide((currentSlideIndex + 1) % slides.length);
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [slides.length, currentSlideIndex, isPaused]);

  const handleTouchStart = (e: React.TouchEvent) => {
    didSwipeOrDragRef.current = false;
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
    if (
      Math.abs(touchEndXRef.current - touchStartXRef.current) > 10 ||
      Math.abs(touchEndYRef.current - touchStartYRef.current) > 10
    ) {
      didSwipeOrDragRef.current = true;
    }
  };

  const handleTouchEnd = () => {
    if (!isSwipingRef.current) return;
    isSwipingRef.current = false;
    setIsPaused(false);

    const deltaX = touchEndXRef.current - touchStartXRef.current;
    const deltaY = touchEndYRef.current - touchStartYRef.current;

    // Trigger swipe if horizontal movement dominates and exceeds threshold
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 35) {
      didSwipeOrDragRef.current = true;
      if (deltaX < 0) {
        // Swiped left -> advance forward right-to-left
        nextSlide();
      } else {
        // Swiped right -> move back
        prevSlide();
      }
    }

    setTimeout(() => {
      didSwipeOrDragRef.current = false;
    }, 120);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    didSwipeOrDragRef.current = false;
    isDraggingRef.current = true;
    mouseStartXRef.current = e.clientX;
    mouseStartYRef.current = e.clientY;
    mouseEndXRef.current = e.clientX;
    mouseEndYRef.current = e.clientY;
    setIsPaused(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    mouseEndXRef.current = e.clientX;
    mouseEndYRef.current = e.clientY;
    if (
      Math.abs(e.clientX - mouseStartXRef.current) > 10 ||
      Math.abs(e.clientY - mouseStartYRef.current) > 10
    ) {
      didSwipeOrDragRef.current = true;
    }
  };

  const handleMouseUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsPaused(false);

    const deltaX = mouseEndXRef.current - mouseStartXRef.current;
    if (Math.abs(deltaX) > 40) {
      didSwipeOrDragRef.current = true;
      if (deltaX < 0) {
        nextSlide();
      } else {
        prevSlide();
      }
    }

    setTimeout(() => {
      didSwipeOrDragRef.current = false;
    }, 80);
  };

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-gradient-to-b from-[#FCFAF7] via-[#F5EFE6]/70 to-[#FCFAF7] border-b border-[#211C1D]/10 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* 1. SEPARATE TEXT SECTION ABOVE THE CAROUSEL */}
        {hasTopContent && (
          <div
            onClick={goToHairCareMainPage}
            className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 cursor-pointer"
          >
            {herbalEssenceSettings?.showSubheading && herbalEssenceSettings?.subheading && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-full mb-3 shadow-xs">
                <Droplets className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#B91C1C] font-semibold">
                  {herbalEssenceSettings.subheading}
                </span>
              </div>
            )}

            {/* Heading Control */}
            {herbalEssenceSettings?.showHeading && herbalEssenceSettings?.heading && (
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal text-[#211C1D] tracking-tight">
                {herbalEssenceSettings.heading}
              </h2>
            )}

            {herbalEssenceSettings?.showHeading && herbalEssenceSettings?.heading && (
              <div className="w-12 h-[1.5px] bg-[#C9AA72] mx-auto my-3" />
            )}

            {/* Description Control */}
            {herbalEssenceSettings?.showDescription && herbalEssenceSettings?.description && (
              <p className="font-sans text-xs sm:text-sm text-stone-600 leading-relaxed max-w-xl mx-auto">
                {herbalEssenceSettings.description}
              </p>
            )}
          </div>
        )}

        {/* Main Content Card */}
        <div
          onClick={handleHairCareCardClick}
          className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 shadow-md overflow-hidden cursor-pointer"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center p-6 sm:p-8 lg:p-12">

            {/* 2. HERBAL ESSENCE MULTI-SLIDE ADVERTISEMENT CAROUSEL (Replaces single image/rating block) */}
            <div className="lg:col-span-6 w-full flex flex-col items-center">
              <div
                className="relative select-none w-full max-w-md"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => {
                  isDraggingRef.current = false;
                  setIsPaused(false);
                }}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
              >
                {/* Sliding Track Viewport matching Best Seller structure */}
                <div className="overflow-hidden rounded-xl sm:rounded-2xl border border-[#C9AA72]/40 shadow-md bg-[#F5EFE6]">
                  <div
                    className="flex will-change-transform cursor-pointer active:cursor-grabbing"
                    style={{
                      transform: `translateX(-${currentSlideIndex * 100}%)`,
                      transition: 'transform 650ms cubic-bezier(0.25, 1, 0.5, 1)',
                    }}
                  >
                    {slides.map((slide, sIdx) => (
                      <div
                        key={slide.id || sIdx}
                        role="button"
                        tabIndex={0}
                        aria-label={slide.title ? `Explore Hair Care — ${slide.title}` : 'Explore Hair Care'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleHairCareCardClick();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            goToHairCareMainPage();
                          }
                        }}
                        className="w-full shrink-0 flex flex-col cursor-pointer"
                      >
                        {/* Slide Image or Video Box */}
                        <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#F5EFE6] group">
                          {slide.imageUrl && (slide.imageUrl.startsWith('data:video/') || /\.(mp4|webm|mov|mkv|avi|3gp|ogv)(\?.*)?$/i.test(slide.imageUrl)) ? (
                            <video
                              src={slide.imageUrl}
                              autoPlay
                              loop
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover object-center bg-black"
                            />
                          ) : (
                            <img
                              src={slide.imageUrl}
                              alt={slide.title || 'Herbal Essence Oil Advertisement'}
                              loading="eager"
                              className="w-full h-full object-cover object-center transform group-hover:scale-103 transition-transform duration-500 ease-out"
                            />
                          )}

                          {/* Promotional Badge on Slide */}
                          {slide.badge && (
                            <div className="absolute top-3 left-3 z-10">
                              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-emerald-800 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-full shadow-xs border border-emerald-200">
                                <Sparkles className="w-3 h-3 text-[#C9AA72]" />
                                <span>{slide.badge}</span>
                              </span>
                            </div>
                          )}

                          {/* Promotional Highlight on Slide */}
                          {slide.highlight && (
                            <div className="absolute top-3 right-3 z-10">
                              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-white bg-[#B91C1C]/90 backdrop-blur-xs px-2.5 py-1 rounded-full shadow-xs">
                                <Tag className="w-3 h-3 text-[#C9AA72]" />
                                <span>{slide.highlight}</span>
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Slide Details Bar below image (clean, no text overlaying product photo) */}
                        <div className="p-3.5 bg-stone-50/90 border-t border-stone-200/60 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B91C1C]">
                              {slide.tag || 'Official Herbal Oil Promotion'}
                            </span>
                            {slide.price && (
                              <span className="font-mono text-xs font-bold text-[#211C1D]">
                                PKR {typeof slide.price === 'number' ? slide.price.toLocaleString() : slide.price}
                              </span>
                            )}
                          </div>

                          <h3 className="font-serif text-sm font-semibold text-[#211C1D] line-clamp-1">
                            {slide.title}
                          </h3>

                          {slide.description && (
                            <p className="text-[11px] text-stone-500 font-sans line-clamp-2 leading-relaxed">
                              {slide.description}
                            </p>
                          )}

                          {/* Star Rating & Review count */}
                          <div className="flex items-center justify-between pt-1 text-xs text-stone-600">
                            <div className="flex items-center gap-1 text-[#C9AA72]">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} className="w-3 h-3 fill-current" />
                              ))}
                              <span className="text-[11px] font-mono text-[#211C1D] font-bold ml-1">
                                {slide.rating || '4.95 / 5'}
                              </span>
                              {slide.reviewsCount && (
                                <span className="text-stone-400 text-[10px]">
                                  {slide.reviewsCount}
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-mono font-medium text-stone-400">
                              Slide {sIdx + 1} of {slides.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Left/Right Navigation Controls, Dots & Counter (Matching Best Seller carousel) */}
                {slides.length > 1 && (
                  <div className="flex items-center justify-between mt-3 px-1">
                    {/* Prev Slide Button */}
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        prevSlide();
                      }}
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                      aria-label="Previous advertisement slide"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>

                    {/* Dots & Numeric Counter (Windowed for smooth 25+ slides) */}
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-1.5 h-3 justify-center">
                        {(() => {
                          const total = slides.length;
                          const windowSize = 7;
                          let startIdx = 0;
                          if (total > windowSize) {
                            const half = Math.floor(windowSize / 2);
                            if (currentSlideIndex <= half) {
                              startIdx = 0;
                            } else if (currentSlideIndex >= total - half) {
                              startIdx = total - windowSize;
                            } else {
                              startIdx = currentSlideIndex - half;
                            }
                          }
                          const visibleIndices = Array.from(
                            { length: Math.min(windowSize, total) },
                            (_, i) => startIdx + i
                          );

                          return visibleIndices.map((dotIdx) => {
                            const isActive = dotIdx === currentSlideIndex;
                            const isEdge =
                              total > windowSize &&
                              (dotIdx === visibleIndices[0] ||
                                dotIdx === visibleIndices[visibleIndices.length - 1]);

                            return (
                              <button
                                key={dotIdx}
                                type="button"
                                onMouseDown={(e) => e.stopPropagation()}
                                onTouchStart={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  goToSlide(dotIdx);
                                }}
                                className={`rounded-full transition-all duration-300 cursor-pointer ${
                                  isActive
                                    ? 'w-5 h-1.5 bg-[#B91C1C]'
                                    : isEdge
                                    ? 'w-1 h-1 bg-stone-300'
                                    : 'w-1.5 h-1.5 bg-stone-300 hover:bg-stone-400'
                                }`}
                                aria-label={`Go to slide ${dotIdx + 1}`}
                              />
                            );
                          });
                        })()}
                      </div>
                      <span className="text-[10px] font-mono text-stone-400 font-semibold tracking-wider">
                        {String(currentSlideIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                      </span>
                    </div>

                    {/* Next Slide Button */}
                    <button
                      type="button"
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        nextSlide();
                      }}
                      className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                      aria-label="Next advertisement slide"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Product Key Benefits, Pricing & Action CTAs */}
            <div className="lg:col-span-6 space-y-6">

              {/* Key Benefits Grid */}
              {herbalEssenceSettings?.showBenefits && keyBenefits.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {keyBenefits.map((b, idx) => (
                    <div key={idx} className="p-3 bg-[#FCFAF7] border border-stone-200/80 rounded-xl space-y-1">
                      <div className="flex items-center gap-1.5 text-[#B91C1C]">
                        <CheckCircle className="w-3.5 h-3.5 shrink-0 text-[#B91C1C]" />
                        <h4 className="text-xs font-semibold text-[#211C1D] uppercase tracking-wide">
                          {b.title}
                        </h4>
                      </div>
                      <p className="text-[11px] text-stone-600 leading-relaxed font-sans pl-5">
                        {b.desc}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Pricing & Offer Callout */}
              {(herbalEssenceSettings?.showPrice || herbalEssenceSettings?.showOffer) && (
                <div className="pt-1 flex flex-wrap items-baseline gap-3">
                  {herbalEssenceSettings?.showPrice && (
                    <>
                      <span className="font-mono text-2xl font-bold text-[#B91C1C] tabular-nums">
                        PKR {typeof herbalEssenceSettings.price === 'number'
                          ? herbalEssenceSettings.price.toLocaleString()
                          : herbalEssenceSettings.price}
                      </span>
                      {herbalEssenceSettings.originalPrice && (
                        <span className="font-mono text-xs text-stone-400 line-through tabular-nums">
                          PKR {typeof herbalEssenceSettings.originalPrice === 'number'
                            ? herbalEssenceSettings.originalPrice.toLocaleString()
                            : herbalEssenceSettings.originalPrice}
                        </span>
                      )}
                    </>
                  )}

                  {herbalEssenceSettings?.showOffer &&
                    (herbalEssenceSettings.offerBadge || herbalEssenceSettings.offerText) && (
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {herbalEssenceSettings.offerBadge || herbalEssenceSettings.offerText}
                      </span>
                    )}
                </div>
              )}

              {/* Action CTAs */}
              {(herbalEssenceSettings?.showPrimaryButton ||
                herbalEssenceSettings?.showSecondaryButton ||
                (herbalEssenceSettings?.showGuarantee && herbalEssenceSettings?.guaranteeText)) && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  {herbalEssenceSettings?.showPrimaryButton && (
                    <button
                      type="button"
                      onClick={handleShopNow}
                      className="py-3 px-6 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.16em] font-semibold rounded-md flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                    >
                      <span>{herbalEssenceSettings.primaryButtonText || 'Shop Now'}</span>
                      <ArrowRight className="w-4 h-4 text-[#C9AA72]" />
                    </button>
                  )}

                  {herbalEssenceSettings?.showSecondaryButton && (
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="py-3 px-6 bg-[#211C1D] hover:bg-black text-white text-xs uppercase tracking-[0.16em] font-semibold rounded-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <span>{herbalEssenceSettings.secondaryButtonText || 'Instant Buy Now'}</span>
                    </button>
                  )}

                  {herbalEssenceSettings?.showGuarantee && herbalEssenceSettings?.guaranteeText && (
                    <div className="flex items-center gap-1.5 text-xs text-stone-500 font-sans sm:ml-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>{herbalEssenceSettings.guaranteeText}</span>
                    </div>
                  )}
                </div>
              )}

            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
