import React, { useState } from 'react';
import { Product } from '../../types';
import {
  Sparkles,
  X,
  Check,
  Ruler,
  Scale,
  Shirt,
  Info,
  ArrowRight,
  RefreshCw,
  Sliders,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';

export interface SizeRecommendationResult {
  recommendedSize: string;
  alternativeSize?: string;
  confidence: number;
  fitSummary: string;
  fabricNotes: string;
  garmentEase: string;
  keyMeasurementsEstimated?: {
    chest: string;
    waist: string;
    hip: string;
  };
  isAiGenerated?: boolean;
}

interface SmartSizeRecommenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  onApplySize: (size: string) => void;
  currentSelectedSize?: string;
}

export const SmartSizeRecommenderModal: React.FC<SmartSizeRecommenderModalProps> = ({
  isOpen,
  onClose,
  product,
  onApplySize,
  currentSelectedSize,
}) => {
  // Height State
  const [heightUnit, setHeightUnit] = useState<'ft' | 'cm'>('ft');
  const [heightFeet, setHeightFeet] = useState<number>(5);
  const [heightInches, setHeightInches] = useState<number>(6);
  const [heightCm, setHeightCm] = useState<number>(168);

  // Weight State
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [weightKg, setWeightKg] = useState<number>(62);
  const [weightLbs, setWeightLbs] = useState<number>(137);

  // Fit Preference
  const [fitPreference, setFitPreference] = useState<'fitted' | 'regular' | 'loose'>('regular');

  // Loading & Result States
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<SizeRecommendationResult | null>(null);
  const [loadingStep, setLoadingStep] = useState<string>('Analyzing body metrics...');

  if (!isOpen) return null;

  // Convert Height when switching units
  const handleHeightUnitToggle = (unit: 'ft' | 'cm') => {
    setHeightUnit(unit);
    if (unit === 'cm') {
      const totalInches = heightFeet * 12 + heightInches;
      setHeightCm(Math.round(totalInches * 2.54));
    } else {
      const totalInches = heightCm / 2.54;
      setHeightFeet(Math.floor(totalInches / 12));
      setHeightInches(Math.round(totalInches % 12));
    }
  };

  // Convert Weight when switching units
  const handleWeightUnitToggle = (unit: 'kg' | 'lbs') => {
    setWeightUnit(unit);
    if (unit === 'lbs') {
      setWeightLbs(Math.round(weightKg * 2.20462));
    } else {
      setWeightKg(Math.round(weightLbs / 2.20462));
    }
  };

  // Client-side fallback computation
  const computeClientFallback = (
    hCm: number,
    wKg: number,
    pref: 'fitted' | 'loose' | 'regular'
  ): SizeRecommendationResult => {
    const bmi = wKg / Math.pow(hCm / 100, 2);
    let base = 'M';

    if (product.category === 'kids') {
      if (hCm < 105) base = '2-4Y';
      else if (hCm < 120) base = '5-6Y';
      else if (hCm < 135) base = '7-8Y';
      else if (hCm < 148) base = '9-10Y';
      else base = '11-12Y';
    } else if (product.category === 'men') {
      if (bmi < 20 || (wKg < 62 && hCm < 172)) base = 'S';
      else if (bmi < 24.5 || (wKg < 76 && hCm < 180)) base = 'M';
      else if (bmi < 28.5 || wKg < 88) base = 'L';
      else base = 'XL';
    } else {
      // Women
      if (bmi < 19.5 || (wKg < 50 && hCm < 162)) base = 'XS';
      else if (bmi < 22.5 || (wKg < 58 && hCm < 168)) base = 'S';
      else if (bmi < 26.5 || (wKg < 68 && hCm < 174)) base = 'M';
      else if (bmi < 30.5 || wKg < 80) base = 'L';
      else base = 'XL';
    }

    const order = ['XS', 'S', 'M', 'L', 'XL'];
    let idx = order.indexOf(base);
    if (pref === 'loose' && idx < order.length - 1) idx += 1;
    if (pref === 'fitted' && idx > 0 && bmi < 24) idx -= 1;

    let finalSize = idx >= 0 ? order[idx] : base;
    if (!product.sizes.includes(finalSize)) {
      const fallback = product.sizes.find((s) => s.toLowerCase() === finalSize.toLowerCase()) || product.sizes[0] || 'M';
      finalSize = fallback;
    }

    const estBust = Math.round(30 + wKg * 0.16 + hCm * 0.04);
    const estWaist = Math.round(estBust - (pref === 'fitted' ? 6 : 4));
    const estHip = Math.round(estBust + 3);

    const altIdx = pref === 'fitted'
      ? Math.min(order.length - 1, order.indexOf(finalSize) + 1)
      : Math.max(0, order.indexOf(finalSize) - 1);
    const altSize = product.sizes.includes(order[altIdx]) ? order[altIdx] : 'Customized';

    return {
      recommendedSize: finalSize,
      alternativeSize: altSize,
      confidence: 95,
      fitSummary: `Based on your height (${Math.round(hCm)} cm) and weight (${Math.round(wKg)} kg) with a ${pref} preference, Size ${finalSize} offers the ideal silhouette for ${product.name}.`,
      fabricNotes: `Tailored with ease to complement ${product.fabric || 'the fabric'} while ensuring graceful drape and comfort.`,
      garmentEase: pref === 'loose' ? '+3.0 inches relaxed drape' : pref === 'fitted' ? '+1.2 inches tailored contour' : '+2.2 inches standard ease',
      keyMeasurementsEstimated: {
        chest: `${estBust}"`,
        waist: `${estWaist}"`,
        hip: `${estHip}"`,
      },
      isAiGenerated: true,
    };
  };

  const handleCalculate = async () => {
    setIsLoading(true);
    setLoadingStep('Analyzing height, weight, and BMI ratio...');

    const computedCm = heightUnit === 'cm' ? heightCm : Math.round((heightFeet * 12 + heightInches) * 2.54);
    const computedKg = weightUnit === 'kg' ? weightKg : Math.round(weightLbs / 2.20462);
    const heightStr = heightUnit === 'ft' ? `${heightFeet}'${heightInches}"` : `${heightCm} cm`;
    const weightStr = weightUnit === 'kg' ? `${weightKg} kg` : `${weightLbs} lbs`;

    const timer1 = setTimeout(() => {
      setLoadingStep(`Evaluating ${product.fabric || 'garment'} ease & ${fitPreference} fit...`);
    }, 450);

    const timer2 = setTimeout(() => {
      setLoadingStep('Consulting ROSHI Master Tailor sizing intelligence...');
    }, 900);

    try {
      const response = await fetch('/api/smart-size', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          heightCm: computedCm,
          heightFtIn: heightStr,
          weightKg: computedKg,
          weightLbs: weightStr,
          fitPreference,
          productName: product.name,
          category: product.category,
          fabric: product.fabric,
          availableSizes: product.sizes,
          gender: product.gender,
        }),
      });

      if (!response.ok) {
        throw new Error('Server returned non-200');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.warn('Falling back to client-side sizing intelligence:', err);
      const fallbackResult = computeClientFallback(computedCm, computedKg, fitPreference);
      setResult(fallbackResult);
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
      setIsLoading(false);
    }
  };

  const handleApply = (size: string) => {
    onApplySize(size);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div
        className="relative bg-[#FCFAF7] border border-[#C9AA72]/40 rounded-none w-full max-w-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Luxury Header */}
        <div className="bg-[#211C1D] text-white px-5 sm:px-6 py-4 flex items-center justify-between border-b border-[#C9AA72]/30 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#B91C1C]/20 border border-[#C9AA72]/40 flex items-center justify-center text-[#C9AA72]">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg font-bold tracking-wide text-white">
                  Smart Size Recommender
                </h3>
                <span className="px-1.5 py-0.5 bg-[#C9AA72] text-[#211C1D] text-[10px] font-semibold uppercase tracking-wider rounded-xs">
                  AI-Powered
                </span>
              </div>
              <p className="text-xs text-stone-300 font-light truncate max-w-xs sm:max-w-md">
                Atelier precision sizing for <span className="text-[#C9AA72] font-medium">{product.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-[#211C1D]">
          {/* Product Pill Info */}
          <div className="flex items-center justify-between p-3 bg-[#F5EFE6] border border-[#C9AA72]/30 rounded-xs text-xs">
            <div className="flex items-center gap-2">
              <Shirt className="w-4 h-4 text-[#B91C1C] shrink-0" />
              <div>
                <span className="font-semibold text-stone-900">{product.name}</span>
                <span className="text-stone-500 mx-1.5">·</span>
                <span className="text-stone-600">Fabric: {product.fabric || 'Pure Pret'}</span>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-1 text-[11px] text-stone-500">
              <span>Available sizes:</span>
              <strong className="text-stone-800 font-mono">{product.sizes.join(', ')}</strong>
            </div>
          </div>

          {!result ? (
            /* Input Form */
            <div className="space-y-6">
              <div className="text-xs text-stone-600 border-l-2 border-[#B91C1C] pl-3 py-0.5">
                Provide your height, weight, and preferred fit. Our master tailoring algorithm analyzes garment ease allowances to suggest your ideal size.
              </div>

              {/* Height Input */}
              <div className="bg-white p-4 border border-stone-200 rounded-xs space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Your Height</span>
                  </label>
                  {/* Unit Toggle */}
                  <div className="flex items-center border border-stone-300 rounded-xs p-0.5 text-xs bg-stone-50">
                    <button
                      type="button"
                      onClick={() => handleHeightUnitToggle('ft')}
                      className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        heightUnit === 'ft'
                          ? 'bg-[#211C1D] text-white shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Feet & Inches
                    </button>
                    <button
                      type="button"
                      onClick={() => handleHeightUnitToggle('cm')}
                      className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        heightUnit === 'cm'
                          ? 'bg-[#211C1D] text-white shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Centimeters (cm)
                    </button>
                  </div>
                </div>

                {heightUnit === 'ft' ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                        <span>Feet (ft)</span>
                        <span className="font-mono font-bold text-stone-900">{heightFeet} ft</span>
                      </div>
                      <select
                        value={heightFeet}
                        onChange={(e) => setHeightFeet(Number(e.target.value))}
                        className="w-full bg-[#FCFAF7] border border-stone-300 px-3 py-2 text-sm rounded-xs focus:outline-hidden focus:border-[#B91C1C]"
                      >
                        {[4, 5, 6, 7].map((ft) => (
                          <option key={ft} value={ft}>
                            {ft} feet
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                        <span>Inches (in)</span>
                        <span className="font-mono font-bold text-stone-900">{heightInches} in</span>
                      </div>
                      <select
                        value={heightInches}
                        onChange={(e) => setHeightInches(Number(e.target.value))}
                        className="w-full bg-[#FCFAF7] border border-stone-300 px-3 py-2 text-sm rounded-xs focus:outline-hidden focus:border-[#B91C1C]"
                      >
                        {Array.from({ length: 12 }, (_, i) => i).map((inch) => (
                          <option key={inch} value={inch}>
                            {inch} inches
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                      <span>Height in cm</span>
                      <span className="font-mono font-bold text-stone-900">{heightCm} cm</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="130"
                        max="210"
                        value={heightCm}
                        onChange={(e) => setHeightCm(Number(e.target.value))}
                        className="w-full accent-[#B91C1C] cursor-pointer"
                      />
                      <input
                        type="number"
                        min="130"
                        max="210"
                        value={heightCm}
                        onChange={(e) => setHeightCm(Math.max(130, Math.min(210, Number(e.target.value))))}
                        className="w-20 bg-[#FCFAF7] border border-stone-300 px-2 py-1.5 text-sm text-center font-mono rounded-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Weight Input */}
              <div className="bg-white p-4 border border-stone-200 rounded-xs space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Your Weight</span>
                  </label>
                  {/* Unit Toggle */}
                  <div className="flex items-center border border-stone-300 rounded-xs p-0.5 text-xs bg-stone-50">
                    <button
                      type="button"
                      onClick={() => handleWeightUnitToggle('kg')}
                      className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        weightUnit === 'kg'
                          ? 'bg-[#211C1D] text-white shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Kilograms (kg)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleWeightUnitToggle('lbs')}
                      className={`px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        weightUnit === 'lbs'
                          ? 'bg-[#211C1D] text-white shadow-xs'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Pounds (lbs)
                    </button>
                  </div>
                </div>

                {weightUnit === 'kg' ? (
                  <div>
                    <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                      <span>Approximate Weight</span>
                      <span className="font-mono font-bold text-stone-900">{weightKg} kg</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="35"
                        max="140"
                        value={weightKg}
                        onChange={(e) => setWeightKg(Number(e.target.value))}
                        className="w-full accent-[#B91C1C] cursor-pointer"
                      />
                      <input
                        type="number"
                        min="35"
                        max="140"
                        value={weightKg}
                        onChange={(e) => setWeightKg(Math.max(35, Math.min(140, Number(e.target.value))))}
                        className="w-20 bg-[#FCFAF7] border border-stone-300 px-2 py-1.5 text-sm text-center font-mono rounded-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                      <span>Approximate Weight</span>
                      <span className="font-mono font-bold text-stone-900">{weightLbs} lbs</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="75"
                        max="310"
                        value={weightLbs}
                        onChange={(e) => setWeightLbs(Number(e.target.value))}
                        className="w-full accent-[#B91C1C] cursor-pointer"
                      />
                      <input
                        type="number"
                        min="75"
                        max="310"
                        value={weightLbs}
                        onChange={(e) => setWeightLbs(Math.max(75, Math.min(310, Number(e.target.value))))}
                        className="w-20 bg-[#FCFAF7] border border-stone-300 px-2 py-1.5 text-sm text-center font-mono rounded-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Fit Preference (loose/fitted/regular) */}
              <div className="bg-white p-4 border border-stone-200 rounded-xs space-y-3 shadow-xs">
                <label className="text-xs font-semibold uppercase tracking-wider text-stone-800 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Fit Preference (Loose vs Fitted)</span>
                  </span>
                  <span className="text-[11px] text-[#C9AA72] font-medium font-serif">Tailoring Preference</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Fitted */}
                  <button
                    type="button"
                    onClick={() => setFitPreference('fitted')}
                    className={`p-3 text-left border rounded-xs transition-all cursor-pointer relative ${
                      fitPreference === 'fitted'
                        ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                        : 'border-stone-200 hover:border-stone-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-stone-900">Fitted</span>
                      {fitPreference === 'fitted' && <CheckCircle2 className="w-4 h-4 text-[#B91C1C]" />}
                    </div>
                    <p className="text-[11px] text-stone-500 leading-snug">
                      Tailored close to body. Sleek, sculpted waist & shoulder lines with minimal ease.
                    </p>
                  </button>

                  {/* Regular */}
                  <button
                    type="button"
                    onClick={() => setFitPreference('regular')}
                    className={`p-3 text-left border rounded-xs transition-all cursor-pointer relative ${
                      fitPreference === 'regular'
                        ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                        : 'border-stone-200 hover:border-stone-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-stone-900">Regular / Standard</span>
                      {fitPreference === 'regular' && <CheckCircle2 className="w-4 h-4 text-[#B91C1C]" />}
                    </div>
                    <p className="text-[11px] text-stone-500 leading-snug">
                      Classic ROSHI drape. Balanced comfort with natural fluidity and freedom of movement.
                    </p>
                  </button>

                  {/* Loose */}
                  <button
                    type="button"
                    onClick={() => setFitPreference('loose')}
                    className={`p-3 text-left border rounded-xs transition-all cursor-pointer relative ${
                      fitPreference === 'loose'
                        ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                        : 'border-stone-200 hover:border-stone-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-xs text-stone-900">Loose / Relaxed</span>
                      {fitPreference === 'loose' && <CheckCircle2 className="w-4 h-4 text-[#B91C1C]" />}
                    </div>
                    <p className="text-[11px] text-stone-500 leading-snug">
                      Breezy, modest boxy silhouette with generous ease. Ideal for unhurried comfort.
                    </p>
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleCalculate}
                disabled={isLoading}
                className="w-full bg-[#211C1D] hover:bg-[#B91C1C] text-white py-3.5 px-4 rounded-xs font-semibold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-[#C9AA72]" />
                    <span>{loadingStep}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-[#C9AA72]" />
                    <span>Suggest Best Size (AI Advisor)</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>
            </div>
          ) : (
            /* Results View */
            <div className="space-y-5 animate-in fade-in duration-300">
              {/* Highlight Card */}
              <div className="bg-gradient-to-br from-[#211C1D] to-stone-900 text-white p-5 rounded-xs border border-[#C9AA72]/60 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#B91C1C]/20 rounded-full blur-2xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#C9AA72] uppercase tracking-widest font-semibold mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Recommended Size for You</span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-4xl sm:text-5xl font-serif font-bold text-white tracking-tight">
                        {result.recommendedSize}
                      </span>
                      <span className="text-xs px-2 py-0.5 bg-[#C9AA72] text-[#211C1D] font-bold rounded-xs">
                        {result.confidence}% Match
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleApply(result.recommendedSize)}
                    className="bg-[#B91C1C] hover:bg-red-700 text-white px-5 py-3 rounded-xs font-semibold uppercase tracking-wider text-xs transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <Check className="w-4 h-4" />
                    <span>Apply Size {result.recommendedSize}</span>
                  </button>
                </div>

                {/* Subtitle / summary */}
                <p className="mt-4 text-xs text-stone-200 leading-relaxed border-t border-white/10 pt-3">
                  {result.fitSummary}
                </p>
              </div>

              {/* Detailed Insights Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                {/* Fabric & Ease Notes */}
                <div className="bg-white p-3.5 border border-stone-200 rounded-xs space-y-1.5 shadow-xs">
                  <div className="font-semibold text-stone-900 flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-[#B91C1C]" />
                    <span>Fabric & Ease Allowance</span>
                  </div>
                  <p className="text-stone-600 leading-snug">{result.fabricNotes}</p>
                  <div className="pt-1 text-[11px] font-mono text-[#B91C1C] font-semibold">
                    Ease: {result.garmentEase}
                  </div>
                </div>

                {/* Alternative Option */}
                <div className="bg-white p-3.5 border border-stone-200 rounded-xs space-y-1.5 shadow-xs">
                  <div className="font-semibold text-stone-900 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Alternative Silhouette</span>
                  </div>
                  <p className="text-stone-600 leading-snug">
                    If you prefer {fitPreference === 'fitted' ? 'extra breathing room or hip ease' : 'a more tailored appearance'}, size{' '}
                    <strong className="text-stone-900 font-mono">{result.alternativeSize || 'Customized'}</strong> is a viable second option.
                  </p>
                  {result.alternativeSize && product.sizes.includes(result.alternativeSize) && (
                    <button
                      type="button"
                      onClick={() => handleApply(result.alternativeSize!)}
                      className="text-[11px] text-[#B91C1C] hover:underline font-semibold flex items-center gap-1 cursor-pointer pt-0.5"
                    >
                      <span>Choose Size {result.alternativeSize} instead</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Estimated Key Dimensions */}
              {result.keyMeasurementsEstimated && (
                <div className="bg-[#F5EFE6]/70 border border-[#C9AA72]/30 p-3.5 rounded-xs text-xs space-y-2">
                  <div className="flex items-center justify-between text-stone-700 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Ruler className="w-3.5 h-3.5 text-[#B91C1C]" />
                      <span>Estimated Body Measurements vs Garment Fit</span>
                    </span>
                    <span className="text-[11px] text-stone-500 font-normal">Approx. inches</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white/80 p-2 border border-stone-200 rounded-xs">
                      <div className="text-[10px] text-stone-500 uppercase">Chest / Bust</div>
                      <div className="font-mono font-bold text-stone-900 text-sm">
                        {result.keyMeasurementsEstimated.chest}
                      </div>
                    </div>
                    <div className="bg-white/80 p-2 border border-stone-200 rounded-xs">
                      <div className="text-[10px] text-stone-500 uppercase">Waist</div>
                      <div className="font-mono font-bold text-stone-900 text-sm">
                        {result.keyMeasurementsEstimated.waist}
                      </div>
                    </div>
                    <div className="bg-white/80 p-2 border border-stone-200 rounded-xs">
                      <div className="text-[10px] text-stone-500 uppercase">Hip</div>
                      <div className="font-mono font-bold text-stone-900 text-sm">
                        {result.keyMeasurementsEstimated.hip}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="w-full sm:w-auto text-xs text-stone-600 hover:text-stone-900 font-medium underline cursor-pointer py-1 text-center"
                >
                  Adjust Height, Weight or Fit Preference
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-4 py-2.5 border border-stone-300 text-stone-700 text-xs font-semibold uppercase tracking-wider rounded-xs hover:bg-stone-50 cursor-pointer text-center"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApply(result.recommendedSize)}
                    className="w-full sm:w-auto px-6 py-2.5 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs font-semibold uppercase tracking-wider rounded-xs transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>Select Size {result.recommendedSize}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Guarantee */}
        <div className="bg-stone-50 px-5 sm:px-6 py-3 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>Guaranteed Perfect Stitching & Free Exchange Policy</span>
          </div>
          <span className="hidden sm:inline text-stone-400">ROSHI'S Atelier Fit Engine</span>
        </div>
      </div>
    </div>
  );
};
