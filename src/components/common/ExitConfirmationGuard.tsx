import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, LogOut, ShieldCheck } from 'lucide-react';

interface ExitSentinelState {
  __roshisExitSentinel?: boolean;
  __roshisRootEntry?: boolean;
}

export const ExitConfirmationGuard: React.FC = () => {
  const [showExitModal, setShowExitModal] = useState(false);
  const hasInteractedRef = useRef(false);
  const allowExitRef = useRef(false);

  // 1. Track real user interaction (required by modern browsers for beforeunload and prevents false triggers)
  useEffect(() => {
    const markInteracted = () => {
      hasInteractedRef.current = true;
    };

    window.addEventListener('pointerdown', markInteracted, { passive: true });
    window.addEventListener('touchstart', markInteracted, { passive: true });
    window.addEventListener('keydown', markInteracted, { passive: true });
    window.addEventListener('click', markInteracted, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', markInteracted);
      window.removeEventListener('touchstart', markInteracted);
      window.removeEventListener('keydown', markInteracted);
      window.removeEventListener('click', markInteracted);
    };
  }, []);

  // 2. Native browser beforeunload confirmation (tab close / reload / external navigation where supported)
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowExitRef.current || !hasInteractedRef.current) return;
      event.preventDefault();
      event.returnValue = 'Are you sure you want to leave the website?';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // 3. Root-entry back-button / mobile back-swipe exit confirmation guard.
  // Installs a single sentinel history state strictly BEFORE the website's entry point.
  // Normal internal navigation (Home -> Category -> Subcategory -> Product) pushes above the root entry,
  // so pressing Back navigates cleanly page-by-page without ever triggering this modal.
  // Only when the user tries to press/swipe Back PAST the website's entry point does the sentinel appear.
  useEffect(() => {
    try {
      const currentUrl = window.location.href;
      const existingState = (window.history.state || {}) as ExitSentinelState;

      if (!existingState.__roshisRootEntry && !existingState.__roshisExitSentinel) {
        window.history.replaceState(
          { ...existingState, __roshisExitSentinel: true },
          '',
          currentUrl
        );
        window.history.pushState(
          { __roshisRootEntry: true },
          '',
          currentUrl
        );
      }
    } catch {
      // Ignore if iframe sandbox restricts history API
    }

    const handlePopState = (event: PopStateEvent) => {
      if (allowExitRef.current) return;
      const state = (event.state || {}) as ExitSentinelState;
      if (state.__roshisExitSentinel) {
        setShowExitModal(true);
      } else {
        setShowExitModal(false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Close modal with Escape key (stays on website)
  useEffect(() => {
    if (!showExitModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleStayOnWebsite();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showExitModal]);

  const handleStayOnWebsite = () => {
    setShowExitModal(false);
    try {
      const currentState = (window.history.state || {}) as ExitSentinelState;
      if (currentState.__roshisExitSentinel) {
        window.history.pushState(
          { __roshisRootEntry: true },
          '',
          window.location.href
        );
      }
    } catch {
      // Ignore if restricted
    }
  };

  const handleLeaveWebsite = () => {
    allowExitRef.current = true;
    setShowExitModal(false);
    try {
      window.history.back();
    } catch {
      // Fallback if history navigation is blocked
    }
  };

  if (!showExitModal) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-confirmation-title"
      onClick={handleStayOnWebsite}
    >
      <div
        className="w-full max-w-md bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl p-6 sm:p-7 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-full bg-[#B91C1C]/10 border border-[#B91C1C]/25 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-6 h-6 text-[#B91C1C]" />
        </div>

        <span className="text-[10px] uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-1.5">
          ROSHI’S Ready-to-Wear
        </span>

        <h2
          id="exit-confirmation-title"
          className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium mb-2"
        >
          Are you sure you want to leave the website?
        </h2>

        <p className="font-sans text-xs sm:text-sm text-stone-600 leading-relaxed mb-6">
          Your shopping bag and current browsing session will stay right here if you continue exploring ROSHI’S.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={handleStayOnWebsite}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-widest font-semibold transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#C9AA72]" />
            <span>Stay on Website</span>
          </button>

          <button
            type="button"
            onClick={handleLeaveWebsite}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 bg-white hover:bg-stone-100 text-[#211C1D] border border-[#211C1D]/25 text-xs uppercase tracking-widest font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-stone-600" />
            <span>Leave Website</span>
          </button>
        </div>
      </div>
    </div>
  );
};
