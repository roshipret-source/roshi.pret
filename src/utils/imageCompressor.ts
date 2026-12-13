/**
 * Automatic Client-Side Image Compression & Responsive Optimization Engine
 *
 * Compresses images BEFORE upload to Firebase Storage / server storage:
 * - Converts supported raster images (JPEG, PNG, BMP, static GIF, oversized WebP, decodable HEIC)
 *   into modern WebP format while preserving alpha transparency (PNG/WebP/GIF).
 * - Uses multi-step high-quality canvas downscaling to keep fabric textures, labels, and details sharp
 *   with zero blur, pixelation, or distortion.
 * - Generates responsive desktop, tablet, and mobile sizes so mobile visitors never download huge files.
 * - Avoids re-compressing already-optimized WebP files or duplicating work on the same file.
 * - Preserves SVG vectors and animated GIFs without breaking them.
 */

export type ImageOptimizationProfile = 'product' | 'banner' | 'category' | 'thumbnail';

export interface ProfilePreset {
  desktopMaxWidth: number;
  desktopMaxHeight: number;
  desktopQuality: number;
  tabletMaxWidth: number;
  tabletMaxHeight: number;
  tabletQuality: number;
  mobileMaxWidth: number;
  mobileMaxHeight: number;
  mobileQuality: number;
}

const PROFILE_PRESETS: Record<ImageOptimizationProfile, ProfilePreset> = {
  banner: {
    desktopMaxWidth: 1920,
    desktopMaxHeight: 1200,
    desktopQuality: 0.86,
    tabletMaxWidth: 1200,
    tabletMaxHeight: 800,
    tabletQuality: 0.84,
    mobileMaxWidth: 768,
    mobileMaxHeight: 640,
    mobileQuality: 0.81,
  },
  product: {
    desktopMaxWidth: 1600,
    desktopMaxHeight: 2000,
    desktopQuality: 0.84,
    tabletMaxWidth: 1024,
    tabletMaxHeight: 1280,
    tabletQuality: 0.82,
    mobileMaxWidth: 640,
    mobileMaxHeight: 800,
    mobileQuality: 0.80,
  },
  category: {
    desktopMaxWidth: 1280,
    desktopMaxHeight: 1600,
    desktopQuality: 0.84,
    tabletMaxWidth: 840,
    tabletMaxHeight: 1050,
    tabletQuality: 0.82,
    mobileMaxWidth: 540,
    mobileMaxHeight: 720,
    mobileQuality: 0.80,
  },
  thumbnail: {
    desktopMaxWidth: 800,
    desktopMaxHeight: 800,
    desktopQuality: 0.82,
    tabletMaxWidth: 640,
    tabletMaxHeight: 640,
    tabletQuality: 0.80,
    mobileMaxWidth: 420,
    mobileMaxHeight: 420,
    mobileQuality: 0.78,
  },
};

export interface OptimizedImageVariant {
  blob: Blob;
  file: File;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
  fileName: string;
}

export interface ImageOptimizationSummary {
  originalSizeBytes: number;
  compressedSizeBytes: number;
  savingsBytes: number;
  savingsPercent: number;
  width: number;
  height: number;
  format: string;
  wasCompressed: boolean;
  skippedReason?: string;
  hasTransparency: boolean;
  responsiveVariantsCount: number;
  sourceHash: string;
}

export interface OptimizedImageBundle extends ImageOptimizationSummary {
  primary: OptimizedImageVariant;
  tablet?: OptimizedImageVariant;
  mobile?: OptimizedImageVariant;
}

let cachedWebpSupport: boolean | null = null;

/**
 * Checks whether the current browser canvas supports encoding to WebP.
 */
