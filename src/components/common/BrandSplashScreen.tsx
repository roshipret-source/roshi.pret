import React, { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';

const DEFAULT_ROSHIS_LOGO =
  '/uploads/1792342826329_5is5o_WhatsApp_Image_2026-09-30_at_8.jpeg';

const HOLD_BEFORE_FADE_MS = 2000;
const FADE_DURATION_MS = 650;

export const BrandSplashScreen: React.FC = () => {
  const { storeSettings } = useStore();
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>('visible');
  const [imgFailed, setImgFailed] = useState(false);

  const logoUrl = storeSettings?.customBrandLogoUrl || DEFAULT_ROSHIS_LOGO;

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, HOLD_BEFORE_FADE_MS);

    const removeTimer = window.setTimeout(() => {
      setPhase('done');
    }, HOLD_BEFORE_FADE_MS + FADE_DURATION_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (phase === 'done') {
    return null;
  }

  return (
    <div
      aria-hidden={phase === 'fading'}
      className={`fixed inset-0 z-[2147483647] flex items-center justify-center bg-[#F5EFE6] transition-opacity duration-[650ms] ease-out select-none ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {!imgFailed ? (
        <img
          src={logoUrl}
          alt="ROSHI’S"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          onError={() => setImgFailed(true)}
          className={`w-[62vw] max-w-[300px] sm:max-w-[360px] h-auto object-contain mix-blend-multiply transition-all duration-[650ms] ease-out ${
            phase === 'fading' ? 'opacity-0 scale-[0.98]' : 'opacity-100 scale-100'
          }`}
        />
      ) : (
        <span
          className={`font-serif font-bold tracking-[0.08em] text-[#211C1D] text-4xl sm:text-5xl transition-all duration-[650ms] ease-out ${
            phase === 'fading' ? 'opacity-0 scale-[0.98]' : 'opacity-100 scale-100'
          }`}
        >
          ROSHI’S
        </span>
      )}
    </div>
  );
};
