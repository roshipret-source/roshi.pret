import React, { useMemo } from 'react';
import { Film, ArrowRight } from 'lucide-react';
import { Product } from '../../types';

interface SubcategoryVideosSectionProps {
  title: string;
  subtitle?: string;
  products: Product[];
  extraVideos?: string[];
  onSelectProduct?: (productId: string) => void;
  variant?: 'editorial' | 'dark';
}

interface ResolvedVideoEntry {
  url: string;
  label: string;
  product?: Product;
}

export const SubcategoryVideosSection: React.FC<SubcategoryVideosSectionProps> = ({
  title,
  subtitle,
  products,
  extraVideos = [],
  onSelectProduct,
  variant = 'editorial',
}) => {
  const videoEntries = useMemo(() => {
    const seen = new Set<string>();
    const list: ResolvedVideoEntry[] = [];

    for (const p of products) {
      if (!Array.isArray(p.videos)) continue;
      for (const rawUrl of p.videos) {
        const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
        if (!clean || seen.has(clean)) continue;
        seen.add(clean);
        list.push({
          url: clean,
          label: p.name,
          product: p,
        });
      }
    }

    extraVideos.forEach((rawUrl, idx) => {
      const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      list.push({
        url: clean,
        label: `${title} · Video ${idx + 1}`,
        product: products[0],
      });
    });

    return list;
  }, [products, extraVideos, title]);

  if (videoEntries.length === 0) return null;

  const isDark = variant === 'dark';

  return (
    <section
      className={
        isDark
          ? 'mt-8 p-5 sm:p-7 bg-[#161213] rounded-2xl border border-[#C9AA72]/40 shadow-xl'
          : 'mt-10 pt-8 border-t border-[#211C1D]/10'
      }
    >
      <div
        className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5 ${
          isDark ? 'pb-3 border-b border-stone-800' : ''
        }`}
      >
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Film className="w-4 h-4 text-[#C9AA72]" />
            <h2
              className={`font-serif text-xl sm:text-2xl font-medium tracking-wide ${
                isDark ? 'text-white font-bold' : 'text-[#211C1D]'
              }`}
            >
              {title}
            </h2>
          </div>
          {subtitle && (
            <p
              className={`text-xs font-sans ${
                isDark ? 'text-stone-400' : 'text-stone-600'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>

        <span
          className={`text-xs font-mono font-semibold px-3 py-1 rounded-full w-fit ${
            isDark
              ? 'bg-black/60 text-amber-300 border border-[#C9AA72]/40'
              : 'bg-[#F5EFE6] text-[#211C1D] border border-[#211C1D]/15'
          }`}
        >
          {videoEntries.length} {videoEntries.length === 1 ? 'Video' : 'Videos'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {videoEntries.map((entry, idx) => (
          <div
            key={`${entry.url}-${idx}`}
            className={`overflow-hidden border flex flex-col ${
              isDark
                ? 'bg-black rounded-xl border-stone-700 shadow-md'
                : 'bg-[#171213] rounded-sm border-[#211C1D]/15 shadow-xs'
            }`}
          >
            <div className="aspect-video w-full bg-black relative">
              <video
                src={entry.url}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain bg-black"
              />
            </div>

            <div className="px-3.5 py-2.5 bg-[#171213] border-t border-white/10 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="text-white font-medium truncate">{entry.label}</p>
                {entry.product && (
                  <span className="font-mono text-[11px] text-[#C9AA72]">
                    PKR {(entry.product.salePrice ?? entry.product.price).toLocaleString()}
                  </span>
                )}
              </div>
              {entry.product && onSelectProduct && (
                <button
                  type="button"
                  onClick={() => onSelectProduct(entry.product!.id)}
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-[#B91C1C] text-white text-[10px] uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                >
                  <span>Shop</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
