import React from 'react';
import { useStore } from '../../context/StoreContext';
import { Instagram, Facebook, Youtube, Sparkles } from 'lucide-react';
import { formatSocialUrl } from '../../utils/social';

// Official TikTok SVG Icon
const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.85.12V9.4a6.33 6.33 0 0 0-.85-.06A6.34 6.34 0 0 0 3.15 15.7a6.34 6.34 0 0 0 10.74 4.54 6.27 6.27 0 0 0 1.94-4.57V8.71a8.21 8.21 0 0 0 4.76 1.5V6.78a4.83 4.83 0 0 1-1-.09z" />
  </svg>
);

// Official Pinterest SVG Icon
const PinterestIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146 1.124.347 2.317.535 3.554.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.97.026L12.017 0z" />
  </svg>
);

export const InstagramSection: React.FC = () => {
  const { storeSettings } = useStore();

  const instagramUrl = formatSocialUrl('instagram', storeSettings.socialLinks?.instagram);
  const facebookUrl = formatSocialUrl('facebook', storeSettings.socialLinks?.facebook);
  const tiktokUrl = formatSocialUrl('tiktok', storeSettings.socialLinks?.tiktok);
  const pinterestUrl = formatSocialUrl('pinterest', storeSettings.socialLinks?.pinterest);
  const youtubeUrl = formatSocialUrl('youtube', storeSettings.socialLinks?.youtube);

  // Five Clean Graphical Social Media Tabs
  const socialTabs = [
    {
      name: 'Instagram',
      url: instagramUrl,
      icon: <Instagram className="w-4 h-4" />,
      badgeBg:
        'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white',
    },
    {
      name: 'Facebook',
      url: facebookUrl,
      icon: <Facebook className="w-4 h-4 fill-current" />,
      badgeBg: 'bg-[#1877F2] text-white',
    },
    {
      name: 'TikTok',
      url: tiktokUrl,
      icon: <TikTokIcon className="w-4 h-4" />,
      badgeBg: 'bg-black text-white',
    },
    {
      name: 'Pinterest',
      url: pinterestUrl,
      icon: <PinterestIcon className="w-4 h-4" />,
      badgeBg: 'bg-[#E60023] text-white',
    },
    {
      name: 'YouTube',
      url: youtubeUrl,
      icon: <Youtube className="w-4 h-4 fill-current" />,
      badgeBg: 'bg-[#FF0000] text-white',
    },
  ];

  return (
    <section className="py-14 sm:py-18 bg-[#FCFAF7] border-t border-[#211C1D]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
            <span>Connect & Explore</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-semibold tracking-tight">
            FOLLOW ROSHI’S
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 mt-2 font-sans">
            Join our community across official channels for new collection drops, styling reels, and behind-the-scenes moments.
          </p>
        </div>

        {/* Five Clean Graphical Social Media Tabs/Icons */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-4xl mx-auto">
          {socialTabs.map((platform) => (
            <a
              key={platform.name}
              href={platform.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-4 sm:px-5 py-3 bg-white hover:bg-[#FCFAF7] border border-stone-200 hover:border-[#B91C1C]/40 rounded-xl shadow-2xs hover:shadow-md transition-all duration-200 active:scale-98 cursor-pointer group"
              aria-label={`Open official ROSHI'S ${platform.name} profile`}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${platform.badgeBg} shadow-2xs group-hover:scale-105 transition-transform duration-200`}
              >
                {platform.icon}
              </div>
              <div className="text-left">
                <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block leading-tight">
                  Follow on
                </span>
                <span className="font-serif text-sm font-semibold text-[#211C1D] group-hover:text-[#B91C1C] transition-colors leading-tight block">
                  {platform.name}
                </span>
              </div>
            </a>
          ))}
        </div>

      </div>
    </section>
  );
};
