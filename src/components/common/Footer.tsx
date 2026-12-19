import React from 'react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from './BrandLogo';
import { Instagram, Facebook, Youtube, ShieldCheck, Truck } from 'lucide-react';
import { formatSocialUrl, PinterestIcon, TikTokIcon } from '../../utils/social';

export const Footer: React.FC = () => {
  const { navigate, openSizeGuide, storeSettings } = useStore();

  const instagramUrl = formatSocialUrl('instagram', storeSettings.socialLinks?.instagram);
  const facebookUrl = formatSocialUrl('facebook', storeSettings.socialLinks?.facebook);
  const tiktokUrl = formatSocialUrl('tiktok', storeSettings.socialLinks?.tiktok);
  const pinterestUrl = formatSocialUrl('pinterest', storeSettings.socialLinks?.pinterest);
  const youtubeUrl = formatSocialUrl('youtube', storeSettings.socialLinks?.youtube);

  return (
    <footer className="bg-[#211C1D] text-[#FCFAF7] border-t border-[#7F1D1D]">
      {/* Real-Time Order Tracking & Logistics Bar */}
      <div className="border-b border-stone-800 bg-[#1A1617]/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-stone-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#C9AA72]">
              Live Logistics Dispatch
            </span>
            <span className="text-stone-400 hidden sm:inline">·</span>
            <span className="text-stone-300 font-sans hidden sm:inline">
              Track parcel progression real-time from artisan tailoring to doorstep courier delivery.
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate('order-tracking')}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-stone-900 hover:bg-[#B91C1C] border border-stone-700 hover:border-[#B91C1C] text-white text-xs font-semibold rounded-xs transition-all shadow-xs cursor-pointer group shrink-0"
            title="Search any Order ID or TCS Courier AWB number"
          >
            <Truck className="w-3.5 h-3.5 text-[#C9AA72] group-hover:text-white transition-colors" />
            <span>Track Order</span>
            <span className="text-[9px] px-1.5 py-0.2 bg-[#B91C1C] group-hover:bg-white/20 text-white font-mono font-bold uppercase rounded-xs">
              Live
            </span>
            <span className="text-stone-400 group-hover:text-white group-hover:translate-x-0.5 transition-all">→</span>
          </button>
        </div>
      </div>

      {/* Upper Footer Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 md:py-20">
        {/* Mobile View: Brand Info followed by Combined Compact 3-Column Section (Shop, Help, Company) */}
        <div className="md:hidden space-y-6">
          {/* Mobile Brand Info */}
          <div className="space-y-3">
            <div className="pb-0.5">
              <BrandLogo variant="horizontal" size="sm" theme="dark" />
            </div>
            <p className="text-[11px] text-stone-400 font-sans leading-relaxed">
              Modern ready-made clothing brand serving Pakistan. Effortless contemporary pret, premium hand-finished fabrics, and versatile everyday style for women, men, and kids.
            </p>

            <div className="text-[11px] text-stone-400 space-y-0.5">
              <p>
                <strong className="text-white">Flagship Atelier:</strong> {storeSettings.storeAddress}
              </p>
              <p>
                <strong className="text-white">Customer Concierge:</strong> {storeSettings.contactPhone}
              </p>
              <p>
                <strong className="text-white">Inquiries:</strong> {storeSettings.contactEmail}
              </p>
            </div>

            {/* Official Social Media Channels */}
            <div className="pt-1 flex items-center gap-2">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S Instagram (roshi.pret)"
                title="Instagram: roshi.pret"
              >
                <Instagram className="w-3.5 h-3.5" />
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S Facebook"
                title="Official ROSHI'S Facebook"
              >
                <Facebook className="w-3.5 h-3.5" />
              </a>
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S TikTok (roshis.pret)"
                title="TikTok: roshis.pret"
              >
                <TikTokIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href={pinterestUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S Pinterest (Roshi4305)"
                title="Pinterest: Roshi4305"
              >
                <PinterestIcon className="w-3.5 h-3.5" />
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-7 h-7 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S YouTube (RoshisPret)"
                title="YouTube: RoshisPret"
              >
                <Youtube className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Combined Compact 3-Column Section: Column 1: Shop | Column 2: Help | Column 3: Company */}
          <div className="pt-4 border-t border-stone-800/80">
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              
              {/* Column 1: Shop */}
              <div className="min-w-0">
                <h4 className="font-serif text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#C9AA72] font-semibold mb-2 sm:mb-2.5 truncate">
                  Shop
                </h4>
                <ul className="space-y-1.5 text-[11px] text-stone-300 font-sans leading-snug">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('shop')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Shop All
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('women', undefined, 'women')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Women’s Pret
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('western-wear', undefined, 'western-wear')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Western Wear
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('women', undefined, 'women', 'inner-wear')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 text-stone-300 cursor-pointer"
                    >
                      Women’s Innerwear
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('men', undefined, 'men')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Men’s Essentials
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('kids', undefined, 'kids')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Kids Collection
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('new-arrivals')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      New Arrivals
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('collections')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Collections
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('sale')}
                      className="text-[#C9AA72] hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Seasonal Sale
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 2: Help */}
              <div className="min-w-0">
                <h4 className="font-serif text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#C9AA72] font-semibold mb-2 sm:mb-2.5 truncate">
                  Help
                </h4>
                <ul className="space-y-1.5 text-[11px] text-stone-300 font-sans leading-snug">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('contact')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Contact Us
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('shipping-policy')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Shipping & Delivery
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('return-policy')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Returns & Exchanges
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => openSizeGuide()}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Size Guide
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('faq')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      FAQs
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('order-tracking')}
                      className="inline-flex items-center gap-1 text-stone-300 hover:text-white transition-colors group cursor-pointer text-left py-0.5 w-full"
                      title="Search any Order ID or tracking code for live parcel telemetry"
                    >
                      <Truck className="w-3 h-3 text-[#C9AA72] group-hover:text-white transition-colors shrink-0" />
                      <span className="font-semibold text-white truncate">Track Order</span>
                      <span className="text-[8px] px-1 py-0.2 bg-[#B91C1C] text-white font-mono font-bold uppercase rounded-xs shrink-0">
                        Live
                      </span>
                    </button>
                  </li>
                </ul>
              </div>

              {/* Column 3: Company */}
              <div className="min-w-0">
                <h4 className="font-serif text-[11px] sm:text-xs tracking-[0.14em] uppercase text-[#C9AA72] font-semibold mb-2 sm:mb-2.5 truncate">
                  Company
                </h4>
                <ul className="space-y-1.5 text-[11px] text-stone-300 font-sans leading-snug">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('about')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      About Us
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('about')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Our Story & Craft
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('contact')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Contact
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('privacy-policy')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate('terms')}
                      className="hover:text-white transition-colors text-left block w-full py-0.5 cursor-pointer"
                    >
                      Terms & Conditions
                    </button>
                  </li>
                  <li className="pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('admin')}
                      className="inline-flex items-center gap-1 text-stone-400 hover:text-white transition-colors text-left py-0.5 w-full cursor-pointer"
                    >
                      <ShieldCheck className="w-3 h-3 text-[#C9AA72] shrink-0" />
                      <span className="truncate">Admin Dashboard</span>
                    </button>
                  </li>
                </ul>
              </div>

            </div>
          </div>
        </div>

        {/* Desktop View: Unmodified Upper Footer Columns (hidden on mobile, visible from md up) */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-5 gap-10">
          
          {/* Column 1: Brand Info (2 columns wide on desktop) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="pb-1">
              <BrandLogo variant="horizontal" size="md" theme="dark" />
            </div>
            <p className="text-xs text-stone-400 font-sans leading-relaxed max-w-sm">
              Modern ready-made clothing brand serving the Pakistan market. Celebrating effortless contemporary pret, premium hand-finished fabrics, and versatile everyday style for women, men, and kids.
            </p>

            <div className="pt-2 text-xs text-stone-400 space-y-1">
              <p>
                <strong className="text-white">Flagship Atelier:</strong> {storeSettings.storeAddress}
              </p>
              <p>
                <strong className="text-white">Customer Concierge:</strong> {storeSettings.contactPhone}
              </p>
              <p>
                <strong className="text-white">Inquiries:</strong> {storeSettings.contactEmail}
              </p>
            </div>

            {/* Official Social Media Channels */}
            <div className="pt-3">
              <p className="text-[11px] uppercase tracking-wider text-stone-300 font-semibold mb-2">
                Connect With Us
              </p>
              <div className="flex items-center gap-2.5">
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                  aria-label="Official ROSHI'S Instagram (roshi.pret)"
                  title="Instagram: roshi.pret"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                  aria-label="Official ROSHI'S Facebook"
                  title="Official ROSHI'S Facebook"
                >
                  <Facebook className="w-4 h-4" />
                </a>
                <a
                  href={tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                  aria-label="Official ROSHI'S TikTok (roshis.pret)"
                  title="TikTok: roshis.pret"
                >
                  <TikTokIcon className="w-4 h-4" />
                </a>
                <a
                  href={pinterestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                  aria-label="Official ROSHI'S Pinterest (Roshi4305)"
                  title="Pinterest: Roshi4305"
                >
                  <PinterestIcon className="w-4 h-4" />
                </a>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-8 h-8 rounded-full bg-stone-900 border border-stone-800 flex items-center justify-center text-stone-300 hover:text-[#C9AA72] hover:border-[#C9AA72] transition-colors"
                  aria-label="Official ROSHI'S YouTube (RoshisPret)"
                  title="YouTube: RoshisPret"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: SHOP */}
          <div>
            <h4 className="font-serif text-sm tracking-[0.18em] uppercase text-[#C9AA72] font-semibold mb-4">
              Shop
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-300 font-sans">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('shop')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shop All
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('women', undefined, 'women')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Women’s Pret
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('western-wear', undefined, 'western-wear')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Western Wear
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('women', undefined, 'women', 'inner-wear')}
                  className="hover:text-white transition-colors text-stone-300 cursor-pointer"
                >
                  Women’s Innerwear
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('men', undefined, 'men')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Men’s Essentials
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('kids', undefined, 'kids')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Kids Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('new-arrivals')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  New Arrivals
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('collections')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Collections
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('sale')}
                  className="text-[#C9AA72] hover:text-white transition-colors cursor-pointer"
                >
                  Seasonal Sale
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: HELP */}
          <div>
            <h4 className="font-serif text-sm tracking-[0.18em] uppercase text-[#C9AA72] font-semibold mb-4">
              Help
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-300 font-sans">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('shipping-policy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shipping & Delivery
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('return-policy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Returns & Exchanges
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openSizeGuide()}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Size Guide
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('order-tracking')}
                  className="inline-flex items-center gap-2 text-stone-300 hover:text-white transition-colors group cursor-pointer"
                  title="Search any Order ID or tracking code for live parcel telemetry"
                >
                  <Truck className="w-3.5 h-3.5 text-[#C9AA72] group-hover:text-white transition-colors shrink-0" />
                  <span className="font-semibold text-white">Track Order</span>
                  <span className="text-[9px] px-1.5 py-0.2 bg-[#B91C1C] text-white font-mono font-bold uppercase rounded-xs">
                    Live
                  </span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: COMPANY & ADMIN */}
          <div>
            <h4 className="font-serif text-sm tracking-[0.18em] uppercase text-[#C9AA72] font-semibold mb-4">
              Company
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-300 font-sans">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Our Story & Craft
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('privacy-policy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Terms & Conditions
                </button>
              </li>
              <li className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('admin')}
                  className="inline-flex items-center gap-1.5 text-stone-400 hover:text-white transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Admin Dashboard</span>
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Payment Assurance row */}
        <div className="mt-8 md:mt-12 pt-4 md:pt-6 border-t border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-stone-400">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-3">
            <span className="text-[11px] uppercase tracking-wider text-stone-400">
              Accepted In Pakistan:
            </span>
            {storeSettings.allowCashOnDelivery !== false && (
              <span className="px-2 py-1 bg-stone-900 border border-stone-800 text-[10px] text-stone-300 font-mono">
                Cash on Delivery (COD)
              </span>
            )}
            {storeSettings.allowBankTransfer === true && (
              <span className="px-2 py-1 bg-stone-900 border border-stone-800 text-[10px] text-stone-300 font-mono">
                Direct Bank Transfer
              </span>
            )}
            {storeSettings.allowOnlineCard === true && (
              <span className="px-2 py-1 bg-stone-900 border border-stone-800 text-[10px] text-stone-300 font-mono">
                Debit / Credit Card
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-[#C9AA72] transition-colors"
              aria-label="Official ROSHI'S Instagram (roshi.pret)"
              title="Instagram: roshi.pret"
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-[#C9AA72] transition-colors"
              aria-label="Official ROSHI'S Facebook"
              title="Official ROSHI'S Facebook"
            >
              <Facebook className="w-4 h-4" />
            </a>
            <a
              href={tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-[#C9AA72] transition-colors"
              aria-label="Official ROSHI'S TikTok (roshis.pret)"
              title="TikTok: roshis.pret"
            >
              <TikTokIcon className="w-4 h-4" />
            </a>
            <a
              href={pinterestUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-[#C9AA72] transition-colors"
              aria-label="Official ROSHI'S Pinterest (Roshi4305)"
              title="Pinterest: Roshi4305"
            >
              <PinterestIcon className="w-4 h-4" />
            </a>
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-400 hover:text-[#C9AA72] transition-colors"
              aria-label="Official ROSHI'S YouTube (RoshisPret)"
              title="YouTube: RoshisPret"
            >
              <Youtube className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Bottom copyright & quick accessibility links */}
        <div className="mt-6 pt-6 border-t border-stone-800/60 text-center text-[11px] text-stone-500 font-sans flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© 2026 ROSHI’S READY TO WEAR. All Rights Reserved. Ready-Made Clothing Pakistan.</span>
          <div className="flex items-center gap-4 text-stone-400">
            <button
              onClick={() => navigate('order-tracking')}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer font-medium"
            >
              <Truck className="w-3.5 h-3.5 text-[#C9AA72]" />
              <span className="text-stone-300 hover:text-white">Track Order</span>
            </button>
            <span>·</span>
            <button
              onClick={() => navigate('contact')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Customer Care
            </button>
            <span>·</span>
            <button
              onClick={() => openSizeGuide()}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Size Guide
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
