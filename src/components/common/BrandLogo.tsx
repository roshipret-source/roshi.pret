import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';

interface BrandLogoProps {
  variant?: 'full' | 'horizontal' | 'emblem' | 'wordmark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'light' | 'dark';
  className?: string;
  customLogoUrl?: string;
  tagline?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'full',
  size = 'md',
  theme = 'light',
  className = '',
  customLogoUrl,
  tagline,
}) => {
  let storeLogoUrl: string | undefined;
  let storeTagline: string | undefined;
  try {
    const store = useStore();
    storeLogoUrl = store?.storeSettings?.customBrandLogoUrl;
    storeTagline = store?.storeSettings?.brandTagline;
  } catch {
    storeLogoUrl = undefined;
    storeTagline = undefined;
  }

  const effectiveLogo =
    customLogoUrl ||
    storeLogoUrl ||
    '/uploads/1792342826329_5is5o_WhatsApp_Image_2026-09-30_at_8.jpeg';
  const effectiveTagline = tagline || storeTagline || 'READY TO WEAR';
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [effectiveLogo]);

  const isDark = theme === 'dark';
  const textColor = isDark ? '#FCFAF7' : '#211C1D';
  const goldPrimary = '#C9AA72';
  const goldLight = '#F0D49E';
  const goldDark = '#9E7833';

  // Size scalers
  const sizeStyles = {
    sm: {
      full: 'h-14 sm:h-16',
      horizontal: 'h-8 sm:h-9',
      emblem: 'w-7 h-7 sm:w-8 sm:h-8',
      wordmark: 'h-6 sm:h-7',
    },
    md: {
      full: 'h-18 sm:h-22',
      horizontal: 'h-10 sm:h-12',
      emblem: 'w-10 h-10 sm:w-12 sm:h-12',
      wordmark: 'h-8 sm:h-9',
    },
    lg: {
      full: 'h-24 sm:h-28',
      horizontal: 'h-13 sm:h-15',
      emblem: 'w-14 h-14 sm:w-16 sm:h-16',
      wordmark: 'h-10 sm:h-12',
    },
    xl: {
      full: 'h-32 sm:h-36',
      horizontal: 'h-16 sm:h-20',
      emblem: 'w-20 h-20 sm:w-24 sm:h-24',
      wordmark: 'h-14 sm:h-16',
    },
  }[size];

  // SVG Defs with Golden Metallic Gradients
  const gradients = (
    <defs>
      {/* Rich Metallic Gold Gradient for Ribbon & Hanger */}
      <linearGradient id={`roshis-gold-${theme}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF7A" />
        <stop offset="35%" stopColor={goldLight} />
        <stop offset="70%" stopColor={goldPrimary} />
        <stop offset="100%" stopColor={goldDark} />
      </linearGradient>

      {/* Subtle Specular Glow for Hanger */}
      <linearGradient id={`roshis-hanger-${theme}`} x1="20%" y1="0%" x2="80%" y2="100%">
        <stop offset="0%" stopColor="#FFF2D6" />
        <stop offset="40%" stopColor={goldPrimary} />
        <stop offset="80%" stopColor={goldDark} />
        <stop offset="100%" stopColor="#7A561E" />
      </linearGradient>

      {/* Swoosh Ribbon Gradient */}
      <linearGradient id={`roshis-ribbon-${theme}`} x1="0%" y1="20%" x2="100%" y2="80%">
        <stop offset="0%" stopColor="#EDD196" />
        <stop offset="30%" stopColor="#C9AA72" />
        <stop offset="65%" stopColor="#F5DCAB" />
        <stop offset="100%" stopColor="#8C6524" />
      </linearGradient>
    </defs>
  );

  // 1. EMBLEM GRAPHIC ONLY (Hanger in Serif R + Golden Ribbon Swoosh)
  const renderEmblem = (width = 120, height = 120) => (
    <svg
      viewBox="0 0 160 160"
      width={width}
      height={height}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 overflow-visible"
    >
      {gradients}

      <g transform="translate(10, 5)">
        {/* === Serif Letter 'R' Base Architecture === */}
        {/* Left vertical stem with top and bottom classical serifs */}
        <path
          d="M 37 32 L 63 32 L 63 36 L 54 36 L 54 116 L 63 116 L 63 120 L 37 120 L 37 116 L 46 116 L 46 36 L 37 36 Z"
          fill={textColor}
        />

        {/* Top serif bracket curve */}
        <path
          d="M 46 36 Q 49 33 54 33 L 54 38 Q 49 38 46 36 Z"
          fill={textColor}
        />

        {/* Upper bowl outer loop */}
        <path
          d="M 54 32 C 78 32, 100 40, 100 56 C 100 70, 82 76, 54 76 L 54 66 C 74 66, 88 62, 88 56 C 88 47, 74 41, 54 41 Z"
          fill={textColor}
        />

        {/* === SOLID, PROMINENT DIAGONAL LEG OF 'R' === */}
        {/* Substantial stroke thickness, crisp diagonal angle, and elegant terminal serif foot */}
        <path
          d="M 54 74 
             C 62 74, 70 78, 78 86 
             L 106 114 
             C 111 117, 116 119, 122 120 
             L 96 120 
             L 76 96 
             C 70 89, 63 85, 54 85 
             Z"
          fill={textColor}
        />

        {/* Refined terminal foot curve for R leg */}
        <path
          d="M 96 120 L 122 120 C 120 117, 115 113, 110 108 L 100 118 Z"
          fill={textColor}
        />

        {/* === GOLDEN CLOTHES HANGER INSIDE R'S BOWL === */}
        {/* Hanger Hook curving at the top */}
        <path
          d="M 69 44 C 69 40, 71 37, 75 37 C 79 37, 81 40, 80 43 C 79 46, 76 49, 74 52 L 74 54"
          stroke={`url(#roshis-hanger-${theme})`}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Hanger Shoulder Triangular Frame */}
        <path
          d="M 74 54 L 56 66 C 55 67, 56 69, 58 69 L 90 69 C 92 69, 93 67, 91 66 L 74 54 Z"
          stroke={`url(#roshis-hanger-${theme})`}
          strokeWidth="2.2"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Inner hanger horizontal strut crossbar */}
        <line
          x1="58"
          y1="68"
          x2="90"
          y2="68"
          stroke={`url(#roshis-hanger-${theme})`}
          strokeWidth="1.6"
        />

        {/* === ELEGANT METALLIC GOLD ACCENT RIBBON === */}
        {/* Accent flowing smoothly at the base without obscuring the R leg */}
        <path
          d="M 36 88 C 44 76, 62 72, 74 77 C 82 81, 88 88, 94 96 C 90 92, 84 86, 76 83 C 65 79, 48 81, 40 89 Z"
          fill={`url(#roshis-ribbon-${theme})`}
          opacity="0.9"
        />
      </g>
    </svg>
  );

  // If a custom brand logo image was uploaded/configured, render it with high-fidelity scaling
  if (effectiveLogo && !imageError) {
    const imgHeightClass =
      size === 'sm'
        ? 'h-9 sm:h-10'
        : size === 'lg'
        ? 'h-14 sm:h-18'
        : size === 'xl'
        ? 'h-18 sm:h-22'
        : 'h-11 sm:h-13';

    if (variant === 'full') {
      return (
        <div className={`flex flex-col items-center justify-center text-center select-none ${className}`}>
          <img
            src={effectiveLogo}
            alt="ROSHI’S Logo"
            onError={() => setImageError(true)}
            className={`${imgHeightClass} w-auto max-w-full object-contain drop-shadow-xs`}
          />
          <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 mt-1 sm:mt-1.5 w-full">
            <span
              className="h-[1px] w-3 sm:w-7 transition-all"
              style={{
                background: `linear-gradient(to left, ${goldPrimary}, transparent)`,
              }}
            />
            <span
              className={`uppercase font-sans font-semibold tracking-[0.14em] sm:tracking-[0.3em] leading-none ${
                size === 'sm'
                  ? 'text-[7px] sm:text-[8px]'
                  : size === 'lg'
                  ? 'text-[9.5px] sm:text-[11px]'
                  : size === 'xl'
                  ? 'text-[11px] sm:text-[13px]'
                  : 'text-[7.5px] sm:text-[9.5px]'
              }`}
              style={{
                color: goldPrimary,
              }}
            >
              {effectiveTagline}
            </span>
            <span
              className="h-[1px] w-3 sm:w-7 transition-all"
              style={{
                background: `linear-gradient(to right, ${goldPrimary}, transparent)`,
              }}
            />
          </div>
        </div>
      );
    }

    if (variant === 'horizontal') {
      return (
        <div className={`flex items-center gap-2.5 sm:gap-3.5 select-none ${className}`}>
          <img
            src={effectiveLogo}
            alt="ROSHI’S Logo"
            onError={() => setImageError(true)}
            className={`${size === 'sm' ? 'h-7 sm:h-8' : size === 'lg' ? 'h-11 sm:h-13' : size === 'xl' ? 'h-14 sm:h-16' : 'h-8 sm:h-10'} w-auto max-w-full object-contain`}
          />
          <div className="hidden sm:flex flex-col justify-center">
            <div className="flex items-center gap-1.5">
              <span
                className="h-[0.75px] w-3"
                style={{
                  background: `linear-gradient(to left, ${goldPrimary}, transparent)`,
                }}
              />
              <span
                className="uppercase font-sans font-semibold tracking-[0.24em] leading-none"
                style={{
                  color: goldPrimary,
                  fontSize: size === 'sm' ? '7.5px' : size === 'lg' ? '10px' : size === 'xl' ? '11px' : '8.5px',
                }}
              >
                {effectiveTagline}
              </span>
              <span
                className="h-[0.75px] w-3"
                style={{
                  background: `linear-gradient(to right, ${goldPrimary}, transparent)`,
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    if (variant === 'emblem') {
      return (
        <div className={`inline-flex items-center justify-center select-none ${className}`}>
          <img
            src={effectiveLogo}
            alt="ROSHI’S Emblem"
            onError={() => setImageError(true)}
            className={`${size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : size === 'xl' ? 'w-18 h-18' : 'w-10 h-10'} object-contain rounded-lg`}
          />
        </div>
      );
    }

    return (
      <div className={`flex flex-col items-center select-none ${className}`}>
        <img
          src={effectiveLogo}
          alt="ROSHI’S"
          onError={() => setImageError(true)}
          className={`${size === 'sm' ? 'h-6 sm:h-7' : size === 'lg' ? 'h-10 sm:h-12' : size === 'xl' ? 'h-14 sm:h-16' : 'h-8 sm:h-9'} w-auto object-contain`}
        />
      </div>
    );
  }

  // 2. FULL VERTICAL LOCKUP (Emblem on top + ROSHI'S + — READY TO WEAR —)
  if (variant === 'full') {
    return (
      <div className={`flex flex-col items-center justify-center text-center select-none ${className}`}>
        {/* Monogram Crest with Hanger & Ribbon */}
        <div className="relative mb-0.5 sm:mb-1 scale-90 sm:scale-100 transform origin-bottom">
          {renderEmblem(size === 'sm' ? 48 : size === 'lg' ? 76 : size === 'xl' ? 96 : 60, size === 'sm' ? 48 : size === 'lg' ? 76 : size === 'xl' ? 96 : 60)}
        </div>

        {/* Primary Wordmark: ROSHI'S */}
        <div
          className="font-serif font-bold tracking-[0.06em] leading-none transition-colors"
          style={{
            color: textColor,
            fontSize: size === 'sm' ? '20px' : size === 'lg' ? '32px' : size === 'xl' ? '40px' : '26px',
            fontFamily: '"Cormorant Garamond", Georgia, serif',
          }}
        >
          ROSHI’S
        </div>

        {/* Tagline Structure: — READY TO WEAR — with gold horizontal rules */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 mt-1 sm:mt-1.5 w-full">
          {/* Left Gold Accent Rule */}
          <span
            className="h-[1px] w-3 sm:w-7 transition-all"
            style={{
              background: `linear-gradient(to left, ${goldPrimary}, transparent)`,
            }}
          />

          {/* Golden Subtitle */}
          <span
            className={`uppercase font-sans font-semibold tracking-[0.14em] sm:tracking-[0.3em] leading-none ${
              size === 'sm'
                ? 'text-[7px] sm:text-[8px]'
                : size === 'lg'
                ? 'text-[9.5px] sm:text-[11px]'
                : size === 'xl'
                ? 'text-[11px] sm:text-[13px]'
                : 'text-[7.5px] sm:text-[9.5px]'
            }`}
            style={{
              color: goldPrimary,
            }}
          >
            READY TO WEAR
          </span>

          {/* Right Gold Accent Rule */}
          <span
            className="h-[1px] w-3 sm:w-7 transition-all"
            style={{
              background: `linear-gradient(to right, ${goldPrimary}, transparent)`,
            }}
          />
        </div>
      </div>
    );
  }

  // 3. HORIZONTAL LOCKUP (Emblem on left + Typography on right)
  if (variant === 'horizontal') {
    return (
      <div className={`flex items-center gap-2.5 sm:gap-3.5 select-none ${className}`}>
        <div className="shrink-0">
          {renderEmblem(size === 'sm' ? 36 : size === 'lg' ? 56 : size === 'xl' ? 68 : 44, size === 'sm' ? 36 : size === 'lg' ? 56 : size === 'xl' ? 68 : 44)}
        </div>

        <div className="flex flex-col justify-center">
          <span
            className="font-serif font-bold tracking-[0.05em] leading-none"
            style={{
              color: textColor,
              fontSize: size === 'sm' ? '18px' : size === 'lg' ? '28px' : size === 'xl' ? '34px' : '22px',
              fontFamily: '"Cormorant Garamond", Georgia, serif',
            }}
          >
            ROSHI’S
          </span>

          <div className="flex items-center gap-1.5 mt-1">
            <span
              className="h-[0.75px] w-3"
              style={{
                background: `linear-gradient(to left, ${goldPrimary}, transparent)`,
              }}
            />
            <span
              className="uppercase font-sans font-semibold tracking-[0.24em] leading-none"
              style={{
                color: goldPrimary,
                fontSize: size === 'sm' ? '7.5px' : size === 'lg' ? '10px' : size === 'xl' ? '11px' : '8.5px',
              }}
            >
              READY TO WEAR
            </span>
            <span
              className="h-[0.75px] w-3"
              style={{
                background: `linear-gradient(to right, ${goldPrimary}, transparent)`,
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // 4. EMBLEM ONLY
  if (variant === 'emblem') {
    return (
      <div className={`inline-flex items-center justify-center select-none ${className}`}>
        {renderEmblem(
          size === 'sm' ? 32 : size === 'lg' ? 56 : size === 'xl' ? 72 : 42,
          size === 'sm' ? 32 : size === 'lg' ? 56 : size === 'xl' ? 72 : 42
        )}
      </div>
    );
  }

  // 5. WORDMARK ONLY
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <span
        className="font-serif font-bold tracking-[0.06em] leading-none"
        style={{
          color: textColor,
          fontSize: size === 'sm' ? '19px' : size === 'lg' ? '30px' : size === 'xl' ? '36px' : '24px',
          fontFamily: '"Cormorant Garamond", Georgia, serif',
        }}
      >
        ROSHI’S
      </span>
      <div className="flex items-center justify-center gap-2 mt-1">
        <span
          className="h-[1px] w-4"
          style={{ background: `linear-gradient(to left, ${goldPrimary}, transparent)` }}
        />
        <span
          className="uppercase font-sans font-semibold tracking-[0.26em] leading-none"
          style={{
            color: goldPrimary,
            fontSize: size === 'sm' ? '8px' : size === 'lg' ? '10.5px' : size === 'xl' ? '12px' : '9px',
          }}
        >
          READY TO WEAR
        </span>
        <span
          className="h-[1px] w-4"
          style={{ background: `linear-gradient(to right, ${goldPrimary}, transparent)` }}
        />
      </div>
    </div>
  );
};
