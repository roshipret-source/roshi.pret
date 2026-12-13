import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../../context/StoreContext';

interface WhatsAppButtonProps {
  className?: string;
}

/**
 * Global Permanent Floating WhatsApp Button Component.
 * - Desktop View: Fixed horizontal pill button with icon, label & pulse indicator.
 * - Mobile View: Small, clean, circular floating WhatsApp icon anchored to the viewport.
 * - Uses React portal directly to document.body so no parent overflow, transform, or scroll container can interfere.
 * - Persists permanently across all routes, categories, product pages, and scroll speeds.
 */
export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({ className = '' }) => {
  const { storeSettings } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Official business WhatsApp phone number: 03087779147 (International Pakistan format: 923087779147)
  const rawNumber = storeSettings?.whatsappNumber || '923087779147';
  // Normalize into standard international format without leading + or 0
  const internationalNumber = rawNumber.replace(/\D/g, '').replace(/^0/, '92');
  const defaultMessage =
    storeSettings?.whatsappMessage ||
    "Hello Roshi's Concierge, I would like to inquire about products and assistance.";

  // Dynamic link generation for mobile app vs desktop WhatsApp Web
  const [whatsappUrl, setWhatsappUrl] = useState<string>(() => {
    return `https://wa.me/${internationalNumber}?text=${encodeURIComponent(defaultMessage)}`;
  });

  useEffect(() => {
    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    const encoded = encodeURIComponent(defaultMessage);
    if (isMobile) {
      // On mobile devices, wa.me triggers native WhatsApp app intent directly
      setWhatsappUrl(`https://wa.me/${internationalNumber}?text=${encoded}`);
    } else {
      // On desktop devices, open WhatsApp Web directly
      setWhatsappUrl(`https://web.whatsapp.com/send?phone=${internationalNumber}&text=${encoded}`);
    }
  }, [internationalNumber, defaultMessage]);

  const buttonContent = (
    <div
      className={`roshi-floating-whatsapp-container ${className}`}
      role="complementary"
      aria-label="WhatsApp Helpline"
    >
      {/* 1. Mobile/Device View: Small, clean, circular floating WhatsApp icon (screens < 640px) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="roshi-whatsapp-mobile-btn relative flex items-center justify-center w-12 h-12 bg-[#25D366] hover:bg-[#20ba59] active:bg-[#1da850] text-white rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.32)] active:scale-95 transition-all duration-200 border border-white/35 cursor-pointer select-none"
        aria-label="Contact Roshi's Concierge on WhatsApp (+923087779147)"
        title="Chat with Roshi's on WhatsApp (+92 308 7779147)"
      >
        {/* WhatsApp Official SVG Icon */}
        <svg
          className="w-6 h-6 fill-current"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.301-.15-1.78-.879-2.056-.979-.276-.1-.476-.15-.676.15-.2.301-.776.979-.952 1.18-.175.2-.35.226-.651.075-.301-.15-1.272-.469-2.423-1.496-.896-.799-1.501-1.787-1.677-2.088-.175-.301-.019-.464.132-.614.135-.135.301-.35.451-.526.15-.175.2-.301.3-.501.1-.2.05-.376-.025-.526-.075-.15-.676-1.63-.927-2.233-.244-.587-.492-.507-.676-.516l-.576-.01c-.2 0-.526.075-.802.376-.276.301-1.053 1.028-1.053 2.508 0 1.48 1.078 2.909 1.229 3.109.15.2 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.635.722.23 1.378.197 1.898.12.579-.087 1.78-.727 2.03-1.43.251-.702.251-1.304.175-1.43-.075-.125-.276-.2-.576-.35z" />
          <path d="M12.004 2C6.48 2 2 6.48 2 12.004c0 1.947.56 3.766 1.53 5.308L2 22l4.82-1.503c1.486.88 3.22 1.39 5.184 1.39 5.524 0 10.004-4.48 10.004-10.004C22.008 6.48 17.528 2 12.004 2zm0 18.232c-1.688 0-3.25-.494-4.57-1.345l-.328-.21-2.859.892.898-2.79-.228-.344c-.95-1.433-1.5-3.136-1.5-4.945 0-4.708 3.83-8.538 8.587-8.538 4.757 0 8.587 3.83 8.587 8.538 0 4.708-3.83 8.538-8.587 8.538z" />
        </svg>

        {/* Pulse Live Online Indicator Badge */}
        <span className="absolute top-0.5 right-0.5 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-white border border-[#25D366]"></span>
        </span>
      </a>

      {/* 2. Desktop View: Horizontal pill button with text & pulse (screens >= 640px) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`roshi-whatsapp-desktop-btn group items-center gap-2 px-4 py-2.5 bg-[#25D366] hover:bg-[#20ba59] active:bg-[#1da850] text-white rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.28)] hover:shadow-[0_6px_24px_rgba(37,211,102,0.5)] border border-white/30 text-sm font-semibold tracking-wide transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer select-none shrink-0 ${className}`}
        aria-label="Contact Roshi's Concierge on WhatsApp (+923087779147)"
        title="Chat with Roshi's on WhatsApp (+92 308 7779147)"
      >
        {/* WhatsApp Official SVG Icon */}
        <svg
          className="w-4.5 h-4.5 fill-current shrink-0 transition-transform duration-200 group-hover:rotate-6"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.301-.15-1.78-.879-2.056-.979-.276-.1-.476-.15-.676.15-.2.301-.776.979-.952 1.18-.175.2-.35.226-.651.075-.301-.15-1.272-.469-2.423-1.496-.896-.799-1.501-1.787-1.677-2.088-.175-.301-.019-.464.132-.614.135-.135.301-.35.451-.526.15-.175.2-.301.3-.501.1-.2.05-.376-.025-.526-.075-.15-.676-1.63-.927-2.233-.244-.587-.492-.507-.676-.516l-.576-.01c-.2 0-.526.075-.802.376-.276.301-1.053 1.028-1.053 2.508 0 1.48 1.078 2.909 1.229 3.109.15.2 2.122 3.24 5.14 4.544.718.31 1.279.496 1.716.635.722.23 1.378.197 1.898.12.579-.087 1.78-.727 2.03-1.43.251-.702.251-1.304.175-1.43-.075-.125-.276-.2-.576-.35z" />
          <path d="M12.004 2C6.48 2 2 6.48 2 12.004c0 1.947.56 3.766 1.53 5.308L2 22l4.82-1.503c1.486.88 3.22 1.39 5.184 1.39 5.524 0 10.004-4.48 10.004-10.004C22.008 6.48 17.528 2 12.004 2zm0 18.232c-1.688 0-3.25-.494-4.57-1.345l-.328-.21-2.859.892.898-2.79-.228-.344c-.95-1.433-1.5-3.136-1.5-4.945 0-4.708 3.83-8.538 8.587-8.538 4.757 0 8.587 3.83 8.587 8.538 0 4.708-3.83 8.538-8.587 8.538z" />
        </svg>

        <span className="font-sans font-semibold tracking-wider">
          WhatsApp
        </span>

        {/* Pulse Live Online Indicator */}
        <span className="relative flex h-2 w-2 ml-0.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
        </span>
      </a>
    </div>
  );

  // If not mounted yet (or SSR), render directly; once mounted, portal to document.body
  // so no parent overflow-hidden, transform, or scroll wrapper can ever detach or clip it.
  if (!mounted || typeof document === 'undefined') {
    return buttonContent;
  }

  return createPortal(buttonContent, document.body);
};
