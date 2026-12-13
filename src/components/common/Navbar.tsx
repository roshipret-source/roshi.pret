import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { ActiveView, ProductCategory } from '../../types';
import { BrandLogo } from './BrandLogo';
import { formatSocialUrl, PinterestIcon, TikTokIcon } from '../../utils/social';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  X,
  ShieldCheck,
  ChevronRight,
  Instagram,
  Facebook,
  Youtube,
  Truck,
  MessageSquare,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    cartCount,
    wishlist,
    activeView,
    filters,
    navigate,
    searchQuery,
    setSearchQuery,
    storeSettings,
    isSupportChatOpen,
    setIsSupportChatOpen,
  } = useStore();

  const instagramUrl = formatSocialUrl('instagram', storeSettings.socialLinks?.instagram);
  const facebookUrl = formatSocialUrl('facebook', storeSettings.socialLinks?.facebook);
  const tiktokUrl = formatSocialUrl('tiktok', storeSettings.socialLinks?.tiktok);
  const pinterestUrl = formatSocialUrl('pinterest', storeSettings.socialLinks?.pinterest);
  const youtubeUrl = formatSocialUrl('youtube', storeSettings.socialLinks?.youtube);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Re-render navbar on hash or popstate change to keep active nav strictly synced
  const [, setNavEpoch] = useState(0);

  useEffect(() => {
    const handleNavEvent = () => setNavEpoch((n) => n + 1);
    window.addEventListener('hashchange', handleNavEvent);
    window.addEventListener('popstate', handleNavEvent);
    return () => {
      window.removeEventListener('hashchange', handleNavEvent);
      window.removeEventListener('popstate', handleNavEvent);
    };
  }, []);

  // Official WhatsApp helpline URL for header (Mobile: 03087779147 / 923087779147)
  const headerWhatsappNumber = '923087779147';
  const headerWhatsappMsg = encodeURIComponent("Hello Roshi's Concierge, I would like to inquire about products and assistance.");
  const mobileWhatsappHref = `https://wa.me/${headerWhatsappNumber}?text=${headerWhatsappMsg}`;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('shop');
      setSearchOpen(false);
      setMobileMenuOpen(false);
    }
  };

  interface NavItemDef {
    label: string;
    view: ActiveView;
    category?: ProductCategory;
    key: string;
  }

  // Desktop Top Navigation Configuration (Two-Line Structure)
  const primaryDesktopItems: NavItemDef[] = [
    { label: 'HOME', view: 'home', key: 'home' },
    { label: 'MEN', view: 'men', category: 'men', key: 'men' },
    { label: 'WOMEN', view: 'women', category: 'women', key: 'women' },
    { label: 'WESTERN', view: 'western-wear', category: 'western-wear', key: 'western-wear' },
    { label: 'KIDS', view: 'kids', category: 'kids', key: 'kids' },
  ];

  const secondaryDesktopItems: NavItemDef[] = [
    { label: 'HAIR CARE', view: 'herbal-oil', category: 'herbal-oil', key: 'herbal-oil' },
    { label: 'OTHER ACCESSORIES', view: 'accessories', category: 'accessories', key: 'accessories' },
    { label: 'SALE', view: 'sale', key: 'sale' },
  ];

  // Mobile Top Navigation Configuration (Exact Two-Line Structure)
  const mobilePrimaryItems: NavItemDef[] = [
    { label: 'HOME', view: 'home', key: 'home' },
    { label: 'MEN', view: 'men', category: 'men', key: 'men' },
    { label: 'WOMEN', view: 'women', category: 'women', key: 'women' },
    { label: 'WESTERN WEAR', view: 'western-wear', category: 'western-wear', key: 'western-wear' },
    { label: 'KIDS', view: 'kids', category: 'kids', key: 'kids' },
  ];

  const mobileSecondaryItems: NavItemDef[] = [
    { label: 'HAIR CARE', view: 'herbal-oil', category: 'herbal-oil', key: 'herbal-oil' },
    { label: 'OTHER ACCESSORIES', view: 'accessories', category: 'accessories', key: 'accessories' },
    { label: 'SALE', view: 'sale', key: 'sale' },
  ];

  // Full unified navigation list (Preserves exact order for mobile & drawers)
  const navItems: NavItemDef[] = [...mobilePrimaryItems, ...mobileSecondaryItems];

  // Determine single active navigation key based on current page/route
  // STRICT RULE: At most ONE navigation tab can be active / RED at any given time.
  const activeNavKey = (() => {
    // 1. Non-category standalone views: NO category tab should be active/red
    if (
      activeView === 'checkout' ||
      activeView === 'admin' ||
      activeView === 'cart' ||
      activeView === 'account' ||
      activeView === 'wishlist' ||
      activeView === 'about' ||
      activeView === 'contact' ||
      activeView === 'order-success' ||
      activeView === 'order-tracking' ||
      activeView === 'product-detail'
    ) {
      return null;
    }

    // 2. Direct activeView match (highest priority from Store state)
    if (activeView === 'home') return 'home';
    if (activeView === 'sale') return 'sale';
    if (activeView === 'men') return 'men';
    if (activeView === 'women') return 'women';
    if (activeView === 'western-wear') return 'western-wear';
    if (activeView === 'kids') return 'kids';
    if (activeView === 'herbal-oil') return 'herbal-oil';
    if (activeView === 'accessories') return 'accessories';

    // 3. If in generic shop view, match strictly by selected category filter
    if (activeView === 'shop') {
      if (filters.category === 'men') return 'men';
      if (filters.category === 'women') return 'women';
      if (filters.category === 'western-wear') return 'western-wear';
      if (filters.category === 'kids') return 'kids';
      if (filters.category === 'herbal-oil') return 'herbal-oil';
      if (filters.category === 'accessories') return 'accessories';
      return null;
    }

    // 4. URL fallback for direct URL opening or page refresh
    if (typeof window !== 'undefined') {
      const raw = (window.location.pathname || '') + (window.location.hash || '');
      const lower = raw.toLowerCase();

      // Standalone URLs -> no active category tab
      if (
        lower.includes('/checkout') || lower.includes('#checkout') ||
        lower.includes('/order-success') || lower.includes('#order-success') ||
        lower.includes('/cart') || lower.includes('#cart') ||
        lower.includes('/account') || lower.includes('#account') ||
        lower.includes('/wishlist') || lower.includes('#wishlist') ||
        lower.includes('/admin') || lower.includes('#admin') ||
        lower.includes('/about') || lower.includes('#about') ||
        lower.includes('/contact') || lower.includes('#contact') ||
        lower.includes('/product') || lower.includes('#product')
      ) {
        return null;
      }

      // Check Sale page
      if (lower.includes('/sale') || lower.includes('#/sale') || lower.includes('#sale')) {
        return 'sale';
      }

      // Check Accessories first (before men/women to avoid accessories/jewelry/men matching men)
      if (lower.includes('/accessories') || lower.includes('#/accessories') || lower.includes('#accessories')) {
        return 'accessories';
      }

      // Check Western Wear
      if (
        lower.includes('/western-wear') || lower.includes('#/western-wear') ||
        lower.includes('/western') || lower.includes('#western')
      ) {
        return 'western-wear';
      }

      // Check Hair Care
      if (
        lower.includes('/hair-care') || lower.includes('#/hair-care') ||
        lower.includes('/herbal-oil') || lower.includes('#/herbal-oil') ||
        lower.includes('/haircare') || lower.includes('#haircare')
      ) {
        return 'herbal-oil';
      }

      // Check Kids
      if (lower.includes('/kids') || lower.includes('#/kids') || lower.includes('#kids')) {
        return 'kids';
      }

      // Check Women (excluding accessories)
      if (!lower.includes('accessories') && (lower.includes('/women') || lower.includes('#/women') || lower.includes('#women'))) {
        return 'women';
      }

      // Check Men (excluding accessories and women)
      if (!lower.includes('accessories') && !lower.includes('women') && (lower.includes('/men') || lower.includes('#/men') || lower.includes('#men'))) {
        return 'men';
      }

      // Check Home: only exact home paths/hashes, NOT any '#' followed by other routes
      if (
        lower === '' ||
        lower === '/' ||
        lower === '#' ||
        lower === '#/' ||
        lower === '#home' ||
        lower === '#/home'
      ) {
        return 'home';
      }
    }

    return null;
  })();

  return (
    <>
      {/* Top Announcement Bar with Social Accounts */}
      {storeSettings.announcementEnabled && storeSettings.announcementText && (
        <div className="bg-[#211C1D] text-[#FCFAF7] border-b border-[#7F1D1D]/40 text-[10px] sm:text-[11px] py-1.5 px-4 tracking-wider uppercase font-sans">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="hidden md:flex items-center gap-3 text-stone-300">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S Instagram (roshi.pret)"
                title="Instagram: roshi.pret"
              >
                <Instagram className="w-3 h-3" />
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S Facebook"
                title="Official ROSHI'S Facebook"
              >
                <Facebook className="w-3 h-3" />
              </a>
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S TikTok (roshis.pret)"
                title="TikTok: roshis.pret"
              >
                <TikTokIcon className="w-3 h-3" />
              </a>
              <a
                href={pinterestUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S Pinterest (Roshi4305)"
                title="Pinterest: Roshi4305"
              >
                <PinterestIcon className="w-3 h-3" />
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#C9AA72] transition-colors"
                aria-label="Official ROSHI'S YouTube (RoshisPret)"
                title="YouTube: RoshisPret"
              >
                <Youtube className="w-3 h-3" />
              </a>
            </div>
            <div className="mx-auto text-center font-medium tracking-[0.14em] text-[10px] sm:text-[11px] text-[#FCFAF7]">
              {storeSettings.announcementText}
            </div>
            <div className="hidden md:flex items-center gap-2 text-[10px] sm:text-[10.5px] text-[#C9AA72] font-mono">
              <span>🇵🇰 PAKISTAN ATELIER</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 bg-[#FCFAF7]/98 backdrop-blur-md border-b border-[#211C1D]/10 transition-all duration-200">
        
        {/* Row 1: Left Utilities (Search + Fixed AI Support below Search), Centered Brand Wordmark, Right Utilities */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-4 min-h-[84px] sm:min-h-[92px]">
            
            {/* Left Utility: (Mobile: WhatsApp -> Search -> AI Support stacked cleanly; Desktop: Search -> AI Support) */}
            <div className="justify-self-start flex flex-col items-start justify-center gap-1 sm:gap-1.5 z-10 shrink-0">
              {/* Mobile View (< 640px) */}
              <div className="flex flex-col items-start justify-center sm:hidden gap-1">
                <div className="flex items-center gap-1.5">
                  {/* WhatsApp Button directly above Search */}
                  <a
                    href={mobileWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center p-0.5 text-[#25D366] hover:text-[#20ba59] active:scale-95 transition-all group"
                    aria-label="WhatsApp (03087779147)"
                    title="Contact WhatsApp: 03087779147"
                  >
                    <svg
                      className="w-4.5 h-4.5 fill-current"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path d="M17.472 14.382c-.301-.15-1.78-.879-2.056-.979-.276-.1-.476-.15-.676.15-.2.301-.776.979-.952 1.18-.175.2-.35.226-.651.075-.301-.15-1.272-.469-2.423-1.496-.896-.799-1.501-1.787-1.677-2.088-.175-.301-.019-.464.132-.614.135-.135.301-.35.451-.526.15-.175.2-.301.3-.501.1-.2.05-.376-.025-.526-.075-.15-.676-1.63-.927-2.233-.244-.587-.492-.507-.676-.516l-.576-.01c-.2 0-.526.075-.802.376-.276.301-1.053 1.028-1.053 2.508 0 1.48 1.078 2.909 1.229 3.109.15.2 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.635.722.23 1.378.197 1.898.12.579-.087 1.78-.727 2.03-1.43.251-.702.251-1.304.175-1.43-.075-.125-.276-.2-.576-.35z" />
                      <path d="M12.004 2C6.48 2 2 6.48 2 12.004c0 1.947.56 3.766 1.53 5.308L2 22l4.82-1.503c1.486.88 3.22 1.39 5.184 1.39 5.524 0 10.004-4.48 10.004-10.004C22.008 6.48 17.528 2 12.004 2zm0 18.232c-1.688 0-3.25-.494-4.57-1.345l-.328-.21-2.859.892.898-2.79-.228-.344c-.95-1.433-1.5-3.136-1.5-4.945 0-4.708 3.83-8.538 8.587-8.538 4.757 0 8.587 3.83 8.587 8.538 0 4.708-3.83 8.538-8.587 8.538z" />
                    </svg>
                  </a>

                  {/* Mobile Menu Button */}
                  <button
                    onClick={() => setMobileMenuOpen(true)}
                    className="p-0.5 text-[#211C1D] hover:text-[#B91C1C] md:hidden transition-colors"
                    aria-label="Open mobile menu"
                  >
                    <Menu className="w-4.5 h-4.5" />
                  </button>
                </div>

                {/* Search Option directly below WhatsApp */}
                <button
                  onClick={() => setSearchOpen(!searchOpen)}
                  className="flex items-center gap-1 p-0.5 text-[#211C1D] hover:text-[#B91C1C] transition-colors rounded-md group"
                  aria-label="Search"
                  title="Search products"
                >
                  <Search className="w-4 h-4 text-[#211C1D] group-hover:text-[#B91C1C] transition-colors shrink-0" />
                  <span className="font-sans text-[9.5px] tracking-wider uppercase text-stone-700 group-hover:text-[#B91C1C]">
                    Search
                  </span>
                </button>

                {/* AI Support Button fixed directly below Search */}
                <button
                  type="button"
                  onClick={() => setIsSupportChatOpen(!isSupportChatOpen)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[8.5px] font-semibold tracking-wider uppercase whitespace-nowrap transition-all cursor-pointer select-none ${
                    isSupportChatOpen
                      ? 'bg-[#B91C1C] text-white border-[#C9AA72]'
                      : 'bg-[#211C1D] hover:bg-[#B91C1C] text-white border-[#C9AA72]/70'
                  }`}
                  aria-label="Open Live Support AI Chat"
                  title="Live AI Concierge & FAQ Support"
                >
                  <span className="relative flex items-center justify-center shrink-0">
                    <MessageSquare className="w-2.5 h-2.5 text-[#C9AA72]" />
                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 border border-[#211C1D]" />
                  </span>
                  <span>AI Support</span>
                </button>
              </div>

              {/* Desktop View: Standard Search Button + AI Support directly below Search (screens >= 640px) */}
              <div className="hidden sm:flex flex-col items-start justify-center gap-1.5">
                <button
                  onClick={() => setSearchOpen(!searchOpen)}
                  className="flex items-center gap-1.5 py-0.5 px-1 text-xs text-[#211C1D] hover:text-[#B91C1C] transition-colors rounded-md group cursor-pointer"
                  aria-label="Search"
                  title="Search products"
                >
                  <Search className="w-4 h-4 text-[#211C1D] group-hover:text-[#B91C1C] transition-colors shrink-0" />
                  <span className="font-sans text-[11px] tracking-wider uppercase">Search</span>
                </button>

                {/* AI Support Button fixed just below Search */}
                <button
                  type="button"
                  onClick={() => setIsSupportChatOpen(!isSupportChatOpen)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold tracking-wider uppercase whitespace-nowrap shadow-2xs transition-all cursor-pointer select-none ${
                    isSupportChatOpen
                      ? 'bg-[#B91C1C] text-white border-[#C9AA72]'
                      : 'bg-[#211C1D] hover:bg-[#B91C1C] text-white border-[#C9AA72]/70'
                  }`}
                  aria-label="Open Live Support AI Chat"
                  title="Live AI Concierge & FAQ Support"
                >
                  <span className="relative flex items-center justify-center shrink-0">
                    <MessageSquare className="w-3 h-3 text-[#C9AA72]" />
                    <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 border border-[#211C1D]"></span>
                    </span>
                  </span>
                  <span>AI Support</span>
                </button>
              </div>
            </div>

            {/* CENTER BRAND LOGO: Main visual focus matching uploaded identity */}
            <div className="justify-self-center flex flex-col items-center justify-center py-0.5">
              <a
                href="#/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('home');
                }}
                className="group transform transition-transform hover:scale-[1.02]"
                aria-label="ROSHI’S READY TO WEAR"
              >
                <BrandLogo variant="full" size="md" theme="light" />
              </a>
            </div>

            {/* Right Utilities: Wishlist, Account, Cart Bag in original positions */}
            <div className="justify-self-end flex items-center justify-end gap-1 sm:gap-2.5 z-10 shrink-0">
              {/* Wishlist */}
              <button
                onClick={() => navigate('wishlist')}
                className="relative p-1.5 text-[#211C1D] hover:text-[#B91C1C] transition-colors"
                aria-label="Wishlist"
                title="Wishlist"
              >
                <Heart className="w-4 h-4" />
                {wishlist.length > 0 && (
                  <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-[#B91C1C] text-white text-[9px] font-mono flex items-center justify-center rounded-full">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Account */}
              <button
                onClick={() => navigate('account')}
                className="p-1.5 text-[#211C1D] hover:text-[#B91C1C] transition-colors hidden sm:block"
                aria-label="Customer account"
                title="Customer account"
              >
                <User className="w-4 h-4" />
              </button>

              {/* Admin Panel Icon (Accessible on both desktop and mobile, secure & non-intrusive) */}
              <button
                onClick={() => navigate('admin')}
                className="p-1.5 text-[#211C1D] hover:text-[#B91C1C] transition-all rounded-xs hover:bg-stone-100/70 active:scale-95 group relative"
                aria-label="Admin Dashboard"
                title="Admin Dashboard (Store Control Center)"
              >
                <ShieldCheck className="w-4 h-4 text-[#211C1D] group-hover:text-[#B91C1C] transition-colors" />
                <span className="sr-only">Admin Dashboard</span>
              </button>

              {/* Cart Bag */}
              <button
                onClick={() => navigate('cart')}
                className="relative flex items-center gap-1.5 py-1.5 px-2.5 sm:px-3 bg-[#B91C1C] text-white hover:bg-[#7F1D1D] rounded-xs transition-colors ml-0.5"
                aria-label="View shopping bag"
                title="Shopping bag"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#C9AA72]" />
                <span className="text-xs font-mono font-medium">{cartCount}</span>
              </button>

              {/* Desktop Header Social Links */}
              <div className="hidden lg:flex items-center gap-2 pl-2.5 ml-1 border-l border-stone-300/80">
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-[#211C1D]/75 hover:text-[#B91C1C] transition-colors"
                  aria-label="Official ROSHI'S Instagram (roshi.pret)"
                  title="Instagram: roshi.pret"
                >
                  <Instagram className="w-3.5 h-3.5" />
                </a>
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-[#211C1D]/75 hover:text-[#B91C1C] transition-colors"
                  aria-label="Official ROSHI'S Facebook"
                  title="Official ROSHI'S Facebook"
                >
                  <Facebook className="w-3.5 h-3.5" />
                </a>
                <a
                  href={tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-[#211C1D]/75 hover:text-[#B91C1C] transition-colors"
                  aria-label="Official ROSHI'S TikTok (roshis.pret)"
                  title="TikTok: roshis.pret"
                >
                  <TikTokIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={pinterestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-[#211C1D]/75 hover:text-[#B91C1C] transition-colors"
                  aria-label="Official ROSHI'S Pinterest (Roshi4305)"
                  title="Pinterest: Roshi4305"
                >
                  <PinterestIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1 text-[#211C1D]/75 hover:text-[#B91C1C] transition-colors"
                  aria-label="Official ROSHI'S YouTube (RoshisPret)"
                  title="YouTube: RoshisPret"
                >
                  <Youtube className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

          </div>
        </div>

        {/* Row 2: Navigation Container (Desktop: Two-Line Structure | Mobile: Single Swipeable Row) */}
        <div className="border-t border-[#211C1D]/10 bg-[#FCFAF7] shadow-2xs">
          <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8">
            
            {/* MOBILE VIEW (Exact Two-Line Center-Aligned Layout) */}
            <nav
              aria-label="Mobile Website Navigation"
              className="flex md:hidden flex-col items-center justify-center py-1.5 px-0.5 w-full"
            >
              {/* FIRST LINE: HOME | MEN | WOMEN | WESTERN WEAR | KIDS */}
              <div className="flex items-center justify-center gap-1 min-[360px]:gap-1.5 min-[400px]:gap-2 py-0.5 w-full flex-nowrap whitespace-nowrap overflow-x-hidden">
                {mobilePrimaryItems.map((item, idx) => {
                  const isActive = activeNavKey === item.key;
                  return (
                    <React.Fragment key={item.key}>
                      <button
                        onClick={() => {
                          if (item.category) {
                            navigate(item.view, undefined, item.category);
                          } else {
                            navigate(item.view);
                          }
                        }}
                        className={`text-[9.5px] min-[360px]:text-[10px] min-[400px]:text-[11px] tracking-[0.03em] uppercase font-medium whitespace-nowrap transition-colors relative py-1 px-1 cursor-pointer shrink-0 ${
                          isActive
                            ? 'text-[#B91C1C] font-bold'
                            : 'text-[#211C1D]/80 hover:text-[#B91C1C]'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#B91C1C] rounded-full" />
                        )}
                      </button>

                      {/* Subtle divider between items */}
                      {idx < mobilePrimaryItems.length - 1 && (
                        <span
                          className="text-stone-300 text-[9px] select-none shrink-0"
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* SECOND LINE — CENTER ALIGNED: HAIR CARE | OTHER ACCESSORIES */}
              <div className="flex items-center justify-center gap-2 min-[360px]:gap-2.5 min-[400px]:gap-3 py-0.5 w-full flex-nowrap whitespace-nowrap">
                {mobileSecondaryItems.map((item, idx) => {
                  const isActive = activeNavKey === item.key;
                  return (
                    <React.Fragment key={item.key}>
                      <button
                        onClick={() => {
                          if (item.category) {
                            navigate(item.view, undefined, item.category);
                          } else {
                            navigate(item.view);
                          }
                        }}
                        className={`text-[9.5px] min-[360px]:text-[10px] min-[400px]:text-[11px] tracking-[0.03em] uppercase font-medium whitespace-nowrap transition-colors relative py-1 px-1.5 cursor-pointer shrink-0 ${
                          isActive
                            ? 'text-[#B91C1C] font-bold'
                            : 'text-[#211C1D]/80 hover:text-[#B91C1C]'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#B91C1C] rounded-full" />
                        )}
                      </button>

                      {/* Subtle divider between items */}
                      {idx < mobileSecondaryItems.length - 1 && (
                        <span
                          className="text-stone-300 text-[9px] select-none shrink-0"
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </nav>

            {/* DESKTOP VIEW (Exact Two-Line Center-Aligned Layout) */}
            <nav
              aria-label="Desktop Website Navigation"
              className="hidden md:flex flex-col items-center justify-center py-2"
            >
              {/* FIRST LINE: HOME | MEN | WOMEN | WESTERN | KIDS */}
              <div className="flex items-center justify-center gap-3.5 lg:gap-5 py-0.5 flex-nowrap whitespace-nowrap">
                {primaryDesktopItems.map((item, idx) => {
                  const isActive = activeNavKey === item.key;
                  return (
                    <React.Fragment key={item.key}>
                      <button
                        onClick={() => {
                          if (item.category) {
                            navigate(item.view, undefined, item.category);
                          } else {
                            navigate(item.view);
                          }
                        }}
                        className={`text-[11px] lg:text-xs tracking-[0.14em] uppercase font-medium whitespace-nowrap transition-colors relative py-1 px-1.5 cursor-pointer ${
                          isActive
                            ? 'text-[#B91C1C] font-bold'
                            : 'text-[#211C1D]/80 hover:text-[#B91C1C]'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#B91C1C] rounded-full" />
                        )}
                      </button>

                      {/* Subtle divider between items */}
                      {idx < primaryDesktopItems.length - 1 && (
                        <span
                          className="text-stone-300 text-[10px] select-none"
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* SECOND LINE — CENTER ALIGNED: HAIR CARE | OTHER ACCESSORIES */}
              <div className="flex items-center justify-center gap-3.5 lg:gap-5 py-0.5 flex-nowrap whitespace-nowrap">
                {secondaryDesktopItems.map((item, idx) => {
                  const isActive = activeNavKey === item.key;
                  return (
                    <React.Fragment key={item.key}>
                      <button
                        onClick={() => {
                          if (item.category) {
                            navigate(item.view, undefined, item.category);
                          } else {
                            navigate(item.view);
                          }
                        }}
                        className={`text-[11px] lg:text-xs tracking-[0.14em] uppercase font-medium whitespace-nowrap transition-colors relative py-1 px-1.5 cursor-pointer ${
                          isActive
                            ? 'text-[#B91C1C] font-bold'
                            : 'text-[#211C1D]/80 hover:text-[#B91C1C]'
                        }`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[#B91C1C] rounded-full" />
                        )}
                      </button>

                      {/* Subtle divider between items */}
                      {idx < secondaryDesktopItems.length - 1 && (
                        <span
                          className="text-stone-300 text-[10px] select-none"
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </nav>

          </div>
        </div>

        {/* Search Bar Dropdown */}
        {searchOpen && (
          <div className="border-t border-[#211C1D]/10 bg-[#FCFAF7] px-4 py-3 animate-in fade-in duration-200">
            <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search kurtas, raw silk, co-ords, pret sets, herbal oil..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="w-full pl-9 pr-4 py-2 bg-white border border-[#211C1D]/20 text-xs sm:text-sm focus:outline-none focus:border-[#B91C1C] font-sans"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-medium hover:bg-[#7F1D1D] transition-colors"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 text-stone-500 hover:text-stone-900"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Slide-over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer content */}
          <div className="relative ml-auto w-full max-w-xs bg-[#FCFAF7] h-full shadow-2xl flex flex-col z-10 p-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-5 border-b border-[#211C1D]/10">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('home');
                  setMobileMenuOpen(false);
                }}
                className="block"
                aria-label="ROSHI’S READY TO WEAR"
              >
                <BrandLogo variant="horizontal" size="sm" theme="light" />
              </a>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-[#211C1D] hover:text-[#B91C1C]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Nav Links */}
            <nav className="flex flex-col py-6 space-y-4">
              {navItems.map((item) => {
                const isActive = activeNavKey === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      if (item.category) {
                        navigate(item.view, undefined, item.category);
                      } else {
                        navigate(item.view);
                      }
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center justify-between text-left text-xs tracking-[0.16em] uppercase py-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[#B91C1C] font-bold'
                        : 'text-[#211C1D] hover:text-[#B91C1C]'
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span>{item.label}</span>
                    <ChevronRight className={`w-4 h-4 ${isActive ? 'text-[#B91C1C]' : 'text-stone-400'}`} />
                  </button>
                );
              })}

              <div className="pt-4 border-t border-[#211C1D]/10 flex flex-col space-y-3">
                <button
                  onClick={() => {
                    navigate('women', undefined, 'women', 'Bottom');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left text-xs tracking-wider uppercase text-stone-700 hover:text-[#B91C1C] flex items-center justify-between cursor-pointer"
                >
                  <span>Women’s Bottoms</span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-[#B91C1C]/10 text-[#B91C1C] font-semibold tracking-wider">NEW</span>
                </button>
                <button
                  onClick={() => {
                    navigate('women', undefined, 'women', 'Innerwear');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left text-xs tracking-wider uppercase text-stone-700 hover:text-[#B91C1C] flex items-center justify-between cursor-pointer"
                >
                  <span>Women’s Innerwear</span>
                  <span className="text-[9px] px-1.5 py-0.5 bg-[#B91C1C]/10 text-[#B91C1C] font-semibold tracking-wider">NEW</span>
                </button>
                <button
                  onClick={() => {
                    navigate('shop');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left text-xs tracking-wider uppercase text-stone-600 hover:text-stone-900"
                >
                  All Products
                </button>
                <button
                  onClick={() => {
                    navigate('about');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left text-xs tracking-wider uppercase text-stone-600 hover:text-stone-900"
                >
                  About ROSHI’S
                </button>
                <button
                  onClick={() => {
                    navigate('contact');
                    setMobileMenuOpen(false);
                  }}
                  className="text-left text-xs tracking-wider uppercase text-stone-600 hover:text-stone-900"
                >
                  Contact Us
                </button>
              </div>

              {/* Mobile Social Media Channels */}
              <div className="pt-4 mt-2 border-t border-[#211C1D]/10">
                <span className="text-[10px] tracking-[0.16em] uppercase font-semibold text-stone-500 block mb-2">
                  Follow ROSHI’S
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C]/40 text-[#211C1D] text-[10.5px] font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S Instagram (roshi.pret)"
                    title="Instagram: roshi.pret"
                  >
                    <Instagram className="w-3.5 h-3.5 text-[#E1306C]" />
                    <span className="truncate">Instagram</span>
                  </a>
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C]/40 text-[#211C1D] text-[10.5px] font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S Facebook"
                    title="Official ROSHI'S Facebook"
                  >
                    <Facebook className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span className="truncate">Facebook</span>
                  </a>
                  <a
                    href={tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C]/40 text-[#211C1D] text-[10.5px] font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S TikTok (roshis.pret)"
                    title="TikTok: roshis.pret"
                  >
                    <TikTokIcon className="w-3.5 h-3.5 text-black" />
                    <span className="truncate">TikTok</span>
                  </a>
                  <a
                    href={pinterestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C]/40 text-[#211C1D] text-[10.5px] font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S Pinterest (Roshi4305)"
                    title="Pinterest: Roshi4305"
                  >
                    <PinterestIcon className="w-3.5 h-3.5 text-[#E60023]" />
                    <span className="truncate">Pinterest</span>
                  </a>
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C]/40 text-[#211C1D] text-[10.5px] font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S YouTube (RoshisPret)"
                    title="YouTube: RoshisPret"
                  >
                    <Youtube className="w-3.5 h-3.5 text-[#FF0000]" />
                    <span className="truncate">YouTube</span>
                  </a>
                </div>
              </div>
            </nav>

            {/* Mobile Footer Links */}
            <div className="mt-auto pt-6 border-t border-[#211C1D]/10 space-y-2.5">
              <button
                onClick={() => {
                  navigate('wishlist');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 border border-stone-200 text-xs uppercase tracking-wider text-[#211C1D] hover:bg-stone-50 transition-colors"
              >
                <Heart className="w-4 h-4 text-[#B91C1C]" />
                <span>My Wishlist ({wishlist.length})</span>
              </button>
              <button
                onClick={() => {
                  navigate('order-tracking');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#B91C1C]/40 text-xs uppercase tracking-wider text-[#B91C1C] hover:bg-red-50/50 transition-colors"
              >
                <Truck className="w-4 h-4" />
                <span>Track Order (Live Status)</span>
              </button>
              <button
                onClick={() => {
                  navigate('account');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 border border-[#211C1D]/20 text-xs uppercase tracking-wider text-[#211C1D]"
              >
                <User className="w-4 h-4" />
                <span>My Account</span>
              </button>
              <button
                onClick={() => {
                  navigate('admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#211C1D] text-[#FCFAF7] text-xs uppercase tracking-wider"
              >
                <ShieldCheck className="w-4 h-4 text-[#C9AA72]" />
                <span>Admin Dashboard</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
