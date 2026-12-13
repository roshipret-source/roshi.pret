import React, { useState } from 'react';
import { Sparkles, ArrowRight, Bell, Mail, Check, ChevronLeft } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { MAIN_CATEGORY_REPRESENTATIVE_IMAGES } from '../../data/categoryRepresentativeImages';

interface CategoryComingSoonViewProps {
  title: string;
  subtitle?: string;
  tagline?: string;
  description?: string;
  coverImage?: string;
  onBackToAll?: () => void;
  backLabel?: string;
}

export const CategoryComingSoonView: React.FC<CategoryComingSoonViewProps> = ({
  title,
  subtitle = 'ROSHI’S EXCLUSIVE PREVIEW',
  tagline,
  description,
  coverImage,
  onBackToAll,
  backLabel = 'Explore Other Collections',
}) => {
  const { subscribeNewsletter, showToast, navigate } = useStore();
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    const res = subscribeNewsletter(email.trim());
    if (res.success) {
      setIsSubmitted(true);
      showToast(`You are on the priority list for ROSHI’S ${title} preview!`, 'success');
      setTimeout(() => {
        setIsSubmitted(false);
        setEmail('');
      }, 3000);
    } else {
      showToast(res.message, 'info');
    }
  };

  const defaultEditorialImage =
    coverImage ||
    MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women;

  return (
    <div className="w-full max-w-5xl mx-auto my-6 sm:my-10 animate-in fade-in duration-300">
      {/* Back button if callback provided */}
      {onBackToAll && (
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToAll}
            className="inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:text-[#7F1D1D] font-medium tracking-wide uppercase transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </button>
        </div>
      )}

      {/* Main Editorial Hero Frame */}
      <section className="overflow-hidden rounded-xs border border-[#C9AA72]/35 shadow-2xl relative bg-[#171213]">
        {/* Ambient atmospheric lighting with rich burgundy and champagne glow */}
        <div className="absolute inset-0 bg-radial from-[#3A141A]/60 via-[#171213]/90 to-[#0F0C0D] pointer-events-none" />

        {/* Gold framing lines */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9AA72]/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#B91C1C]/40 to-transparent" />
        <div className="absolute top-3 left-3 w-8 h-8 border-t border-l border-[#C9AA72]/30 pointer-events-none" />
        <div className="absolute bottom-3 right-3 w-8 h-8 border-b border-r border-[#C9AA72]/30 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center min-h-[380px] sm:min-h-[440px]">
          {/* Left Content */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center text-left">
            {/* Overline Badge */}
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <span className="w-6 sm:w-8 h-[1px] bg-[#C9AA72]" />
              <span className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-[#C9AA72] font-semibold">
                {subtitle}
              </span>
              <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
            </div>

            {/* Category / Subcategory Name Banner */}
            <h2 className="font-sans text-3xl sm:text-5xl font-light tracking-[0.16em] text-white uppercase leading-none drop-shadow-sm mb-2">
              {title}
            </h2>

            {/* Secondary Heading: COMING SOON... */}
            <div className="mt-1 sm:mt-2 mb-3 sm:mb-4">
              <span className="font-serif italic text-2xl sm:text-4xl text-[#E8DCC4] tracking-wide block font-normal">
                COMING SOON...
              </span>
            </div>

            {/* Tagline / Subtitle */}
            {tagline && (
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-3">
                {tagline}
              </span>
            )}

            {/* Supporting Copy */}
            <p className="font-serif text-sm sm:text-base text-stone-300/90 max-w-lg leading-relaxed font-light mb-6">
              {description ||
                'Our atelier and design studio are putting the finishing touches on this collection. New cuts, breathable fabrics, and elevated ready-to-wear pieces will be available soon.'}
            </p>

            {/* VIP Priority Notification Form */}
            {isSubmitted ? (
              <div className="p-3.5 bg-[#B91C1C]/20 border border-[#C9AA72]/40 rounded-xs flex items-center gap-2.5 text-amber-100 text-xs font-medium max-w-md">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>You are on the VIP priority list. We will notify you the moment {title} drops!</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 max-w-md w-full">
                <div className="relative flex-1">
                  <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email for priority drop alert"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/50 border border-stone-600 text-xs text-white placeholder:text-stone-400 focus:outline-none focus:border-[#C9AA72] rounded-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs uppercase tracking-[0.18em] font-medium transition-all shadow-md border border-[#C9AA72]/40 rounded-xs cursor-pointer shrink-0 flex items-center justify-center gap-2"
                >
                  <Bell className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Notify Me</span>
                </button>
              </form>
            )}

            {/* Navigation Alternative */}
            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-4 text-xs">
              <span className="text-stone-400 text-[11px] font-sans">
                ✦ Limited drops · Bespoke pret · Exclusive previews
              </span>
              <button
                type="button"
                onClick={() => navigate('shop')}
                className="text-[#E8DCC4] hover:text-white underline underline-offset-4 font-serif italic text-xs transition-colors cursor-pointer"
              >
                Browse Available Ready-to-Wear →
              </button>
            </div>
          </div>

          {/* Right Visual Imagery */}
          <div className="lg:col-span-5 relative h-64 sm:h-80 lg:h-full w-full overflow-hidden self-stretch flex items-center justify-center">
            <img
              src={defaultEditorialImage}
              alt={title}
              className="w-full h-full object-cover object-top filter brightness-[0.85] contrast-[1.08] hover:scale-105 transition-transform duration-1000 ease-out"
            />
            {/* Soft vignette gradients */}
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#171213] via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#171213]/40 via-transparent to-[#171213]/80 pointer-events-none" />

            {/* Editorial Season Tag */}
            <div className="absolute bottom-4 right-4 bg-black/75 backdrop-blur-md border border-[#C9AA72]/30 px-3.5 py-1.5 rounded-xs text-[10px] uppercase tracking-[0.25em] text-[#E8DCC4] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C] animate-pulse" />
              <span>Next Season Drop</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