export function supportsWebPEncoding(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const dataUrl = canvas.toDataURL('image/webp');
    cachedWebpSupport = dataUrl.startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes >= 100 * 1024 ? 0 : 1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatOptimizationNotice(summary: ImageOptimizationSummary): string {
  const orig = formatFileSize(summary.originalSizeBytes);
  const comp = formatFileSize(summary.compressedSizeBytes);
  const fmt = summary.format.includes('webp')
    ? 'WebP'
    : summary.format.includes('png')
      ? 'PNG'
      : summary.format.includes('svg')
        ? 'SVG'
        : 'JPEG';

  if (!summary.wasCompressed) {
    if (summary.skippedReason === 'already-optimized' || summary.skippedReason === 'already-optimized-webp') {
      return `Already optimized (${comp} ${fmt}) — kept at full quality`;
    }
    return `${comp} ${fmt}`;
  }
  return `Optimized ${orig} → ${comp} (${summary.savingsPercent}% smaller, ${fmt})`;
}

export function inferOptimizationProfile(entityType?: string, folder?: string): ImageOptimizationProfile {
  const hint = `${entityType || ''} ${folder || ''}`.toLowerCase();
  if (/banner|hero|slide|promo|carousel/.test(hint)) return 'banner';
  if (/category|collection|subcategory|department|visual/.test(hint)) return 'category';
  if (/thumb|avatar|icon|logo/.test(hint)) return 'thumbnail';
  return 'product';
}

function replaceFileExtension(fileName: string, newExt: string, markOptimized = true, hasResponsive = false): string {
  const cleanName = (fileName || `image_${Date.now()}`).replace(/[^a-zA-Z0-9_.-]/g, '_');
  const withoutExt = cleanName.replace(/\.[^/.]+$/, '') || 'image';
  const baseTrimmed = withoutExt.replace(/(_opt|__r)+$/gi, '').slice(0, 42) || 'image';
  const optTag = markOptimized ? '_opt' : '';
  const respTag = hasResponsive ? '__r' : '';
  return `${baseTrimmed}${optTag}${respTag}.${newExt}`;
}

async function computeFastContentHash(blob: Blob): Promise<string> {
  try {
    const sampleSize = Math.min(blob.size, 256 * 1024);
    const buffer = await blob.slice(0, sampleSize).arrayBuffer();
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', buffer);
      const bytes = new Uint8Array(digest);
      let hex = '';
      for (let i = 0; i < 12; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
      return `${blob.size}_${hex}`;
    }
  } catch {}
  return `${blob.size}_${Date.now().toString(36)}`;
}

async function isAnimatedGif(file: Blob): Promise<boolean> {
  try {
    const buffer = await file.slice(0, Math.min(file.size, 512 * 1024)).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 14) return false;
    // Check GIF87a / GIF89a header
    if (bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46) return false;
    let frames = 0;
    for (let i = 0; i < bytes.length - 3; i++) {
      // Graphic Control Extension: 0x21 0xF9 0x04
      if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) {
        frames++;
        if (frames > 1) return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function decodeImageSource(blob: Blob): Promise<DecodedImage> {
  // Prefer createImageBitmap with EXIF orientation support (faster & lower memory on mobile)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => {
          try {
            bitmap.close();
          } catch {}
        },
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => {
          try {
            URL.revokeObjectURL(objectUrl);
          } catch {}
        },
      });
    };
    img.onerror = () => {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
      reject(new Error('Browser could not decode image format'));
    };
    img.src = objectUrl;
  });
}

function fitDimensions(
  srcW: number,
  srcH: number,
  maxW: number,
  maxH: number
): { width: number; height: number } {
  if (srcW <= 0 || srcH <= 0) return { width: 1, height: 1 };
  const scale = Math.min(maxW / srcW, maxH / srcH, 1); // Never upscale
  return {
    width: Math.max(1, Math.round(srcW * scale)),
    height: Math.max(1, Math.round(srcH * scale)),
  };
}

/**
 * High-quality multi-step canvas downscaler to eliminate aliasing/blurriness
 * when shrinking high-megapixel phone photos down to web sizes.
 */
function renderResizedCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  fillBackground?: string
): HTMLCanvasElement {
  let currentSource: CanvasImageSource = source;
  let curW = srcW;
  let curH = srcH;
  const intermediateCanvases: HTMLCanvasElement[] = [];

  // Step down in halves whenever shrinking by > 2x to preserve crisp fabric & label detail
  while (curW * 0.5 > targetW && curH * 0.5 > targetH) {
    const nextW = Math.max(targetW, Math.round(curW * 0.5));
    const nextH = Math.max(targetH, Math.round(curH * 0.5));
    const stepCanvas = document.createElement('canvas');
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const stepCtx = stepCanvas.getContext('2d');
    if (!stepCtx) break;
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(currentSource, 0, 0, curW, curH, 0, 0, nextW, nextH);
    intermediateCanvases.push(stepCanvas);
    currentSource = stepCanvas;
    curW = nextW;
    curH = nextH;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = Math.max(1, targetW);
  outCanvas.height = Math.max(1, targetH);
  const ctx = outCanvas.getContext('2d');
  if (ctx) {
    if (fillBackground) {
      ctx.fillStyle = fillBackground;
      ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(currentSource, 0, 0, curW, curH, 0, 0, targetW, targetH);
  }

  // Release intermediate canvases immediately to keep mobile memory low
  for (const c of intermediateCanvases) {
    c.width = 0;
    c.height = 0;
  }

  return outCanvas;
}

/**
 * Samples alpha channel on a small canvas to determine whether a PNG/WebP actually has transparent pixels.
 */
function detectCanvasTransparency(canvas: HTMLCanvasElement): boolean {
  try {
    const probe = document.createElement('canvas');
    const pw = Math.min(64, canvas.width);
    const ph = Math.min(64, canvas.height);
    probe.width = pw;
    probe.height = ph;
    const ctx = probe.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.drawImage(canvas, 0, 0, pw, ph);
    const data = ctx.getImageData(0, 0, pw, ph).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 250) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function canvasToBlobAsync(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

async function encodeCanvasVariant(
  canvas: HTMLCanvasElement,
  hasTransparency: boolean,
  quality: number,
  fileName: string,
  preferWebp: boolean
): Promise<OptimizedImageVariant | null> {
  let targetMime = 'image/jpeg';
  let ext = 'jpg';

  if (preferWebp && supportsWebPEncoding()) {
    targetMime = 'image/webp';
    ext = 'webp';
  } else if (hasTransparency) {
    targetMime = 'image/png';
    ext = 'png';
  }

  const blob = await canvasToBlobAsync(canvas, targetMime, targetMime === 'image/png' ? undefined : quality);
  if (!blob) return null;

  const actualMime = blob.type || targetMime;
  const actualExt = actualMime.includes('webp') ? 'webp' : actualMime.includes('png') ? 'png' : ext;
  const finalName = fileName.endsWith(`.${actualExt}`)
    ? fileName
    : `${fileName.replace(/\.[^/.]+$/, '')}.${actualExt}`;

  const file = new File([blob], finalName, {
    type: actualMime,
    lastModified: Date.now(),
  });

  return {
    blob,
    file,
    width: canvas.width,
    height: canvas.height,
    sizeBytes: blob.size,
    mimeType: actualMime,
    fileName: finalName,
  };
}

// Session cache to prevent re-compressing the exact same selected File repeatedly
const sessionOptimizationCache = new Map<string, OptimizedImageBundle>();

/**
 * Optimizes an image File BEFORE upload:
 * - Converts to WebP (preserving transparency)
 * - Resizes cleanly for desktop, tablet, and mobile
 * - Prevents repeated lossy compression of already-optimized files
 */
export async function optimizeImageBeforeUpload(
  file: File,
  options?: {
    profile?: ImageOptimizationProfile;
    generateResponsiveVariants?: boolean;
    onStage?: (percentage: number, status: string) => void;
  }
): Promise<OptimizedImageBundle> {
  const profile = options?.profile || 'product';
  const preset = PROFILE_PRESETS[profile];
  const generateVariants = options?.generateResponsiveVariants !== false;

  const cacheKey = `${file.name}:${file.size}:${file.lastModified}:${profile}:${generateVariants ? '1' : '0'}`;
  const cached = sessionOptimizationCache.get(cacheKey);
  if (cached) {
    options?.onStage?.(25, formatOptimizationNotice(cached));
    return cached;
  }

  const sourceHash = await computeFastContentHash(file);
  const lowerName = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  // 1. Preserve vector SVGs untouched
  if (mime === 'image/svg+xml' || lowerName.endsWith('.svg')) {
    const primary: OptimizedImageVariant = {
      blob: file,
      file,
      width: 0,
      height: 0,
      sizeBytes: file.size,
      mimeType: 'image/svg+xml',
      fileName: file.name || `vector_${Date.now()}.svg`,
    };
    return {
      primary,
      originalSizeBytes: file.size,
      compressedSizeBytes: file.size,
      savingsBytes: 0,
      savingsPercent: 0,
      width: 0,
      height: 0,
      format: 'image/svg+xml',
      wasCompressed: false,
      skippedReason: 'vector-svg',
      hasTransparency: true,
      responsiveVariantsCount: 0,
      sourceHash,
    };
  }

  // 2. Preserve animated GIFs untouched so animation frames are not lost
  if (mime === 'image/gif' || lowerName.endsWith('.gif')) {
    if (await isAnimatedGif(file)) {
      const primary: OptimizedImageVariant = {
        blob: file,
        file,
        width: 0,
        height: 0,
        sizeBytes: file.size,
        mimeType: 'image/gif',
        fileName: file.name || `anim_${Date.now()}.gif`,
      };
      return {
        primary,
        originalSizeBytes: file.size,
        compressedSizeBytes: file.size,
        savingsBytes: 0,
        savingsPercent: 0,
        width: 0,
        height: 0,
        format: 'image/gif',
        wasCompressed: false,
        skippedReason: 'animated-gif',
        hasTransparency: true,
        responsiveVariantsCount: 0,
        sourceHash,
      };
    }
  }

  options?.onStage?.(10, `Optimizing "${file.name}" for web & mobile...`);

  let decoded: DecodedImage;
  try {
    decoded = await decodeImageSource(file);
  } catch {
    // Graceful passthrough for mobile HEIC/HEIF or exotic formats browser cannot decode locally
    const fallbackMime = mime || 'image/jpeg';
    const primary: OptimizedImageVariant = {
      blob: file,
      file,
      width: 0,
      height: 0,
      sizeBytes: file.size,
      mimeType: fallbackMime,
      fileName: file.name || `photo_${Date.now()}.jpg`,
    };
    return {
      primary,
      originalSizeBytes: file.size,
      compressedSizeBytes: file.size,
      savingsBytes: 0,
      savingsPercent: 0,
      width: 0,
      height: 0,
      format: fallbackMime,
      wasCompressed: false,
      skippedReason: 'unsupported-local-decode',
      hasTransparency: false,
      responsiveVariantsCount: 0,
      sourceHash,
    };
  }

  try {
    const srcW = decoded.width;
    const srcH = decoded.height;
    const isAlreadyWebp = mime === 'image/webp' || lowerName.endsWith('.webp');
    const hasOptMarker = /(_opt(__r)?\.)|_opt_/i.test(lowerName);
    const desktopFit = fitDimensions(srcW, srcH, preset.desktopMaxWidth, preset.desktopMaxHeight);
    const needsResize = desktopFit.width < srcW || desktopFit.height < srcH;
    const bytesPerPixel = srcW * srcH > 0 ? file.size / (srcW * srcH) : 1;

    // 3. Avoid re-compressing already-optimized WebP images (prevents generational quality loss)
    if (
      isAlreadyWebp &&
      !needsResize &&
      (hasOptMarker || file.size <= 35 * 1024 || bytesPerPixel <= 0.38)
    ) {
      const primary: OptimizedImageVariant = {
        blob: file,
        file,
        width: srcW,
        height: srcH,
        sizeBytes: file.size,
        mimeType: 'image/webp',
        fileName: file.name,
      };
      const result: OptimizedImageBundle = {
        primary,
        originalSizeBytes: file.size,
        compressedSizeBytes: file.size,
        savingsBytes: 0,
        savingsPercent: 0,
        width: srcW,
        height: srcH,
        format: 'image/webp',
        wasCompressed: false,
        skippedReason: hasOptMarker ? 'already-optimized' : 'already-optimized-webp',
        hasTransparency: false,
        responsiveVariantsCount: 0,
        sourceHash,
      };
      sessionOptimizationCache.set(cacheKey, result);
      options?.onStage?.(24, formatOptimizationNotice(result));
      return result;
    }

    // 4. Render primary (desktop) canvas and detect alpha transparency
    const mayHaveAlpha =
      mime === 'image/png' ||
      mime === 'image/webp' ||
      mime === 'image/gif' ||
      mime === 'image/avif' ||
      /\.(png|webp|gif|avif)$/i.test(lowerName);

    const preferWebp = supportsWebPEncoding();
    const primaryCanvas = renderResizedCanvas(
      decoded.source,
      srcW,
      srcH,
      desktopFit.width,
      desktopFit.height,
      !preferWebp && !mayHaveAlpha ? '#FCFAF7' : undefined
    );

    const hasTransparency = mayHaveAlpha ? detectCanvasTransparency(primaryCanvas) : false;

    // If WebP is unavailable and image has NO transparency, repaint on warm neutral canvas for clean JPEG
    let encodeTargetCanvas = primaryCanvas;
    if (!preferWebp && !hasTransparency && mayHaveAlpha) {
      encodeTargetCanvas = renderResizedCanvas(
        primaryCanvas,
        primaryCanvas.width,
        primaryCanvas.height,
        primaryCanvas.width,
        primaryCanvas.height,
        '#FCFAF7'
      );
    }

    // Determine whether we will generate tablet/mobile variants
    const shouldMakeTablet = generateVariants && desktopFit.width > preset.tabletMaxWidth + 120;
    const shouldMakeMobile = generateVariants && desktopFit.width > preset.mobileMaxWidth + 80;
    const willHaveResponsiveVariants = (shouldMakeTablet || shouldMakeMobile) && preferWebp;

    const primaryFileName = replaceFileExtension(
      file.name,
      preferWebp ? 'webp' : hasTransparency ? 'png' : 'jpg',
      true,
      willHaveResponsiveVariants
    );

    let primaryVariant = await encodeCanvasVariant(
      encodeTargetCanvas,
      hasTransparency,
      preset.desktopQuality,
      primaryFileName,
      preferWebp
    );

    // If compressed output is still large (> 650KB for products, > 950KB for banners), gently refine quality
    const softCeiling = profile === 'banner' ? 950 * 1024 : 650 * 1024;
    if (primaryVariant && primaryVariant.sizeBytes > softCeiling && primaryVariant.mimeType === 'image/webp') {
      const refined = await encodeCanvasVariant(
        encodeTargetCanvas,
        hasTransparency,
        Math.max(0.76, preset.desktopQuality - 0.06),
        primaryFileName,
        preferWebp
      );
      if (refined && refined.sizeBytes < primaryVariant.sizeBytes) {
        primaryVariant = refined;
      }
    }

    // Safety guard: never inflate an already-small image if dimensions did not shrink
    let wasCompressed = true;
    let skippedReason: string | undefined;
    if (!primaryVariant || (!needsResize && primaryVariant.sizeBytes >= file.size * 0.98)) {
      primaryVariant = {
        blob: file,
        file,
        width: srcW,
        height: srcH,
        sizeBytes: file.size,
        mimeType: mime || 'image/jpeg',
        fileName: file.name || `photo_${Date.now()}.jpg`,
      };
      wasCompressed = false;
      skippedReason = 'original-already-optimal';
    }

    // 5. Generate responsive Tablet & Mobile variants from the already-clean primary canvas
    let tabletVariant: OptimizedImageVariant | undefined;
    let mobileVariant: OptimizedImageVariant | undefined;

    if (willHaveResponsiveVariants && wasCompressed) {
      options?.onStage?.(20, 'Generating mobile & tablet optimized sizes...');

      if (shouldMakeTablet) {
        const tabletFit = fitDimensions(
          primaryCanvas.width,
          primaryCanvas.height,
          preset.tabletMaxWidth,
          preset.tabletMaxHeight
        );
        const tabletCanvas = renderResizedCanvas(
          primaryCanvas,
          primaryCanvas.width,
          primaryCanvas.height,
          tabletFit.width,
          tabletFit.height
        );
        const tName = primaryVariant.fileName.replace(/\.webp$/i, '__w1024.webp');
        const encodedTablet = await encodeCanvasVariant(
          tabletCanvas,
          hasTransparency,
          preset.tabletQuality,
          tName,
          true
        );
        tabletCanvas.width = 0;
        tabletCanvas.height = 0;
        if (encodedTablet && encodedTablet.sizeBytes < primaryVariant.sizeBytes) {
          tabletVariant = encodedTablet;
        }
      }

      if (shouldMakeMobile) {
        const mobileFit = fitDimensions(
          primaryCanvas.width,
          primaryCanvas.height,
          preset.mobileMaxWidth,
          preset.mobileMaxHeight
        );
        const mobileCanvas = renderResizedCanvas(
          primaryCanvas,
          primaryCanvas.width,
          primaryCanvas.height,
          mobileFit.width,
          mobileFit.height
        );
        const mName = primaryVariant.fileName.replace(/\.webp$/i, '__w640.webp');
        const encodedMobile = await encodeCanvasVariant(
          mobileCanvas,
          hasTransparency,
          preset.mobileQuality,
          mName,
          true
        );
        mobileCanvas.width = 0;
        mobileCanvas.height = 0;
        if (encodedMobile && encodedMobile.sizeBytes < primaryVariant.sizeBytes) {
          mobileVariant = encodedMobile;
        }
      }
    }

    // Release canvas memory promptly
    primaryCanvas.width = 0;
    primaryCanvas.height = 0;
    if (encodeTargetCanvas !== primaryCanvas) {
      encodeTargetCanvas.width = 0;
      encodeTargetCanvas.height = 0;
    }

    const savingsBytes = Math.max(0, file.size - primaryVariant.sizeBytes);
    const savingsPercent = file.size > 0 ? Math.round((savingsBytes / file.size) * 100) : 0;
    const responsiveVariantsCount = (tabletVariant ? 1 : 0) + (mobileVariant ? 1 : 0);

    const bundle: OptimizedImageBundle = {
      primary: primaryVariant,
      tablet: tabletVariant,
      mobile: mobileVariant,
      originalSizeBytes: file.size,
      compressedSizeBytes: primaryVariant.sizeBytes,
      savingsBytes,
      savingsPercent,
      width: primaryVariant.width,
      height: primaryVariant.height,
      format: primaryVariant.mimeType,
      wasCompressed,
      skippedReason,
      hasTransparency,
      responsiveVariantsCount,
      sourceHash,
    };

    sessionOptimizationCache.set(cacheKey, bundle);
    if (sessionOptimizationCache.size > 40) {
      const oldestKey = sessionOptimizationCache.keys().next().value;
      if (oldestKey) sessionOptimizationCache.delete(oldestKey);
    }

    options?.onStage?.(28, formatOptimizationNotice(bundle));
    return bundle;
  } finally {
    decoded.cleanup();
  }
}

/**
 * Legacy-compatible helper returning an optimized WebP Data URL (with transparency preservation).
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1600,
  maxHeight = 2000,
  _quality = 0.84
): Promise<string> {
  const profile: ImageOptimizationProfile =
    maxWidth >= 1800 ? 'banner' : maxWidth <= 900 ? 'thumbnail' : 'product';
  const bundle = await optimizeImageBeforeUpload(file, {
    profile,
    generateResponsiveVariants: false,
  });

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to encode compressed image'));
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Empty compressed image result'));
    };
    reader.readAsDataURL(bundle.primary.blob);
  });
}
