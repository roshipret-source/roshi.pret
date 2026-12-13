import React from 'react';
import { useStore } from '../../context/StoreContext';
import { ArrowRight } from 'lucide-react';

export const PromotionalBannerSection: React.FC = () => {
  const { navigate } = useStore();

  return (
    <section className="relative py-24 sm:py-32 bg-[#7F1D1D] text-white overflow-hidden border-t border-b border-[#211C1D]">
      {/* Background with subtle fashion texture & vignette */}
      <div className="absolute inset-0 opacity-25">
        <img
          src="https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1600&q=80"
          alt="Editorial Banner Background"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C]/90 to-[#7F1D1D]/90" />

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-[#C9AA72] font-semibold mb-4">
          Contemporary Ready-To-Wear
        </p>

        <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-medium tracking-tight leading-tight mb-4 text-balance">
          YOUR NEXT LOOK STARTS HERE
        </h2>

        <p className="font-sans text-sm sm:text-base text-stone-200 max-w-xl mx-auto mb-8 leading-relaxed">
          Discover the latest styles from ROSHI’S. Modern drapes, timeless stitches, and ready-made convenience.
        </p>

        <button
          onClick={() => navigate('shop')}
          className="py-3.5 px-9 bg-[#FCFAF7] hover:bg-[#F5EFE6] text-[#211C1D] text-xs uppercase tracking-[0.2em] font-semibold inline-flex items-center gap-2 shadow-xl hover:shadow-2xl transition-all"
        >
          <span>Shop Now</span>
          <ArrowRight className="w-4 h-4 text-[#B91C1C]" />
        </button>
      </div>
    </section>
  );
};
