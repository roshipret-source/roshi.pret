import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Mail,
  X,
  Check,
  Sparkles,
  ArrowRight,
  Copy,
  ShieldCheck,
} from 'lucide-react';

export const TimedNewsletterModal: React.FC = () => {
  const { activeView, subscribeNewsletter, showToast } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fashionPreference, setFashionPreference] = useState<'women' | 'men' | 'all'>('women');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [, setSecondsActive] = useState(0);

  // Voucher code rewarded upon subscription
  const PROMO_CODE = 'ATELIER10';

  // Listen for Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Support manual trigger events for convenience or testing
  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
    };
    window.addEventListener('open-newsletter-popup', handleOpen);
    window.addEventListener('open-subscription-popup', handleOpen);
    return () => {
      window.removeEventListener('open-newsletter-popup', handleOpen);
      window.removeEventListener('open-subscription-popup', handleOpen);
    };
  }, []);

  // Track activity time on the homepage (10 seconds requirement)
  useEffect(() => {
    // Only track when user is on the homepage
    if (activeView !== 'home') return;

    // Check if user already dismissed or subscribed in this session
    const hasDismissed = sessionStorage.getItem('roshi_newsletter_dismissed');
    if (hasDismissed === 'true') return;

    let activeSeconds = 0;
    let isUserEngaged = true;
    let engagementTimeout: NodeJS.Timeout;

    // Engagement detection (reset timeout after 5s of inactivity)
    const handleUserActivity = () => {
      isUserEngaged = true;
      clearTimeout(engagementTimeout);
      engagementTimeout = setTimeout(() => {
        isUserEngaged = false;
      }, 5000);
    };

    // Attach passive activity listeners to track real interaction
    window.addEventListener('mousemove', handleUserActivity, { passive: true });
    window.addEventListener('scroll', handleUserActivity, { passive: true });
    window.addEventListener('keydown', handleUserActivity, { passive: true });
    window.addEventListener('touchstart', handleUserActivity, { passive: true });
    window.addEventListener('click', handleUserActivity, { passive: true });

    // 1-second interval ticking while user is active on homepage
    const interval = setInterval(() => {
      // Accumulate active seconds
      if (isUserEngaged) {
        activeSeconds += 1;
        setSecondsActive(activeSeconds);

        // When 10 seconds of user activity on homepage is reached, open the modal!
        if (activeSeconds >= 10) {
          setIsOpen(true);
          clearInterval(interval);
        }
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(engagementTimeout);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('scroll', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('click', handleUserActivity);
    };
  }, [activeView]);

  const handleClose = () => {
    setIsOpen(false);
    sessionStorage.setItem('roshi_newsletter_dismissed', 'true');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      showToast('Please enter a valid email address', 'warning');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const result = subscribeNewsletter(trimmed);
      setIsSubmitting(false);

      if (result.success) {
        setIsSuccess(true);
        sessionStorage.setItem('roshi_newsletter_dismissed', 'true');
        showToast('Exclusive 10% coupon code unlocked: ATELIER10', 'success');
      } else {
        // If already subscribed, show notification but still acknowledge
        showToast(result.message, 'info');
        setIsSuccess(true);
      }
    }, 400);
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(PROMO_CODE);
    setCopiedCode(true);
    showToast(`Coupon code ${PROMO_CODE} copied to clipboard!`, 'success');
    setTimeout(() => setCopiedCode(false), 2500);
  };

  // If not on homepage and not open, do not render
  if (activeView !== 'home' && !isOpen) {
    return null;
  }

  return (
    <div
      className={`fixed inset-x-0 top-0 z-[100] flex justify-center items-start pt-3 sm:pt-6 md:pt-10 px-3 sm:px-4 pointer-events-none transition-all duration-500 ease-out ${
        isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <aside
        aria-label="Newsletter Subscription Offer"
        className={`w-full sm:w-[420px] max-w-[420px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] pointer-events-auto flex flex-col transition-all duration-500 ease-out transform ${
          isOpen
            ? 'translate-y-0 scale-100 opacity-100'
            : '-translate-y-6 scale-95 opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-[#FCFAF7] border border-[#211C1D]/15 rounded-xs shadow-[0_20px_50px_rgba(0,0,0,0.22)] overflow-hidden relative flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)]">
          {/* Top Decorative Metallic Ribbon */}
          <div className="h-1 w-full shrink-0 bg-gradient-to-r from-[#B91C1C] via-[#C9AA72] to-[#B91C1C]" />

          {/* Close Button - Fixed in the top-right corner of the popup, clearly visible and easily clickable */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close newsletter popup"
            title="Close"
            className="absolute top-3 right-3 sm:top-3.5 sm:right-3.5 w-9 h-9 sm:w-8.5 sm:h-8.5 rounded-full bg-white hover:bg-stone-100 active:bg-stone-200 text-stone-700 hover:text-[#B91C1C] border border-stone-300 hover:border-stone-400 shadow-sm hover:shadow-md flex items-center justify-center transition-all duration-150 cursor-pointer z-30 focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/40"
          >
            <X className="w-4 h-4 sm:w-4.5 sm:h-4.5 stroke-[2.5]" />
          </button>

          {/* Scrollable Container so content never exceeds viewport on short screens */}
          <div className="overflow-y-auto overscroll-contain flex-1">
            {!isSuccess ? (
              <div className="p-5 sm:p-7 relative">
                {/* Subtle background glow */}
                <div className="absolute top-0 right-0 w-36 h-36 bg-[#C9AA72]/10 rounded-full blur-2xl pointer-events-none" />

                {/* Header Content */}
                <div className="relative z-10 pr-8">
                  <div className="flex items-center gap-2 mb-2 text-[#C9AA72]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="font-serif tracking-[0.2em] text-[10px] uppercase font-bold text-[#8A703E]">
                      ROSHI’S PRIVATE CIRCLE
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-[26px] font-medium tracking-tight text-[#211C1D] leading-tight">
                    Unlock 10% Off & Exclusive Pret Edits
                  </h3>

                  <p className="text-xs text-stone-600 font-sans mt-2 leading-relaxed">
                    Be the first to access limited-edition festive pret drops, bespoke tailoring previews, and VIP private sales.
                  </p>
                </div>

                {/* Fashion Interest Segmented Preference */}
                <div className="mt-4 pt-3 border-t border-[#211C1D]/10">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-stone-500 block mb-1.5">
                    Your Fashion Preference:
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F5EFE6] rounded-xs border border-stone-200/60 text-xs">
                    <button
                      type="button"
                      onClick={() => setFashionPreference('women')}
                      className={`py-1 text-[11px] font-medium transition-colors rounded-2xs cursor-pointer ${
                        fashionPreference === 'women'
                          ? 'bg-white text-[#211C1D] font-bold shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Women’s
                    </button>
                    <button
                      type="button"
                      onClick={() => setFashionPreference('men')}
                      className={`py-1 text-[11px] font-medium transition-colors rounded-2xs cursor-pointer ${
                        fashionPreference === 'men'
                          ? 'bg-white text-[#211C1D] font-bold shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Men’s
                    </button>
                    <button
                      type="button"
                      onClick={() => setFashionPreference('all')}
                      className={`py-1 text-[11px] font-medium transition-colors rounded-2xs cursor-pointer ${
                        fashionPreference === 'all'
                          ? 'bg-white text-[#211C1D] font-bold shadow-2xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      All Edits
                    </button>
                  </div>
                </div>

                {/* Signup Form */}
                <form onSubmit={handleSubmit} className="mt-4 space-y-2.5">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-300 rounded-xs text-xs sm:text-sm text-[#211C1D] placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:border-[#B91C1C] transition-colors shadow-inner"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.99] text-white text-xs uppercase tracking-[0.18em] font-semibold rounded-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                  >
                    {isSubmitting ? (
                      <span>Securing Invitation...</span>
                    ) : (
                      <>
                        <span>Claim 10% Off & Subscribe</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </form>

                {/* Subtle Footer Dismiss Link & Privacy Assurance */}
                <div className="mt-3 pt-2 text-center flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="text-[11px] text-stone-500 hover:text-stone-800 transition-colors underline cursor-pointer"
                  >
                    No thanks, continue browsing
                  </button>
                  <span className="text-[10px] text-stone-400 flex items-center gap-1 font-sans">
                    <ShieldCheck className="w-3 h-3 text-[#C9AA72]" />
                    Zero spam. Unsubscribe anytime with 1 click.
                  </span>
                </div>
              </div>
            ) : (
              /* Success Screen with Unlocked Voucher */
              <div className="p-6 sm:p-7 text-center relative animate-in fade-in zoom-in-95 duration-200">
                <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto mb-3 shadow-2xs">
                  <Check className="w-6 h-6 stroke-[2.5]" />
                </div>

                <span className="font-serif tracking-[0.2em] text-[10px] uppercase font-bold text-[#C9AA72] block mb-1">
                  WELCOME TO THE ROSHI’S CIRCLE
                </span>

                <h3 className="font-serif text-2xl font-medium text-[#211C1D]">
                  Your 10% Invitation Is Ready
                </h3>

                <p className="text-xs text-stone-600 font-sans mt-1.5 max-w-xs mx-auto leading-relaxed">
                  Use this code during checkout to claim your 10% privilege discount on all prêt and couture collections.
                </p>

                {/* Voucher Box with 1-Click Copy */}
                <div className="mt-4 p-3 bg-white border border-[#C9AA72]/60 rounded-xs flex items-center justify-between gap-3 shadow-inner">
                  <div className="text-left">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block">
                      Exclusive Code:
                    </span>
                    <span className="font-mono text-base font-bold text-[#B91C1C] tracking-wider">
                      {PROMO_CODE}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs font-semibold uppercase tracking-wider rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full mt-4 py-2.5 border border-stone-300 hover:border-[#211C1D] text-[#211C1D] text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer"
                >
                  Start Exploring Collections
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
