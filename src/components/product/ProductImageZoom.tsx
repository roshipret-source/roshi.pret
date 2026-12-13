import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ZoomIn, Maximize2, Share2, Check, Columns2, ScanSearch } from 'lucide-react';
import { getResponsiveImageProps } from '../../utils/responsiveImages';

/**
 * Resolves a higher-resolution variant of a product image URL when the host
 * supports width/quality query parameters (e.g. Unsplash/CDN URLs), while
 * returning local uploads and static assets unchanged at their full native size.
 */
export function getHighResImageUrl(url: string): string {
  if (!url) return '';
  try {
    if (url.includes('images.unsplash.com')) {
      const parsed = new URL(url);
      parsed.searchParams.set('w', '2200');
      parsed.searchParams.set('q', '92');
      parsed.searchParams.set('auto', 'format');
      return parsed.toString();
    }
  } catch {
    return url;
  }
  return url;
}

export type ZoomMode = 'panel' | 'inline';

interface ProductImageZoomProps {
  src: string;
  alt: string;
  fabricNote?: string;
  badge?: string | null;
  zoomLevel: number;
  onZoomLevelChange: (level: number) => void;
  zoomMode: ZoomMode;
  onZoomModeChange: (mode: ZoomMode) => void;
  onOpenFullscreen: () => void;
  onShareClick: () => void;
  isCopied: boolean;
}

const ZOOM_PRESETS = [2, 3, 4] as const;

