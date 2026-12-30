import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  ArrowRight,
  Sparkles,
  Tag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { HomepageTopBanner as HomepageTopBannerType } from '../../types';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

const LOGO_INTRO_SLIDE_ID = '__roshis_logo_intro__';
const LOGO_INTRO_SLIDE_DURATION_MS = 1500;
const PROMO_SLIDE_DURATION_MS = 2600;
const DEFAULT_ROSHIS_LOGO =
  '/uploads/1792342826329_5is5o_WhatsApp_Image_2026-09-30_at_8.jpeg';

const LOGO_INTRO_SLIDE: HomepageTopBannerType = {
  id: LOGO_INTRO_SLIDE_ID,
  order: 0,
  enabled: true,
  badgeText: '',
  title: 'ROSHI’S',
  description: '',
  offerHighlight: '',
  buttonText: '',
  buttonLink: '',
  imageUrl: '',
  showText: false,
  showButton: false,
};

export const HomepageTopBanner: React.FC = () => {
  const { homepageTopBanners, storeSettings, navigate } = useStore();
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  const brandLogoUrl = storeSettings?.customBrandLogoUrl || DEFAULT_ROSHIS_LOGO;

  useEffect(() => {
    setLogoImgFailed(false);
  }, [brandLogoUrl]);

  // Filter active banners considering enabled flag and optional scheduling dates
  const activeBanners = useMemo(() => {
    if (!homepageTopBanners || homepageTopBanners.length === 0) return [];

    const now = new Date();

    return homepageTopBanners
      .filter((b) => {
        if (!b.enabled) return false;

        // Check start date if specified
        if (b.startDate && b.startDate.trim()) {
          const start = new Date(b.startDate);
          if (!isNaN(start.getTime()) && now < start) {
            return false;
          }
        }

        // Check end date if specified
        if (b.endDate && b.endDate.trim()) {
          const end = new Date(b.endDate);
          if (!isNaN(end.getTime()) && now > end) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [homepageTopBanners]);

  // Insert the official Roshi's logo card as the first slide, keeping all existing promo slides in original order
  const baseSlides: HomepageTopBannerType[] = useMemo(() => {
    const promoSlides: HomepageTopBannerType[] =
      activeBanners.length > 0
        ? activeBanners
        : homepageTopBanners.length > 0
        ? homepageTopBanners
        : [
            {
              id: 'default-01',
              order: 1,
              enabled: true,
              badgeText: 'NEW DROP 2026',
              title: 'ROSHI’S READY TO WEAR',
              description: 'Explore contemporary luxury pret silhouettes and festive ensembles.',
              offerHighlight: 'FLAT 25% OFF',
              buttonText: 'SHOP THE COLLECTION',
              buttonLink: 'shop',
              imageUrl:
                'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
            },
          ];

    return [LOGO_INTRO_SLIDE, ...promoSlides];
  }, [activeBanners, homepageTopBanners]);

  // Support Display Order: Admin Order vs Random (while ensuring the logo card always plays first and all active ads show without skipping)
  const isRandomOrder = storeSettings.heroSliderDisplayOrder === 'random';

  // Shuffled playlist tracking so random cycles through ALL slides before repeating
  const [randomPlaylist, setRandomPlaylist] = useState<number[]>([]);
  const [playlistStep, setPlaylistStep] = useState(0);

  // Generate a non-repeating cycle of all slide indices with the logo intro card anchored first
  const generateNewShuffle = (length: number, lastIdx?: number) => {
    if (length <= 1) return [0];
    const promoIndices = Array.from({ length: length - 1 }, (_, i) => i + 1);
    // Fisher-Yates shuffle on promo slides only
    for (let i = promoIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [promoIndices[i], promoIndices[j]] = [promoIndices[j], promoIndices[i]];
    }
    // Prevent the first promo slide of the new cycle from repeating the last shown promo slide
    if (promoIndices.length > 1 && lastIdx !== undefined && promoIndices[0] === lastIdx) {
      [promoIndices[0], promoIndices[1]] = [promoIndices[1], promoIndices[0]];
    }
    return [0, ...promoIndices];
  };

  useEffect(() => {
    if (baseSlides.length > 0) {
      setRandomPlaylist(generateNewShuffle(baseSlides.length));
      setPlaylistStep(0);
    }
  }, [baseSlides.length, isRandomOrder]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Determine current active slide index based on Admin Order vs Random
  const activeSlideIndex = useMemo(() => {
    if (isRandomOrder && randomPlaylist.length === baseSlides.length) {
      return randomPlaylist[playlistStep] ?? 0;
    }
    return currentIndex % baseSlides.length;
  }, [isRandomOrder, randomPlaylist, playlistStep, currentIndex, baseSlides.length]);

  const currentSlide = baseSlides[activeSlideIndex] || baseSlides[0];
  const isLogoSlideActive = currentSlide.id === LOGO_INTRO_SLIDE_ID;

  // Automatic slide advance: 3s for the first logo intro card only; 2.6s for all other slides
  useEffect(() => {
    if (baseSlides.length <= 1 || isPaused) return;

    const delay = isLogoSlideActive
      ? LOGO_INTRO_SLIDE_DURATION_MS
      : PROMO_SLIDE_DURATION_MS;

    const timer = setTimeout(() => {
      if (isRandomOrder) {
        setPlaylistStep((prevStep) => {
          const nextStep = prevStep + 1;
          if (nextStep >= baseSlides.length) {
            // Completed one full cycle of all ads, generate new non-repeating shuffle
            const lastShown = randomPlaylist[prevStep];
            setRandomPlaylist(generateNewShuffle(baseSlides.length, lastShown));
            return 0;
          }
          return nextStep;
        });
      } else {
        setCurrentIndex((prev) => (prev + 1) % baseSlides.length);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [baseSlides.length, isPaused, isRandomOrder, randomPlaylist, activeSlideIndex, isLogoSlideActive]);

  const nextSlide = () => {
    if (isRandomOrder) {
      setPlaylistStep((prevStep) => {
        const nextStep = prevStep + 1;
        if (nextStep >= baseSlides.length) {
          const lastShown = randomPlaylist[prevStep];
          setRandomPlaylist(generateNewShuffle(baseSlides.length, lastShown));
          return 0;
        }
        return nextStep;
      });
    } else {
      setCurrentIndex((prev) => (prev + 1) % baseSlides.length);
    }
  };

  const prevSlide = () => {
    if (isRandomOrder) {
      setPlaylistStep((prevStep) =>
        prevStep === 0 ? baseSlides.length - 1 : prevStep - 1
      );
    } else {
      setCurrentIndex((prev) => (prev === 0 ? baseSlides.length - 1 : prev - 1));
    }
  };

  const goToSlide = (idx: number) => {
    if (isRandomOrder) {
      // Find where this idx is in the playlist or set directly
      const pos = randomPlaylist.indexOf(idx);
      if (pos !== -1) {
        setPlaylistStep(pos);
      } else {
        setCurrentIndex(idx);
      }
    } else {
      setCurrentIndex(idx);
    }
  };

  // Touch Swipe detection for manual left/right swiping on mobile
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
    setIsPaused(false);

    const deltaX = touchEndXRef.current - touchStartXRef.current;
    const deltaY = touchEndYRef.current - touchStartYRef.current;

    // Trigger swipe if horizontal movement exceeds 35px and dominates vertical movement
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 35) {
      if (deltaX < 0) {
        // Swiped left -> next slide
        nextSlide();
      } else {
        // Swiped right -> previous slide
        prevSlide();
      }
    }
  };

  const handleCtaClick = (buttonLink?: string) => {
    if (!buttonLink) {
      navigate('shop');
      return;
    }

    const lower = buttonLink.toLowerCase().trim();
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      window.location.href = buttonLink;
      return;
    }

    if (lower === 'herbal-oil') {
      navigate('herbal-oil', undefined, 'herbal-oil');
      return;
    }

    if (
      lower === 'shop' ||
      lower === 'women' ||
      lower === 'men' ||
      lower === 'kids' ||
      lower === 'western-wear' ||
      lower === 'accessories' ||
      lower === 'collections' ||
      lower === 'new-arrivals' ||
      lower === 'bestsellers' ||
      lower === 'cart' ||
      lower === 'checkout' ||
      lower === 'account' ||
      lower === 'order-tracking' ||
      lower === 'wishlist' ||
      lower === 'contact' ||
      lower === 'about'
    ) {
      navigate(lower as any);
      return;
    }

    // Direct product link if ID starts with prod- or matches a product
    if (lower.startsWith('prod-') || lower.startsWith('product/')) {
      const cleanId = buttonLink.replace(/^product\//, '');
      navigate('product-detail', cleanId);
      return;
    }

    if (lower.includes('western')) {
      navigate('western-wear');
    } else if (lower.includes('women')) {
      navigate('women');
    } else if (lower.includes('men')) {
      navigate('men');
    } else if (lower.includes('kid')) {
      navigate('kids');
    } else if (lower.includes('oil') || lower.includes('herbal') || lower.includes('hair')) {
      navigate('herbal-oil', undefined, 'herbal-oil');
    } else if (lower.includes('collection')) {
      navigate('collections');
    } else if (lower.includes('arrival')) {
      navigate('new-arrivals');
    } else if (lower.includes('best') || lower.includes('seller')) {
      navigate('bestsellers');
    } else {
      navigate('shop');
    }
  };

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MOBILE HOMEPAGE OPENING: FULL-SCREEN AUTO-SLIDING ADVERTISEMENT HERO   */}
      {/* Replaces ONLY the promotional section on mobile homepage                  */}
      {/* Automatically plays the Roshi's Logo intro card, then all active ads      */}
      {/* ========================================================================= */}
      <section
        aria-label="Mobile Advertisement Hero Slider"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`block md:hidden relative w-full h-[85vh] min-h-[560px] max-h-[820px] overflow-hidden select-none border-b border-[#211C1D]/10 transition-colors duration-700 ${
          isLogoSlideActive ? 'bg-[#F5EFE6] text-[#211C1D]' : 'bg-[#1B1516] text-[#FCFAF7]'
        }`}
      >
        {/* Slide 0: Official Roshi's Logo Intro Card + All Active Advertisement Slides */}
        {baseSlides.map((slide, idx) => {
          const isActive = idx === activeSlideIndex;
          const isLogoSlide = slide.id === LOGO_INTRO_SLIDE_ID;

          if (isLogoSlide) {
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 w-full h-full bg-[#F5EFE6] flex items-center justify-center p-8 transition-all duration-700 ease-in-out ${
                  isActive
                    ? 'opacity-100 scale-100 z-10 pointer-events-auto'
                    : 'opacity-0 scale-105 z-0 pointer-events-none'
                }`}
              >
                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#C9AA72] to-transparent opacity-80" />
                {!logoImgFailed ? (
                  <img
                    src={brandLogoUrl}
                    alt="ROSHI’S"
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setLogoImgFailed(true)}
                    className="w-[68vw] max-w-[300px] h-auto object-contain mix-blend-multiply"
                  />
                ) : (
                  <span className="font-serif font-bold tracking-[0.08em] text-[#211C1D] text-4xl">
                    ROSHI’S
                  </span>
                )}
              </div>
            );
          }

          return (
            <div
              key={slide.id || idx}
              className={`absolute inset-0 w-full h-full transition-all duration-700 ease-in-out ${
                isActive
                  ? 'opacity-100 scale-100 z-10 pointer-events-auto'
                  : 'opacity-0 scale-105 z-0 pointer-events-none'
              }`}
            >
              {/* Uploaded Advertisement Image */}
              {slide.imageUrl ? (
                <img
                  {...getResponsiveImageProps(slide.imageUrl, '100vw')}
                  alt={slide.title || `Advertisement Slide ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full bg-[#1B1516] flex flex-col items-center justify-center p-6 text-center">
                  <span className="text-xs uppercase tracking-widest text-[#C9AA72] mb-2 font-mono">
                    ADVERTISEMENT {idx + 1}
                  </span>
                  <h3 className="font-serif text-2xl text-white font-medium">
                    {slide.title || 'ROSHI’S READY TO WEAR'}
                  </h3>
                </div>
              )}

              {/* Scrim Overlays for Cinematic Contrast and Typography Legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/30 pointer-events-none" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent pointer-events-none" />
              <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#C9AA72] to-transparent opacity-80" />

              {/* Slide Content: Heading & Details synchronized with image */}
              {slide.showText !== false && (
                <div
                  className={`absolute inset-0 p-6 sm:p-8 flex flex-col text-white z-20 pointer-events-none ${
                    slide.textPosition === 'top'
                      ? 'justify-start pt-16 pb-6'
                      : slide.textPosition === 'center'
                      ? 'justify-center py-10'
                      : 'justify-end pb-16 pt-6'
                  }`}
                >
                  <div
                    className={`flex flex-col max-w-md pointer-events-auto ${
                      slide.textAlign === 'center'
                        ? 'text-center items-center mx-auto'
                        : slide.textAlign === 'right'
                        ? 'text-right items-end ml-auto'
                        : 'text-left items-start'
                    }`}
                  >
                    {/* Optional Badge / Promo Tagline */}
                    {(slide.badgeText || slide.promoMessage) && (
                      <div className="mb-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-[#C9AA72]/20 border border-[#C9AA72]/60 text-[#C9AA72] rounded-full text-[10px] font-semibold tracking-[0.2em] uppercase backdrop-blur-md">
                          <Sparkles className="w-3 h-3 text-[#C9AA72]" />
                          <span>{slide.promoMessage || slide.badgeText}</span>
                        </span>
                      </div>
                    )}

                    {/* Offer Highlight Tag */}
                    {(slide.offerHighlight || slide.discountPercentage || slide.discountAmount) &&
                      slide.offerType !== 'none' && (
                        <div className="mb-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-[#B91C1C] text-white rounded-full text-[10px] font-bold tracking-wider uppercase shadow-md">
                            <Tag className="w-3 h-3" />
                            <span>
                              {slide.offerHighlight ||
                                (slide.discountPercentage ? `${slide.discountPercentage} OFF` : '') ||
                                slide.discountAmount ||
                                'SPECIAL OFFER'}
                            </span>
                          </span>
                        </div>
                      )}

                    {/* Subheading */}
                    {slide.subheading && (
                      <span className="text-xs uppercase tracking-widest text-[#C9AA72] font-semibold mb-1 block">
                        {slide.subheading}
                      </span>
                    )}

                    {/* Synchronized Main Heading */}
                    {slide.title && (
                      <h1
                        className={`font-serif font-semibold tracking-tight text-white leading-tight drop-shadow-md mb-2 ${
                          slide.headingSize === 'small' || slide.textSize === 'small'
                            ? 'text-xl sm:text-2xl'
                            : slide.headingSize === 'large' || slide.textSize === 'large'
                            ? 'text-3xl sm:text-5xl'
                            : 'text-2xl sm:text-3xl'
                        }`}
                      >
                        {slide.title}
                      </h1>
                    )}

                    {/* Description / Subtext */}
                    {slide.description && (
                      <p
                        className={`font-sans text-stone-200/90 leading-relaxed max-w-sm line-clamp-2 mb-4 ${
                          slide.textSize === 'small'
                            ? 'text-[11px]'
                            : slide.textSize === 'large'
                            ? 'text-sm sm:text-base'
                            : 'text-xs sm:text-sm'
                        }`}
                      >
                        {slide.description}
                      </p>
                    )}

                    {/* Optional Button / Link */}
                    {slide.showButton !== false && Boolean(slide.buttonText && slide.buttonText.trim()) && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleCtaClick(slide.buttonLink)}
                          className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#B91C1C] hover:bg-[#7F1D1D] active:bg-[#601515] text-white text-xs font-semibold tracking-[0.16em] uppercase rounded-xs shadow-xl transition-all border border-white/20 cursor-pointer active:scale-95"
                        >
                          <span>{slide.buttonText}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#C9AA72]" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Side Manual Arrows on Mobile */}
        {baseSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              className={`absolute left-3 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full backdrop-blur-xs transition-colors cursor-pointer ${
                isLogoSlideActive
                  ? 'bg-[#211C1D]/10 hover:bg-[#211C1D]/20 text-[#211C1D]/75 border border-[#211C1D]/15'
                  : 'bg-black/45 hover:bg-black/75 text-white/90 active:text-white border border-white/20'
              }`}
              aria-label="Previous advertisement"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              className={`absolute right-3 top-1/2 -translate-y-1/2 z-30 p-2.5 rounded-full backdrop-blur-xs transition-colors cursor-pointer ${
                isLogoSlideActive
                  ? 'bg-[#211C1D]/10 hover:bg-[#211C1D]/20 text-[#211C1D]/75 border border-[#211C1D]/15'
                  : 'bg-black/45 hover:bg-black/75 text-white/90 active:text-white border border-white/20'
              }`}
              aria-label="Next advertisement"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Bottom Pagination Dots & Live Counter Indicator */}
        {baseSlides.length > 1 && (
          <div className="absolute bottom-4 inset-x-0 z-30 px-6 flex items-center justify-between pointer-events-none">
            {/* Slide Pagination Bars/Dots (Windowed for up to 25+ banners) */}
            <div className="flex items-center gap-1.5 pointer-events-auto h-3">
              {(() => {
                const total = baseSlides.length;
                const windowSize = 7;
                let startIdx = 0;
                if (total > windowSize) {
                  const half = Math.floor(windowSize / 2);
                  if (activeSlideIndex <= half) {
                    startIdx = 0;
                  } else if (activeSlideIndex >= total - half) {
                    startIdx = total - windowSize;
                  } else {
                    startIdx = activeSlideIndex - half;
                  }
                }
                const visibleIndices = Array.from(
                  { length: Math.min(windowSize, total) },
                  (_, i) => startIdx + i
                );

                return visibleIndices.map((idx) => {
                  const isActive = idx === activeSlideIndex;
                  const isEdge =
                    total > windowSize &&
                    (idx === visibleIndices[0] ||
                      idx === visibleIndices[visibleIndices.length - 1]);

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      className={`transition-all duration-300 rounded-full cursor-pointer ${
                        isActive
                          ? 'w-6 h-1.5 bg-[#C9AA72] shadow-sm'
                          : isEdge
                          ? isLogoSlideActive
                            ? 'w-1 h-1 bg-[#211C1D]/25'
                            : 'w-1 h-1 bg-white/40'
                          : isLogoSlideActive
                          ? 'w-1.5 h-1.5 bg-[#211C1D]/30 hover:bg-[#211C1D]/55'
                          : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/80'
                      }`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  );
                });
              })()}
            </div>

            {/* Slide Counter: e.g. 01 / 08 */}
            <div className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-md rounded-full border border-white/20 text-[10px] font-mono font-bold text-[#C9AA72]">
              <span>{activeSlideIndex + 1 < 10 ? `0${activeSlideIndex + 1}` : activeSlideIndex + 1}</span>
              <span className="text-stone-400">/</span>
              <span className="text-stone-300">
                {baseSlides.length < 10 ? `0${baseSlides.length}` : baseSlides.length}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW: UNCHANGED TOP PROMOTIONAL ANNOUNCEMENT BANNER           */}
      {/* Preserves the approved desktop layout and functionality                   */}
      {/* ========================================================================= */}
      <section
        aria-label="Promotional Announcement"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className={`hidden md:block relative w-full overflow-hidden border-b border-[#C9AA72]/30 transition-colors duration-500 shadow-md group ${
          isLogoSlideActive ? 'bg-[#F5EFE6] text-[#211C1D]' : 'bg-[#1B1516] text-[#FCFAF7]'
        }`}
      >
        {/* Background Banner Image with Luxury Vignette & Dark Tint */}
        {!isLogoSlideActive && currentSlide.imageUrl && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <img
              key={currentSlide.imageUrl}
              {...getResponsiveImageProps(currentSlide.imageUrl, '100vw')}
              alt={currentSlide.title || 'Promotional Banner'}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transform scale-105 filter brightness-75 contrast-105 transition-transform duration-700 ease-out"
            />
            {/* Multi-layered gradient overlay ensuring high text readability */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#1B1516]/95 via-[#1B1516]/80 to-[#1B1516]/90 sm:from-[#1B1516]/90 sm:via-[#1B1516]/70 sm:to-[#1B1516]/85" />
            <div className="absolute inset-0 bg-radial from-transparent via-[#1B1516]/30 to-[#1B1516]/70" />
          </div>
        )}

        {/* Subtle Luxury Pattern / Gold Border Accents */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#C9AA72] to-transparent opacity-60" />
        <div className="absolute bottom-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9AA72]/40 to-transparent" />

        {/* Main Banner Content */}
        {isLogoSlideActive ? (
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-10 min-h-[188px] lg:min-h-[208px] flex items-center justify-center">
            {!logoImgFailed ? (
              <img
                src={brandLogoUrl}
                alt="ROSHI’S"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                onError={() => setLogoImgFailed(true)}
                className="h-28 lg:h-32 w-auto max-w-[340px] object-contain mix-blend-multiply transition-opacity duration-500"
              />
            ) : (
              <span className="font-serif font-bold tracking-[0.08em] text-[#211C1D] text-4xl lg:text-5xl">
                ROSHI’S
              </span>
            )}
          </div>
        ) : (
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 md:py-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10">
              {/* Left: Text, Badges & Promotional Offer */}
              <div className="flex-1 text-center md:text-left space-y-2.5 sm:space-y-3">
                {/* Top Category / Tagline Pill */}
                <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap">
                  {currentSlide.badgeText && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 bg-[#C9AA72]/20 border border-[#C9AA72]/50 text-[#C9AA72] rounded-full text-[10px] sm:text-xs font-semibold tracking-[0.2em] uppercase backdrop-blur-xs">
                      <Sparkles className="w-3 h-3 text-[#C9AA72]" />
                      <span>{currentSlide.badgeText}</span>
                    </span>
                  )}

                  {/* Special Sale / Offer Message Highlight Badge */}
                  {currentSlide.offerHighlight && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 sm:py-1 bg-[#B91C1C] text-white rounded-full text-[10px] sm:text-xs font-bold tracking-wider uppercase shadow-xs">
                      <Tag className="w-3 h-3" />
                      <span>{currentSlide.offerHighlight}</span>
                    </span>
                  )}
                </div>

                {/* Main Headline */}
                {currentSlide.title && (
                  <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-medium tracking-tight text-white leading-tight sm:leading-tight animate-in fade-in duration-300">
                    {currentSlide.title}
                  </h2>
                )}

                {/* Subtext / Description */}
                {currentSlide.description && (
                  <p className="font-sans text-xs sm:text-sm md:text-base text-stone-200/90 max-w-2xl leading-relaxed mx-auto md:mx-0">
                    {currentSlide.description}
                  </p>
                )}
              </div>

              {/* Right: Clickable Call-To-Action Button */}
              {currentSlide.buttonText && (
                <div className="shrink-0 flex flex-col items-center md:items-end justify-center">
                  <button
                    type="button"
                    onClick={() => handleCtaClick(currentSlide.buttonLink)}
                    className="group/btn relative inline-flex items-center gap-2.5 px-6 sm:px-8 py-3 sm:py-3.5 bg-[#B91C1C] hover:bg-[#991B1B] active:bg-[#7F1D1D] text-white font-sans text-xs sm:text-sm font-semibold tracking-[0.16em] uppercase rounded-xs transition-all duration-200 shadow-lg hover:shadow-2xl hover:scale-[1.02] active:scale-[0.98] border border-white/20 cursor-pointer"
                  >
                    <span>{currentSlide.buttonText}</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Multi-banner Navigation Controls for Desktop */}
        {baseSlides.length > 1 && (
          <>
            {/* Previous Slide Arrow */}
            <button
              type="button"
              onClick={prevSlide}
              className={`absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer ${
                isLogoSlideActive
                  ? 'bg-[#211C1D]/10 hover:bg-[#211C1D]/20 text-[#211C1D]/75 border border-[#211C1D]/15'
                  : 'bg-black/40 hover:bg-black/80 text-white/70 hover:text-white border border-white/10'
              }`}
              aria-label="Previous promotional banner"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Next Slide Arrow */}
            <button
              type="button"
              onClick={nextSlide}
              className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 cursor-pointer ${
                isLogoSlideActive
                  ? 'bg-[#211C1D]/10 hover:bg-[#211C1D]/20 text-[#211C1D]/75 border border-[#211C1D]/15'
                  : 'bg-black/40 hover:bg-black/80 text-white/70 hover:text-white border border-white/10'
              }`}
              aria-label="Next promotional banner"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Slide Indicator Dots (Windowed for up to 25+ banners) */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20 h-3">
              {(() => {
                const total = baseSlides.length;
                const windowSize = 7;
                let startIdx = 0;
                if (total > windowSize) {
                  const half = Math.floor(windowSize / 2);
                  if (activeSlideIndex <= half) {
                    startIdx = 0;
                  } else if (activeSlideIndex >= total - half) {
                    startIdx = total - windowSize;
                  } else {
                    startIdx = activeSlideIndex - half;
                  }
                }
                const visibleIndices = Array.from(
                  { length: Math.min(windowSize, total) },
                  (_, i) => startIdx + i
                );

                return visibleIndices.map((idx) => {
                  const isActive = idx === activeSlideIndex;
                  const isEdge =
                    total > windowSize &&
                    (idx === visibleIndices[0] ||
                      idx === visibleIndices[visibleIndices.length - 1]);

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      className={`transition-all duration-300 rounded-full cursor-pointer ${
                        isActive
                          ? 'w-5 h-1.5 bg-[#C9AA72]'
                          : isEdge
                          ? isLogoSlideActive
                            ? 'w-1 h-1 bg-[#211C1D]/25'
                            : 'w-1 h-1 bg-white/40'
                          : isLogoSlideActive
                          ? 'w-1.5 h-1.5 bg-[#211C1D]/30 hover:bg-[#211C1D]/55'
                          : 'w-1.5 h-1.5 bg-white/40 hover:bg-white/80'
                      }`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  );
                });
              })()}
            </div>
          </>
        )}
      </section>
    </>
  );
};
