import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Sparkles, Award, Heart, ShieldCheck, ArrowRight } from 'lucide-react';

export const AboutView: React.FC = () => {
  const { navigate } = useStore();

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-24">
      {/* Hero Banner */}
      <div className="relative py-20 sm:py-28 bg-[#F5EFE6] border-b border-[#211C1D]/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-2">
            The ROSHI’S Brand Narrative
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl text-[#211C1D] font-medium tracking-tight mb-4 text-balance">
            MODERN READY-MADE ELEGANCE FOR PAKISTAN
          </h1>
          <p className="font-sans text-xs sm:text-base text-stone-600 max-w-2xl mx-auto leading-relaxed">
            Founded with a vision to redefine ready-to-wear fashion. We marry time-honored Pakistani craftsmanship with crisp, contemporary silhouettes.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 space-y-20">
        
        {/* Story Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="aspect-[4/5] bg-stone-200 overflow-hidden shadow-md border-4 border-white">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1000&q=80"
              alt="ROSHI’S Atelier Process"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-6">
            <span className="text-xs uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block">
              Origin & Heritage
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium leading-tight">
              Designed In Lahore. Tailored For Real Life.
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-sans">
              For generations, Pakistani dressing required weeks of fabric sourcing, matching laces, and unpredictable tailor visits. ROSHI’S was created to change that forever.
            </p>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-sans">
              Every ready-made ensemble in our collection is precision-cut from premium pre-washed cottons, raw silks, and lightweight linens. We obsess over the millimeter difference in a split collar, the natural drape of trousers, and the comfort of our lining threads.
            </p>
          </div>
        </div>

        {/* 3 Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-8 border-t border-stone-200">
          <div className="p-6 bg-[#F5EFE6]/60 border border-[#211C1D]/5">
            <div className="w-10 h-10 rounded-full border border-[#C9AA72] flex items-center justify-center mb-4 text-[#B91C1C] bg-white">
              <Award className="w-4 h-4" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#211C1D] mb-2">Uncompromising Quality</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              We never cut corners on yarn density, color fastness, or seam stitching. Every garment undergoes rigorous QA before leaving our atelier.
            </p>
          </div>

          <div className="p-6 bg-[#F5EFE6]/60 border border-[#211C1D]/5">
            <div className="w-10 h-10 rounded-full border border-[#C9AA72] flex items-center justify-center mb-4 text-[#B91C1C] bg-white">
              <Heart className="w-4 h-4" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#211C1D] mb-2">Family Inclusivity</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Curated collections for women, men, and children under one unified aesthetic: modern, dignified, and comfortably wearable.
            </p>
          </div>

          <div className="p-6 bg-[#F5EFE6]/60 border border-[#211C1D]/5">
            <div className="w-10 h-10 rounded-full border border-[#C9AA72] flex items-center justify-center mb-4 text-[#B91C1C] bg-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="font-serif text-lg font-semibold text-[#211C1D] mb-2">Customer Trust</h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              Nationwide cash on delivery, swift dispatch within 24-48 hours, and a friendly 7-day size exchange guarantee.
            </p>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center py-12 bg-white border border-[#211C1D]/15 p-8 shadow-xs">
          <h3 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium mb-3">
            Experience ROSHI’S Today
          </h3>
          <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto mb-6">
            Find the silhouettes tailored to celebrate your everyday occasions.
          </p>
          <button
            onClick={() => navigate('shop')}
            className="py-3 px-8 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
          >
            Explore Ready-Made Pret
          </button>
        </div>

      </div>
    </div>
  );
};