export const ProductImageZoom: React.FC<ProductImageZoomProps> = ({
  src,
  alt,
  fabricNote,
  badge,
  zoomLevel,
  onZoomLevelChange,
  zoomMode,
  onZoomModeChange,
  onOpenFullscreen,
  onShareClick,
  isCopied,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);

  const [isHovering, setIsHovering] = useState(false);
  const [isTouchInspecting, setIsTouchInspecting] = useState(false);
  const [pointerPct, setPointerPct] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // Natural image dimensions for exact object-cover object-top mapping
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // Measured stage dimensions & available desktop right-side flyout space
  const [stageRect, setStageRect] = useState<{
    width: number;
    height: number;
    availableRight: number;
  }>({ width: 0, height: 0, availableRight: 0 });

  // Progressive high-resolution image preload
  const highResCandidate = getHighResImageUrl(src);
  const [loadedHighResSrc, setLoadedHighResSrc] = useState<string>(src);
  const [isLoadingHighRes, setIsLoadingHighRes] = useState<boolean>(false);
  const [imgLoadError, setImgLoadError] = useState<boolean>(false);

  useEffect(() => {
    setImgLoadError(false);
    setIsHovering(false);
    setIsTouchInspecting(false);
    setLoadedHighResSrc(src);

    if (!highResCandidate || highResCandidate === src) {
      setIsLoadingHighRes(false);
      return;
    }

    let cancelled = false;
    setIsLoadingHighRes(true);
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (!cancelled) {
        setLoadedHighResSrc(highResCandidate);
        setIsLoadingHighRes(false);
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedHighResSrc(src);
        setIsLoadingHighRes(false);
      }
    };
    img.src = highResCandidate;

    return () => {
      cancelled = true;
    };
  }, [src, highResCandidate]);

  const measureStage = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    // 56px matches the lg:gap-14 gap between the gallery and purchase module
    const gap = window.innerWidth >= 1024 ? 56 : 24;
    const rightMargin = 24;
    const availableRight = Math.max(0, window.innerWidth - rect.right - gap - rightMargin);
    setStageRect({
      width: rect.width,
      height: rect.height,
      availableRight,
    });
  }, []);

  useEffect(() => {
    measureStage();
    window.addEventListener('resize', measureStage);
    return () => window.removeEventListener('resize', measureStage);
  }, [measureStage]);

  const canUseSidePanel = zoomMode === 'panel' && stageRect.availableRight >= 340;
  const isZoomActive = (isHovering || isTouchInspecting) && !imgLoadError;
  const showSidePanel = isHovering && canUseSidePanel && !isTouchInspecting && !imgLoadError;
  const showInlineZoom = isZoomActive && !showSidePanel;

  const updatePointerFromClient = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    setPointerPct({ x, y });
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    measureStage();
    updatePointerFromClient(e.clientX, e.clientY);
    setIsHovering(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    updatePointerFromClient(e.clientX, e.clientY);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
  };

  // Touch devices: opt-in toggle via Inspect button so vertical scrolling is never hijacked
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isTouchInspecting || e.touches.length !== 1) return;
    const touch = e.touches[0];
    updatePointerFromClient(touch.clientX, touch.clientY);
  };

  // Compute exact side-panel & lens geometry synchronized with object-cover object-top
  const panelHeaderHeight = 40;
  const panelWidth = Math.min(520, Math.max(340, stageRect.availableRight));
  const panelHeight = stageRect.height > 0 ? stageRect.height : 560;
  const panelViewportHeight = Math.max(200, panelHeight - panelHeaderHeight);

  // Lens dimensions in stage coordinates so lens-to-panel scale is strictly uniform (zoomLevel)
  const rawLensWidth = panelWidth / zoomLevel;
  const rawLensHeight = panelViewportHeight / zoomLevel;
  const maxLensScale = Math.min(
    1,
    stageRect.width > 0 ? (stageRect.width * 0.85) / rawLensWidth : 1,
    stageRect.height > 0 ? (stageRect.height * 0.85) / rawLensHeight : 1
  );
  const lensWidth = rawLensWidth * maxLensScale;
  const lensHeight = rawLensHeight * maxLensScale;
  const effectiveScale = lensWidth > 0 ? panelWidth / lensWidth : zoomLevel;

  const cursorX = (pointerPct.x / 100) * stageRect.width;
  const cursorY = (pointerPct.y / 100) * stageRect.height;

  const lensLeft = Math.max(0, Math.min(stageRect.width - lensWidth, cursorX - lensWidth / 2));
  const lensTop = Math.max(0, Math.min(stageRect.height - lensHeight, cursorY - lensHeight / 2));

  // Compute exact displayed image rectangle inside the stage (matching object-cover object-top)
  let displayedImgWidth = stageRect.width;
  let displayedImgHeight = stageRect.height;
  let imgOffsetX = 0;
  const imgOffsetY = 0; // object-top aligns top edge to 0

  if (naturalSize.width > 0 && naturalSize.height > 0 && stageRect.width > 0 && stageRect.height > 0) {
    const stageRatio = stageRect.width / stageRect.height;
    const imgRatio = naturalSize.width / naturalSize.height;
    if (imgRatio > stageRatio) {
      displayedImgHeight = stageRect.height;
      displayedImgWidth = stageRect.height * imgRatio;
      imgOffsetX = (displayedImgWidth - stageRect.width) / 2;
    } else {
      displayedImgWidth = stageRect.width;
      displayedImgHeight = stageRect.width / imgRatio;
      imgOffsetX = 0;
    }
  }

  const magnifiedImgWidth = displayedImgWidth * effectiveScale;
  const magnifiedImgHeight = displayedImgHeight * effectiveScale;
  const translateX = -(lensLeft + imgOffsetX) * effectiveScale;
  const translateY = -(lensTop + imgOffsetY) * effectiveScale;

  return (
    <div className="flex-1 relative">
      {/* Main Product Image Stage */}
      <div
        ref={stageRef}
        data-testid="product-image-zoom-stage"
        className={`relative aspect-[3/4] bg-[#F5EFE6] overflow-hidden border border-[#211C1D]/10 shadow-sm group select-none ${
          showInlineZoom ? 'cursor-crosshair' : 'cursor-zoom-in'
        } ${isTouchInspecting ? 'touch-none' : 'touch-pan-y'}`}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onTouchMove={handleTouchMove}
        onClick={(e) => {
          // Allow clicking the stage on desktop to open fullscreen detail inspection
          if ((e.target as HTMLElement).closest('button')) return;
          if (!isTouchInspecting) {
            onOpenFullscreen();
          }
        }}
      >
        {imgLoadError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F5EFE6] to-[#EAE2D6] text-stone-500">
            <ZoomIn className="w-8 h-8 text-stone-400 mb-2" />
            <p className="font-serif text-sm text-stone-700">{alt}</p>
            <p className="text-xs text-stone-500 mt-1">Image preview unavailable</p>
          </div>
        ) : (
          <div className="w-full h-full relative overflow-hidden">
            <img
              {...(showInlineZoom
                ? { src: loadedHighResSrc }
                : getResponsiveImageProps(src, '(max-width: 1024px) 100vw, 50vw'))}
              alt={alt}
              referrerPolicy="no-referrer"
              draggable={false}
              onLoad={(e) => {
                const target = e.currentTarget;
                if (target.naturalWidth && target.naturalHeight) {
                  setNaturalSize({
                    width: target.naturalWidth,
                    height: target.naturalHeight,
                  });
                }
              }}
              onError={() => setImgLoadError(true)}
              style={{
                transformOrigin: `${pointerPct.x}% ${pointerPct.y}%`,
                transform: showInlineZoom ? `scale(${zoomLevel})` : 'scale(1)',
                transition: showInlineZoom
                  ? 'transform 0.08s ease-out'
                  : 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="w-full h-full object-cover object-top will-change-transform pointer-events-none select-none"
            />

            {/* Precision Viewfinder Lens Box (Side-Panel Mode) */}
            {showSidePanel && stageRect.width > 0 && (
              <div
                aria-hidden="true"
                data-testid="zoom-viewfinder-lens"
                className="absolute pointer-events-none border border-[#FCFAF7] bg-white/15 shadow-[0_0_0_1px_rgba(33,28,29,0.35),0_0_0_9999px_rgba(20,17,18,0.16)]"
                style={{
                  width: `${lensWidth}px`,
                  height: `${lensHeight}px`,
                  transform: `translate3d(${lensLeft}px, ${lensTop}px, 0)`,
                }}
              >
                {/* Minimal corner brackets for tailoring-loupe precision */}
                <span className="absolute -top-px -left-px w-2.5 h-2.5 border-t-2 border-l-2 border-[#B91C1C]" />
                <span className="absolute -top-px -right-px w-2.5 h-2.5 border-t-2 border-r-2 border-[#B91C1C]" />
                <span className="absolute -bottom-px -left-px w-2.5 h-2.5 border-b-2 border-l-2 border-[#B91C1C]" />
                <span className="absolute -bottom-px -right-px w-2.5 h-2.5 border-b-2 border-r-2 border-[#B91C1C]" />
              </div>
            )}
          </div>
        )}

        {/* Product Badge */}
        {badge && (
          <div className="absolute top-4 left-4 z-10 pointer-events-none">
            <span className="text-xs uppercase tracking-widest font-semibold px-2.5 py-1 bg-[#211C1D] text-white shadow-xs">
              {badge}
            </span>
          </div>
        )}

        {/* Top-Right Action Controls: Fullscreen Detail View + Share */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFullscreen();
            }}
            className="w-10 h-10 rounded-full bg-white/95 hover:bg-white text-stone-800 hover:text-[#B91C1C] flex items-center justify-center transition-colors shadow-sm cursor-pointer border border-stone-200/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
            title="Expand high-resolution fabric view"
            aria-label="Expand high-resolution fabric view"
          >
            <Maximize2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShareClick();
            }}
            className="w-10 h-10 rounded-full bg-white/95 hover:bg-white text-stone-800 hover:text-[#B91C1C] flex items-center justify-center transition-colors shadow-sm cursor-pointer border border-stone-200/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
            title="Share product direct link"
            aria-label="Share product direct link"
          >
            {isCopied ? (
              <Check className="w-4 h-4 text-emerald-700" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Bottom Interactive Zoom Control Bar */}
        <div
          className="absolute bottom-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none"
          onMouseEnter={(e) => e.stopPropagation()}
        >
          {/* Quiet hover / touch prompt or active touch toggle */}
          <div className="pointer-events-auto flex items-center gap-2">
            {/* Desktop hover hint */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-[#211C1D]/82 backdrop-blur-xs text-[#FCFAF7] text-xs font-sans border border-white/10">
              <ZoomIn className="w-3.5 h-3.5 text-[#C9AA72] shrink-0" />
              <span className="whitespace-nowrap">
                {isHovering
                  ? `Inspecting at ${zoomLevel}×`
                  : 'Hover to zoom fabric details'}
              </span>
            </div>

            {/* Mobile / Tablet explicit touch zoom toggle (keeps normal scrolling smooth) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsTouchInspecting((prev) => !prev);
              }}
              className={`lg:hidden min-h-[38px] px-3 py-1.5 text-xs font-sans font-medium flex items-center gap-1.5 transition-colors cursor-pointer border ${
                isTouchInspecting
                  ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                  : 'bg-[#211C1D]/85 text-[#FCFAF7] border-white/15'
              }`}
              aria-pressed={isTouchInspecting}
            >
              <ZoomIn className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">
                {isTouchInspecting ? `Zoom Active (${zoomLevel}×) · Done` : 'Inspect Fabric'}
              </span>
            </button>
          </div>

          {/* Magnification Level & View Mode Controls */}
          <div
            className="pointer-events-auto flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Desktop Mode Toggle: Side Loupe vs In-Place */}
            <div
              className="hidden lg:flex items-center bg-[#211C1D]/82 backdrop-blur-xs p-0.5 border border-white/10"
              role="group"
              aria-label="Zoom display mode"
            >
              <button
                type="button"
                onClick={() => onZoomModeChange('panel')}
                className={`px-2 py-1 text-[11px] font-sans font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  zoomMode === 'panel'
                    ? 'bg-[#FCFAF7] text-[#211C1D]'
                    : 'text-stone-300 hover:text-white'
                }`}
                title="Side-by-side high-resolution detail panel"
                aria-pressed={zoomMode === 'panel'}
              >
                <Columns2 className="w-3 h-3" />
                <span>Side Lens</span>
              </button>
              <button
                type="button"
                onClick={() => onZoomModeChange('inline')}
                className={`px-2 py-1 text-[11px] font-sans font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  zoomMode === 'inline'
                    ? 'bg-[#FCFAF7] text-[#211C1D]'
                    : 'text-stone-300 hover:text-white'
                }`}
                title="Magnify directly inside the photo frame"
                aria-pressed={zoomMode === 'inline'}
              >
                <ScanSearch className="w-3 h-3" />
                <span>In-Place</span>
              </button>
            </div>

            {/* Zoom Scale Presets */}
            <div
              className="flex items-center bg-[#211C1D]/82 backdrop-blur-xs p-0.5 border border-white/10"
              role="group"
              aria-label="Zoom magnification level"
            >
              {ZOOM_PRESETS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onZoomLevelChange(lvl)}
                  className={`px-2 py-1 text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    zoomLevel === lvl
                      ? 'bg-[#B91C1C] text-white'
                      : 'text-stone-300 hover:text-white'
                  }`}
                  title={`Magnify ${lvl}x`}
                  aria-pressed={zoomLevel === lvl}
                >
                  {lvl}×
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Desktop High-Resolution Side Detail Panel (Flyout Loupe) */}
      {showSidePanel && stageRect.width > 0 && (
        <div
          data-testid="product-zoom-flyout"
          aria-hidden="true"
          className="hidden lg:flex flex-col absolute top-0 z-30 pointer-events-none bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl overflow-hidden animate-in fade-in duration-150"
          style={{
            left: `${stageRect.width + 56}px`,
            width: `${panelWidth}px`,
            height: `${panelHeight}px`,
          }}
        >
          {/* Quiet Editorial Header */}
          <div
            className="px-4 flex items-center justify-between gap-3 border-b border-[#211C1D]/10 bg-[#FCFAF7] shrink-0"
            style={{ height: `${panelHeaderHeight}px` }}
          >
            <div className="flex items-center gap-2 min-w-0 text-xs text-stone-600 font-sans">
              <span className="font-serif font-medium text-[#211C1D] whitespace-nowrap">
                Fabric &amp; Design Detail
              </span>
              {fabricNote && (
                <>
                  <span aria-hidden="true" className="text-stone-300">
                    ·
                  </span>
                  <span className="truncate text-stone-500">{fabricNote}</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums text-[#211C1D]">
              {isLoadingHighRes && (
                <span className="text-[11px] font-sans text-stone-400">Enhancing…</span>
              )}
              <span className="font-semibold text-[#B91C1C]">{zoomLevel}×</span>
            </div>
          </div>

          {/* Magnified High-Resolution Canvas */}
          <div className="relative flex-1 overflow-hidden bg-[#F5EFE6]">
            <img
              src={loadedHighResSrc}
              alt={`${alt} magnified fabric detail`}
              referrerPolicy="no-referrer"
              draggable={false}
              className="absolute top-0 left-0 max-w-none will-change-transform select-none"
              style={{
                width: `${magnifiedImgWidth}px`,
                height: `${magnifiedImgHeight}px`,
                transform: `translate3d(${translateX}px, ${translateY}px, 0)`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
