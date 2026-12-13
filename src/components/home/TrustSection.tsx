import React from 'react';
import { ShieldCheck, HeartHandshake, Smile, Sparkles } from 'lucide-react';

export const TrustSection: React.FC = () => {
  const pillars = [
    {
      title: 'QUALITY',
      subtitle: 'Premium Fabrics',
      description: 'Hand-selected combed cottons, raw silks, and breathable georgettes with resilient weaves.',
      icon: ShieldCheck,
    },
    {
      title: 'STYLE',
      subtitle: 'Modern Pret',
      description: 'Contemporary Pakistani cuts designed for effortless everyday wear and special milestones.',
      icon: Sparkles,
    },
    {
      title: 'COMFORT',
      subtitle: 'Tailored Ease',
      description: 'Pre-washed textiles, anti-friction seams, and flattering proportions that move with you.',
      icon: Smile,
    },
    {
      title: 'CONFIDENCE',
      subtitle: 'Honest Fit',
      description: 'True-to-size ready-to-wear sizing standard backed by 7-day hassle-free exchange.',
      icon: HeartHandshake,
    },
  ];

  return (
    <section className="py-14 sm:py-16 bg-[#F5EFE6] border-t border-[#211C1D]/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Trust Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {pillars.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="flex flex-col items-center text-center p-6 bg-white border border-[#211C1D]/5"
              >
                <div className="w-12 h-12 rounded-full border border-[#C9AA72] flex items-center justify-center mb-3 bg-[#FCFAF7] text-[#B91C1C]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif text-lg font-semibold tracking-widest text-[#211C1D] uppercase">
                  {pillar.title}
                </h3>
                <span className="text-[11px] uppercase tracking-wider text-[#C9AA72] font-semibold mt-0.5 mb-2">
                  {pillar.subtitle}
                </span>
                <p className="text-xs text-stone-600 font-sans leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
