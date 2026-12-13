import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ShieldCheck,
  Sparkles,
  Smile,
  HeartHandshake,
  Users,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const WhyRoshisSection: React.FC = () => {
  const { storeSettings } = useStore();

  // All 6 Core Why Shop ROSHI’S tabs
  const defaultTabs = [
    {
      title: 'QUALITY',
      subtitle: 'Premium Fabrics',
      description:
        'Hand-selected combed cottons, raw silks, and breathable georgettes with resilient weaves.',
      icon: ShieldCheck,
    },
    {
      title: 'STYLE',
      subtitle: 'Modern Pret',
      description:
        'Contemporary Pakistani cuts designed for effortless everyday wear and special milestones.',
      icon: Sparkles,
    },
    {
      title: 'COMFORT',
      subtitle: 'Tailored Ease',
      description:
        'Pre-washed textiles, anti-friction seams, and flattering proportions that move with you.',
      icon: Smile,
    },
    {
      title: 'CONFIDENCE',
      subtitle: 'Honest Fit',
      description:
        'True-to-size ready-to-wear sizing standard backed by 7-day hassle-free exchange.',
      icon: HeartHandshake,
    },
    {
      title: 'FAMILY FASHION',
      subtitle: 'Women, Men & Kids',
      description:
        'Curated fashion choices for women, men, and children tailored with everyday ease in mind.',
      icon: Users,
    },
    {
      title: 'EASY & SECURE SHOPPING',
      subtitle: 'Protected Checkout',
      description:
        'Simple browsing, swift nationwide delivery, and a confident, encrypted checkout experience.',
      icon: ShoppingBag,
    },
  ];

  const tabs = useMemo(() => {
    if (storeSettings?.whyRoshisTabs && storeSettings.whyRoshisTabs.length >= 6) {
      return storeSettings.whyRoshisTabs.map((t, idx) => ({
        ...t,
        icon: defaultTabs[idx]?.icon || ShieldCheck,
      }));
    }
    return defaultTabs;
  }, [storeSettings?.whyRoshisTabs]);

  // Divide the 6 total slides strictly into 2 groups of 3 cards each (Cards 1–3 and Cards 4–6)
  const tabGroups = useMemo(() => {
    return [tabs.slice(0, 3), tabs.slice(3, 6)];
  }, [tabs]);

  const [currentGroupIndex, setCurrentGroupIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isTransitioningRef = useRef<boolean>(false);
  const resumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Smooth interaction helper: temporarily pauses during touch/drag/click and smoothly resumes auto-navigation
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

  // Transition controller: Always moves smoothly between Group 1 (1–3) and Group 2 (4–6)
  const goToGroup = (newIndex: number) => {
    if (isTransitioningRef.current || tabGroups.length === 0) return;
    isTransitioningRef.current = true;
    setCurrentGroupIndex(newIndex);
    setTimeout(() => {
      isTransitioningRef.current = false;
    }, 500);
  };

  const nextGroup = () => {
    if (tabGroups.length <= 1) return;
    pauseAndResume(2200);
    goToGroup((currentGroupIndex + 1) % tabGroups.length);
  };

  const prevGroup = () => {
    if (tabGroups.length <= 1) return;
    pauseAndResume(2200);
    goToGroup(
      currentGroupIndex === 0 ? tabGroups.length - 1 : currentGroupIndex - 1
    );
  };

  // Continuous, fast, and smooth automatic navigation (matching approved 2.6s speed)
  // Cards 1–3 → Cards 4–6 → Cards 1–3 → Cards 4–6 continuously
  useEffect(() => {
    if (tabGroups.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      if (!isTransitioningRef.current) {
        goToGroup((currentGroupIndex + 1) % tabGroups.length);
      }
    }, 2600);

    return () => clearInterval(timer);
  }, [tabGroups.length, isPaused, currentGroupIndex]);

  // Touch Swipe detection for mobile & tablet (swiping between 3-card groups)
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

    // Trigger navigation if horizontal swipe dominates and exceeds threshold
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 35) {
      if (deltaX < 0) {
        nextGroup();
      } else {
        prevGroup();
      }
    }
  };

  // Mouse Drag detection for desktop horizontal scrolling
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
    <section className="py-14 sm:py-20 bg-[#FCFAF7] border-t border-[#211C1D]/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <p className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-2">
            {storeSettings?.whyRoshisBadge || 'The ROSHI’S Standard'}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-semibold tracking-tight">
            {storeSettings?.whyRoshisTitle || 'WHY SHOP ROSHI’S?'}
          </h2>
          <div className="w-12 h-[1.5px] bg-[#C9AA72] mx-auto mt-4" />
        </div>

        {/* 3-Cards-at-a-Time Horizontal Sliding Viewport Track */}
        <div
          className="relative select-none max-w-6xl mx-auto"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          {/* Sliding Track Viewport: Slides 100% per Group of 3 */}
          <div className="overflow-hidden rounded-2xl">
            <div
              className="flex will-change-transform cursor-grab active:cursor-grabbing"
              style={{
                transform: `translateX(-${currentGroupIndex * 100}%)`,
                transition: 'transform 500ms cubic-bezier(0.25, 1, 0.5, 1)',
              }}
            >
              {tabGroups.map((group, gIdx) => (
                <div
                  key={`why-group-${gIdx}`}
                  className="w-full shrink-0 grid grid-cols-3 gap-2 sm:gap-4 md:gap-6 px-0.5 sm:px-1"
                >
                  {group.map((tab, tIdx) => {
                    const Icon = tab.icon;
                    const globalCardNumber = gIdx * 3 + tIdx + 1;

                    return (
                      <div
                        key={tIdx}
                        className="bg-white rounded-xl sm:rounded-2xl p-3.5 sm:p-6 md:p-8 border border-stone-200/80 shadow-2xs hover:shadow-md transition-shadow flex flex-col items-center text-center h-full relative"
                      >
                        {/* Sequence Badge */}
                        <div className="absolute top-2 left-2 sm:top-3 sm:left-3">
                          <span className="text-[7.5px] sm:text-[9.5px] font-mono font-medium text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded-full border border-stone-200/60">
                            #{String(globalCardNumber).padStart(2, '0')}
                          </span>
                        </div>

                        {/* Circular Icon Frame */}
                        <div className="w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full border border-[#C9AA72] flex items-center justify-center mb-2.5 sm:mb-4 bg-[#FCFAF7] text-[#B91C1C] shadow-2xs shrink-0 mt-1">
                          <Icon className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
                        </div>

                        {/* Title */}
                        <h3 className="font-serif text-xs sm:text-base md:text-lg font-semibold tracking-wider text-[#211C1D] uppercase leading-tight line-clamp-1">
                          {tab.title}
                        </h3>

                        {/* Subtitle */}
                        <span className="text-[8.5px] sm:text-[11px] md:text-xs uppercase tracking-wider text-[#C9AA72] font-semibold mt-0.5 sm:mt-1 mb-1.5 sm:mb-3 line-clamp-1">
                          {tab.subtitle}
                        </span>

                        {/* Description */}
                        <p className="text-[9.5px] sm:text-xs md:text-sm text-stone-600 font-sans leading-relaxed line-clamp-3 sm:line-clamp-4">
                          {tab.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Controls: Matching Approved Carousel Sections */}
          {tabGroups.length > 1 && (
            <div className="flex items-center justify-between mt-6 px-2 max-w-md mx-auto">
              {/* Prev Button */}
              <button
                type="button"
                onClick={prevGroup}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                aria-label="Previous 3 reasons"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Dots & Counter for the 2 Groups of 3 */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1.5 h-3 justify-center">
                  {tabGroups.map((_, gIdx) => {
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
                        aria-label={`Go to reasons group ${gIdx + 1} (${gIdx === 0 ? 'Cards 1–3' : 'Cards 4–6'})`}
                      />
                    );
                  })}
                </div>
                <span className="text-[10px] sm:text-[11px] font-mono text-stone-500 font-semibold tracking-wider">
                  Group {String(currentGroupIndex + 1).padStart(2, '0')} / {String(tabGroups.length).padStart(2, '0')} ({currentGroupIndex === 0 ? 'Cards 1–3' : 'Cards 4–6'})
                </span>
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={nextGroup}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-stone-200 text-stone-700 hover:text-[#B91C1C] hover:border-[#B91C1C]/40 flex items-center justify-center shadow-xs active:scale-95 transition-all cursor-pointer"
                aria-label="Next 3 reasons"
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
