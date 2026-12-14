import React from 'react';

/**
 * Centralized Social Media Configuration for ROSHI'S Ready-To-Wear
 * 
 * Official Accounts:
 * - Instagram: roshi.pret (https://www.instagram.com/roshi.pret)
 * - Facebook: https://www.facebook.com/photo?fbid=122098564743505129&set=a.122098564899505129
 * - TikTok: roshis.pret (https://www.tiktok.com/@roshis.pret)
 * - Pinterest: Roshi4305 (https://www.pinterest.com/Roshi4305)
 * - YouTube: RoshisPret (https://www.youtube.com/@RoshisPret)
 */

export type SocialPlatformKey = 'instagram' | 'facebook' | 'tiktok' | 'pinterest' | 'youtube';

export interface SocialPlatformConfig {
  key: SocialPlatformKey;
  name: string;
  handle: string;
  defaultUrl: string;
  placeholder: string;
}

export const OFFICIAL_SOCIAL_CONFIGS: Record<SocialPlatformKey, SocialPlatformConfig> = {
  instagram: {
    key: 'instagram',
    name: 'Instagram',
    handle: 'roshi.pret',
    defaultUrl: 'https://www.instagram.com/roshi.pret',
    placeholder: 'https://www.instagram.com/roshi.pret or roshi.pret',
  },
  facebook: {
    key: 'facebook',
    name: 'Facebook',
    handle: "Roshi's Pret",
    defaultUrl: 'https://www.facebook.com/photo?fbid=122098564743505129&set=a.122098564899505129',
    placeholder: 'https://www.facebook.com/photo?fbid=122098564743505129&set=a.122098564899505129',
  },
  tiktok: {
    key: 'tiktok',
    name: 'TikTok',
    handle: 'roshis.pret',
    defaultUrl: 'https://www.tiktok.com/@roshis.pret',
    placeholder: 'https://www.tiktok.com/@roshis.pret or roshis.pret',
  },
  pinterest: {
    key: 'pinterest',
    name: 'Pinterest',
    handle: 'Roshi4305',
    defaultUrl: 'https://www.pinterest.com/Roshi4305',
    placeholder: 'https://www.pinterest.com/Roshi4305 or Roshi4305',
  },
  youtube: {
    key: 'youtube',
    name: 'YouTube',
    handle: 'RoshisPret',
    defaultUrl: 'https://www.youtube.com/@RoshisPret',
    placeholder: 'https://www.youtube.com/@RoshisPret or RoshisPret',
  },
};

/**
 * Normalizes a social media URL or username/handle into a valid external URL.
 * Always falls back to ROSHI'S verified official profiles if blank, malformed, or legacy placeholder.
 */
