import React, { useState } from 'react';
import { Sparkles, ArrowRight, Check, Bell, Mail } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const MenComingSoonBanner: React.FC = () => {
  const { subscribeNewsletter, showToast } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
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
      showToast('You are now registered for ROSHI’S exclusive Men’s collection preview!', 'success');
      setTimeout(() => {
        setModalOpen(false);
        setIsSubmitted(false);
        setEmail('');
      }, 2500);
    } else {
      showToast(res.message, 'info');
    }
  };

  return (
    <>
      <section className="my-10 sm:my-14 overflow-hidden rounded-xs border border-[#C9AA72]/30 shadow-xl relative bg-[#171213]">
        {/* Ambient background styling with rich burgundy and champagne gradients */}
        <div className="absolute inset-0 bg-radial from-[#3A141A]/50 via-[#171213]/90 to-[#0F0C0D] pointer-events-none" />
        
        {/* Subtle decorative gold framing accents */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#C9AA72]/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[#B91C1C]/40 to-transparent" />
        <div className="absolute top-3 left-3 w-8 h-8 border-t border-l border-[#C9AA72]/30 pointer-events-none" />
        <div className="absolute bottom-3 right-3 w-8 h-8 border-b border-r border-[#C9AA72]/30 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center min-h-[360px] sm:min-h-[420px]">
          {/* Left / Center Editorial Content (Generous negative space, fashion-magazine aesthetic) */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 flex flex-col justify-center text-left">
            {/* Overline badge */}
            <div className="flex items-center gap-2 mb-3 sm:mb-4">
              <span className="w-6 sm:w-8 h-[1px] bg-[#C9AA72]" />
              <span className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-[#C9AA72] font-semibold">
                ROSHI’S MENSWEAR PREVIEW
              </span>
              <Sparkles className="w-3 h-3 text-[#C9AA72]" />
            </div>

            {/* Main Text */}
            <h2 className="font-sans text-3xl sm:text-5xl lg:text-6xl font-light tracking-[0.18em] text-white uppercase leading-none drop-shadow-sm">
              STAY CONNECTED
            </h2>

            {/* Secondary Text */}
            <div className="mt-2 sm:mt-3 mb-4 sm:mb-5">
              <span className="font-serif italic text-2xl sm:text-4xl text-[#E8DCC4] tracking-wide block font-normal">
                COMING SOON...
              </span>
            </div>

            {/* Supporting Copy */}
            <p className="font-serif text-sm sm:text-lg text-stone-300/90 max-w-lg leading-relaxed font-light mb-6 sm:mb-8">
              More styles. More collections. More reasons to dress your way.
            </p>

            {/* Subtle CTA */}
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="group relative inline-flex items-center justify-center gap-2.5 px-6 sm:px-8 py-3 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs sm:text-sm uppercase tracking-[0.2em] font-medium transition-all duration-300 shadow-md hover:shadow-lg border border-[#C9AA72]/40 rounded-xs cursor-pointer"
              >
                <span>Stay Tuned</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <span className="text-[11px] sm:text-xs text-stone-400 font-sans tracking-wide">
                ✦ Limited drops · Bespoke pret · Exclusive previews
              </span>
            </div>
          </div>

          {/* Right Visual Imagery: High-Fashion Editorial Photography with Atmospheric Soft Luxury Lighting */}
          <div className="lg:col-span-5 relative h-72 sm:h-96 lg:h-full w-full overflow-hidden self-stretch flex items-center justify-center">
            {/* Editorial imagery */}
            <img
              src="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1200&q=85"
              alt="ROSHI’S Men’s Editorial Preview"
              className="w-full h-full object-cover object-top filter brightness-[0.88] contrast-[1.08] hover:scale-105 transition-transform duration-1000 ease-out"
            />

            {/* Vignette and seamless blend masks */}
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#171213] via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#171213]/40 via-transparent to-[#171213]/80 pointer-events-none" />

            {/* Subtle floating editorial tag */}
            <div className="absolute bottom-4 right-4 bg-black/70 backdrop-blur-md border border-[#C9AA72]/30 px-3.5 py-1.5 rounded-xs text-[10px] uppercase tracking-[0.25em] text-[#E8DCC4] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C] animate-pulse" />
              <span>Next Season Drop</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stay Tuned VIP Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-md bg-[#1B1516] border border-[#C9AA72]/40 rounded-xs p-6 sm:p-8 text-center shadow-2xl z-10">
            <div className="w-12 h-12 rounded-full bg-[#B91C1C]/20 border border-[#C9AA72]/40 flex items-center justify-center mx-auto mb-4 text-[#C9AA72]">
              <Bell className="w-5 h-5" />
            </div>

            <span className="text-[10px] uppercase tracking-[0.25em] text-[#C9AA72] font-semibold block mb-1">
              EXCLUSIVE PREVIEW ACCESS
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl text-white font-medium mb-2">
              Stay Connected
            </h3>
            <p className="text-xs text-stone-300 font-sans leading-relaxed mb-6">
              Be the first to explore upcoming cuts, winter releases, and bespoke men’s capsules before public launch.
            </p>

            {isSubmitted ? (
              <div className="p-4 bg-[#B91C1C]/15 border border-[#B91C1C]/40 rounded-xs flex items-center justify-center gap-2 text-amber-200 text-xs font-medium">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>You’re on the priority list. Welcome to ROSHI’S Men.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="relative">
                  <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full pl-9 pr-3 py-2.5 bg-black/60 border border-stone-700 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-[#C9AA72] rounded-xs"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="w-1/3 py-2.5 border border-stone-700 text-stone-400 hover:text-white text-xs uppercase tracking-wider transition-colors rounded-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs uppercase tracking-[0.15em] font-medium transition-colors shadow-xs rounded-xs"
                  >
                    Notify Me
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
