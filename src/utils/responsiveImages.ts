/**
 * Responsive Image Delivery Registry & Helpers
 *
 * Maps uploaded optimized image URLs to their generated mobile (640w), tablet (1024w),
 * and desktop variants so mobile & tablet browsers automatically fetch right-sized
 * WebP files via native HTML `srcSet` + `sizes` without changing any layouts or breaking
 * legacy/existing URLs.
 */

export interface ResponsiveImageVariants {
  mobile?: string;
  tablet?: string;
  desktop: string;
  width?: number;
  height?: number;
}

const STORAGE_KEY = 'roshis_responsive_variants_v1';
const variantRegistry = new Map<string, ResponsiveImageVariants>();
let hydrationStarted = false;

function loadCachedVariantsFromStorage() {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [url, variants] of Object.entries(parsed)) {
        if (variants && typeof variants === 'object' && (variants as any).desktop) {
          variantRegistry.set(url, variants as ResponsiveImageVariants);
        }
      }
    }
  } catch {}
}

function persistVariantsToStorage() {
  if (typeof window === 'undefined') return;
  try {
    const entries = Array.from(variantRegistry.entries()).slice(-150);
    const obj: Record<string, ResponsiveImageVariants> = {};
    for (const [k, v] of entries) {
      obj[k] = v;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch {}
}

loadCachedVariantsFromStorage();

/**
 * Registers responsive mobile/tablet/desktop variants for a primary optimized image URL.
 */
export function registerResponsiveImageVariants(
  primaryUrl: string,
  variants: Partial<ResponsiveImageVariants>
): void {
  if (!primaryUrl || typeof primaryUrl !== 'string') return;
  const entry: ResponsiveImageVariants = {
    desktop: variants.desktop || primaryUrl,
    ...(variants.tablet ? { tablet: variants.tablet } : {}),
    ...(variants.mobile ? { mobile: variants.mobile } : {}),
    ...(variants.width ? { width: variants.width } : {}),
    ...(variants.height ? { height: variants.height } : {}),
  };
  variantRegistry.set(primaryUrl, entry);
  persistVariantsToStorage();
}

/**
 * Hydrates responsive variant mappings from the server media registry once per session
 * (non-blocking, so storefront rendering is never delayed).
 */
export function hydrateResponsiveImageRegistry(): void {
  if (hydrationStarted || typeof window === 'undefined') return;
  hydrationStarted = true;

  fetch('/api/media-registry')
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data || !Array.isArray(data.assets)) return;
      let changed = false;
      for (const asset of data.assets) {
        if (asset?.url && asset?.variants && typeof asset.variants === 'object') {
          variantRegistry.set(asset.url, {
            desktop: asset.variants.desktop || asset.url,
            ...(asset.variants.tablet ? { tablet: asset.variants.tablet } : {}),
            ...(asset.variants.mobile ? { mobile: asset.variants.mobile } : {}),
            ...(asset.width ? { width: asset.width } : {}),
            ...(asset.height ? { height: asset.height } : {}),
          });
          changed = true;
        }
      }
      if (changed) persistVariantsToStorage();
    })
    .catch(() => {});
}

/**
 * Derives deterministic sibling variant URLs for server-hosted optimized WebP images
 * marked with `_opt__r.webp` (guaranteed by upload pipeline to have sibling variants
 * and server fallback protection).
 */
function inferDeterministicServerVariants(url: string): ResponsiveImageVariants | null {
  if (!url || !url.startsWith('/uploads/')) return null;
  if (!/_opt__r\.webp$/i.test(url)) return null;
  const base = url.replace(/\.webp$/i, '');
  return {
    mobile: `${base}__w640.webp`,
    tablet: `${base}__w1024.webp`,
    desktop: url,
  };
}

export function getResponsiveVariants(url: string | undefined | null): ResponsiveImageVariants | null {
  if (!url || typeof url !== 'string') return null;
  const registered = variantRegistry.get(url);
  if (registered && (registered.mobile || registered.tablet)) {
    return registered;
  }
  return inferDeterministicServerVariants(url);
}

/**
 * Returns standard HTML `<img>` attributes (`src`, optional `srcSet` & `sizes`)
 * so mobile/tablet viewports automatically load smaller WebP images while desktop
 * loads full crisp resolution. Never alters existing/legacy URLs.
 */
export function getResponsiveImageProps(
  url: string | undefined | null,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
): { src: string; srcSet?: string; sizes?: string } {
  const safeUrl = url || '';
  if (!safeUrl) return { src: '' };

  const variants = getResponsiveVariants(safeUrl);
  if (!variants || (!variants.mobile && !variants.tablet)) {
    return { src: safeUrl };
  }

  const candidates: string[] = [];
  if (variants.mobile) candidates.push(`${variants.mobile} 640w`);
  if (variants.tablet) candidates.push(`${variants.tablet} 1024w`);
  const desktopW = variants.width && variants.width > 1024 ? variants.width : 1600;
  candidates.push(`${variants.desktop || safeUrl} ${desktopW}w`);

  return {
    src: safeUrl,
    srcSet: candidates.join(', '),
    sizes,
  };
}
