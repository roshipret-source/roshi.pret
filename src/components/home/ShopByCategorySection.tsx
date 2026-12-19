import React from 'react';
import { useStore } from '../../context/StoreContext';
import { ArrowRight, Droplets, Sparkles } from 'lucide-react';
import {
  MAIN_CATEGORY_REPRESENTATIVE_IMAGES,
  resolveMainCategoryRepresentativeImage,
} from '../../data/categoryRepresentativeImages';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

export const ShopByCategorySection: React.FC = () => {
  const { navigate, storeSettings, mainCategoryImages } = useStore();

  const categories = [
    {
      id: 'men',
      title: 'MEN',
      tagline: 'Modern Essentials · Kurta Pret',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.men,
      categoryKey: 'men' as const,
    },
    {
      id: 'women',
      title: 'WOMEN',
      tagline: 'Raw Silk, Lawn & Co-ords',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.women,
      categoryKey: 'women' as const,
    },
    {
      id: 'western-wear',
      title: 'WESTERN WEAR',
      tagline: 'Tops, Blazers, Dresses & Co-ords',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES['western-wear'],
      categoryKey: 'western-wear' as const,
    },
    {
      id: 'kids',
      title: 'KIDS',
      tagline: 'Festive & Daily Cotton Sets',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.kids,
      categoryKey: 'kids' as const,
    },
    {
      id: 'herbal-oil',
      title: 'HERBAL ESSENCE OIL',
      tagline: '100% Organic Botanical Therapy',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES['herbal-oil'],
      categoryKey: 'herbal-oil' as const,
      isSpecial: true,
    },
    {
      id: 'accessories',
      title: 'OTHER ACCESSORIES',
      tagline: 'Jewelry, Bags, Watches & Accents',
      image: MAIN_CATEGORY_REPRESENTATIVE_IMAGES.accessories,
      categoryKey: 'accessories' as const,
      isSparkle: true,
    },
  ];

  return (
    <section className="py-8 sm:py-12 bg-[#FCFAF7] border-b border-[#211C1D]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading & Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 sm:mb-8 gap-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#B91C1C]" />
              <span className="text-[11px] uppercase tracking-[0.25em] text-[#B91C1C] font-semibold">
                {storeSettings?.shopByCategoryBadge || 'Explore Our Main Departments'}
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-semibold tracking-tight">
              {storeSettings?.shopByCategoryTitle || 'SHOP BY CATEGORY'}
            </h2>
          </div>
          <p className="text-xs text-stone-500 font-sans sm:max-w-xs">
            {storeSettings?.shopByCategorySubtitle ||
              'Browse our curated collections across Eastern pret, Western wear, men, kids, hair care, and accessories.'}
          </p>
        </div>

        {/* Visual Shopping Category Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4 lg:gap-5">
          {categories.map((cat) => {
            const customConfig = storeSettings?.categoryVisuals?.[cat.id];
            const displayImage = resolveMainCategoryRepresentativeImage(
              cat.categoryKey,
              mainCategoryImages,
              storeSettings?.categoryVisuals
            );
            const displayTitle = customConfig?.title || cat.title;
            const displayTagline = customConfig?.tagline || cat.tagline;

            return (
              <div
                key={cat.id}
                role="button"
                tabIndex={0}
                aria-label={`Explore ${displayTitle}`}
                onClick={() => {
                  navigate(cat.categoryKey, undefined, cat.categoryKey);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(cat.categoryKey, undefined, cat.categoryKey);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="group cursor-pointer relative flex flex-col bg-white rounded-2xl overflow-hidden border border-stone-200 hover:border-[#B91C1C]/50 shadow-sm hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
              >
                {/* Image Frame with Aspect Ratio */}
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F5EFE6]">
                  <img
                    {...getResponsiveImageProps(
                      displayImage,
                      '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 17vw'
                    )}
                    alt={`ROSHI’S ${displayTitle}`}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-106"
                  />

                  {/* Scrim Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent transition-opacity duration-300 group-hover:from-black/90" />

                  {/* Card Content Overlay */}
                  <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 flex flex-col justify-end text-white z-10">
                    <h3 className="font-serif text-base sm:text-lg font-semibold tracking-wide text-white mb-0.5 drop-shadow-xs line-clamp-1">
                      {displayTitle}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-stone-200 font-sans leading-tight line-clamp-1 mb-2.5 sm:mb-3">
                      {displayTagline}
                    </p>

                    <div className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] font-semibold text-[#FCFAF7] group-hover:text-[#C9AA72] transition-colors">
                      <span>Shop Now</span>
                      <ArrowRight className="w-3 h-3 transform group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