export function formatSocialUrl(
  platform: SocialPlatformKey,
  rawInput?: string
): string {
  const defaultUrl = OFFICIAL_SOCIAL_CONFIGS[platform].defaultUrl;
  if (!rawInput || !rawInput.trim()) {
    return defaultUrl;
  }

  let trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  // Reject unsafe URL schemes
  if (/^(javascript|data|vbscript):/i.test(trimmed)) {
    return defaultUrl;
  }

  // Catch legacy/stale placeholder domains or broken handles before returning
  if (lower.includes('roshis.pk') || lower === '#' || lower === 'none' || lower === 'n/a') {
    return defaultUrl;
  }

  // Prepend https:// if user entered a domain without protocol (e.g. www.instagram.com/roshi.pret)
  if (
    !/^https?:\/\//i.test(trimmed) &&
    /^(www\.)?(instagram\.com|facebook\.com|fb\.com|tiktok\.com|pinterest\.com|pin\.it|youtube\.com|youtu\.be)\//i.test(trimmed)
  ) {
    trimmed = `https://${trimmed}`;
  }

  const normalizedLower = trimmed.toLowerCase();

  // Handle absolute http(s) URLs with legacy-link upgrades
  if (/^https?:\/\//i.test(trimmed)) {
    if (
      platform === 'facebook' &&
      (normalizedLower === 'https://www.facebook.com/roshi.pret' ||
        normalizedLower === 'https://facebook.com/roshi.pret' ||
        normalizedLower === 'http://www.facebook.com/roshi.pret' ||
        normalizedLower.includes('facebook.com/roshispret'))
    ) {
      return defaultUrl;
    }
    if (
      platform === 'pinterest' &&
      (normalizedLower === 'https://www.pinterest.com/roshis' ||
        normalizedLower === 'https://pinterest.com/roshis' ||
        normalizedLower === 'http://www.pinterest.com/roshis')
    ) {
      return defaultUrl;
    }
    if (
      platform === 'youtube' &&
      (normalizedLower === 'https://www.youtube.com/@roshis' ||
        normalizedLower === 'https://youtube.com/@roshis' ||
        normalizedLower === 'https://www.youtube.com/roshis')
    ) {
      return defaultUrl;
    }
    return trimmed;
  }

  if (platform === 'instagram') {
    const clean = trimmed.replace(/^@+/, '').replace(/^\/+/, '').replace(/\s+/g, '');
    if (!clean || clean.toLowerCase() === 'roshis') return defaultUrl;
    return `https://www.instagram.com/${clean}`;
  }

  if (platform === 'tiktok') {
    const clean = trimmed.replace(/^@+/, '').replace(/^\/+/, '').replace(/\s+/g, '');
    if (!clean || clean.toLowerCase() === 'roshis') return defaultUrl;
    return `https://www.tiktok.com/@${clean}`;
  }

  if (platform === 'facebook') {
    const clean = trimmed.replace(/^@+/, '').replace(/^\/+/, '').trim();
    if (
      !clean ||
      clean.toLowerCase() === 'roshi.pret' ||
      clean.toLowerCase() === "roshi's pret" ||
      clean.toLowerCase() === 'roshispret' ||
      clean.toLowerCase() === 'roshis'
    ) {
      return defaultUrl;
    }
    return `https://www.facebook.com/${clean}`;
  }

  if (platform === 'pinterest') {
    const clean = trimmed.replace(/^@+/, '').replace(/^\/+/, '').trim();
    if (!clean || clean.toLowerCase() === 'roshis') {
      return defaultUrl;
    }
    return `https://www.pinterest.com/${clean}`;
  }

  if (platform === 'youtube') {
    const clean = trimmed.replace(/^@+/, '').replace(/^\/+/, '').trim();
    if (!clean || clean.toLowerCase() === 'roshis') {
      return defaultUrl;
    }
    return `https://www.youtube.com/@${clean}`;
  }

  return defaultUrl;
}

/**
 * Sanitizes an entire socialLinks settings map so every official platform always has a valid URL.
 */
export function sanitizeSocialLinks(
  raw?: Partial<Record<SocialPlatformKey, string>> | null
): Record<SocialPlatformKey, string> {
  return {
    instagram: formatSocialUrl('instagram', raw?.instagram),
    facebook: formatSocialUrl('facebook', raw?.facebook),
    tiktok: formatSocialUrl('tiktok', raw?.tiktok),
    pinterest: formatSocialUrl('pinterest', raw?.pinterest),
    youtube: formatSocialUrl('youtube', raw?.youtube),
  };
}

/**
 * Standard, recognized Pinterest SVG vector icon matching ROSHI'S design
 */
export const PinterestIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146 1.124.347 2.317.535 3.554.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.97.026L12.017 0z" />
  </svg>
);

/**
 * Standard, recognized TikTok SVG vector icon matching ROSHI'S design
 */
export const TikTokIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.85.12V9.4a6.33 6.33 0 0 0-.85-.06A6.34 6.34 0 0 0 3.15 15.7a6.34 6.34 0 0 0 10.74 4.54 6.27 6.27 0 0 0 1.94-4.57V8.71a8.21 8.21 0 0 0 4.76 1.5V6.78a4.83 4.83 0 0 1-1-.09z" />
  </svg>
);

/**
 * Standard, recognized Facebook SVG vector icon matching ROSHI'S design
 */
export const FacebookIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

/**
 * Standard, recognized X / Twitter SVG vector icon matching ROSHI'S design
 */
export const TwitterIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

/**
 * Standard, recognized YouTube SVG vector icon matching ROSHI'S design
 */
export const YouTubeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);
