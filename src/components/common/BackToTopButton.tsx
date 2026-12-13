import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp } from 'lucide-react';

/**
 * ROSHI'S Signature Floating Back-to-Top Arrow
 * 
 * - Fixed in the bottom-right corner on both mobile and desktop devices.
 * - Stacks cleanly and non-intrusively above other floating tools.
 * - Automatically fades in after user scrolls down ~300px from top.
 * - Automatically fades out when returning to the top (< 300px).
 * - Smoothly scrolls to the top on tap/click with native smooth behavior.
 * - Styled with ROSHI'S luxury burgundy (#B91C1C), cream (#FCFAF7), and champagne gold (#C9AA72).
 * - Lightweight and performance-optimized using passive scroll listener and requestAnimationFrame.
 * - Portals directly to document.body to prevent parent clipping on mobile browsers.
 */
export const BackToTopButton: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const scrollY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
          const totalHeight = document.documentElement.scrollHeight - window.innerHeight;

          // Reveal button after scrolling down ~300 pixels
          setIsVisible(scrollY > 300);

          if (totalHeight > 0) {
            const progress = Math.min(100, Math.max(0, (scrollY / totalHeight) * 100));
            setScrollProgress(progress);
          } else {
            setScrollProgress(0);
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Initial check
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const scrollToTop = useCallback(() => {
    try {
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  const buttonContent = (
    <div
      className={`fixed z-40 transition-all duration-300 ease-out select-none ${
        isVisible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
      style={{
        right: 'calc(18px + env(safe-area-inset-right, 0px))',
        bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))',
      }}
      role="region"
      aria-label="Back to top navigation"
    >
      <button
        type="button"
        onClick={scrollToTop}
        className="group relative flex items-center justify-center w-11 h-11 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-[#B91C1C] to-[#881313] hover:from-[#d32222] hover:to-[#991515] active:from-[#7f1313] active:to-[#600d0d] text-[#FAF5EE] border border-[#C9AA72]/60 hover:border-[#C9AA72] shadow-[0_4px_16px_rgba(0,0,0,0.32)] hover:shadow-[0_6px_22px_rgba(185,28,28,0.48)] active:scale-90 hover:scale-105 transition-all duration-200 cursor-pointer outline-hidden touch-manipulation"
        aria-label={`Scroll back to top (${Math.round(scrollProgress)}% scrolled)`}
        title="Scroll back to top"
      >
        {/* Subtle Circular Progress Ring Track (SVG) */}
        <svg
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
          viewBox="0 0 44 44"
          aria-hidden="true"
        >
          {/* Subtle Background Circle */}
          <circle
            cx="22"
            cy="22"
            r="19"
            fill="none"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="2"
          />
          {/* Gold Progress Arc */}
          <circle
            cx="22"
            cy="22"
            r="19"
            fill="none"
            stroke="#C9AA72"
            strokeWidth="2"
            strokeDasharray={2 * Math.PI * 19}
            strokeDashoffset={2 * Math.PI * 19 * (1 - scrollProgress / 100)}
            strokeLinecap="round"
            className="transition-all duration-150 ease-out"
          />
        </svg>

        {/* Clean, Modern Upward Arrow Icon */}
        <ArrowUp className="w-5 h-5 text-[#FAF5EE] group-hover:text-white transition-transform duration-200 group-hover:-translate-y-0.5 shrink-0 relative z-10" />

        {/* Desktop Luxury Tooltip on Hover */}
        <span className="hidden sm:group-hover:flex absolute -top-8 right-0 px-2 py-0.5 bg-[#211C1D] text-[#C9AA72] text-[10px] font-sans font-semibold tracking-wider rounded-xs shadow-md border border-[#C9AA72]/40 whitespace-nowrap pointer-events-none animate-in fade-in duration-150 z-20">
          Top
        </span>
      </button>
    </div>
  );

  if (!mounted || typeof document === 'undefined') {
    return buttonContent;
  }

  return createPortal(buttonContent, document.body);
};
