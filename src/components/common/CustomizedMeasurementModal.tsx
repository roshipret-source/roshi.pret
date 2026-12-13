import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  X,
  Ruler,
  Send,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  HelpCircle,
  Phone,
  User,
  FileText,
  ChevronDown,
  ChevronUp,
  Tag,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { Product, CustomizedMeasurements, CustomizedMeasurementOrder } from '../../types';

export interface CustomizedMeasurementModalProps {
  isOpen: boolean;
  onClose: () => void;
  product?: Product | null;
  initialMeasurements?: CustomizedMeasurements | null;
  onSave?: (measurements: CustomizedMeasurements) => void;
  directAddToCart?: boolean;
  selectedColor?: string;
  quantity?: number;
}

export const CustomizedMeasurementModal: React.FC<CustomizedMeasurementModalProps> = ({
  isOpen,
  onClose,
  product: propProduct,
  initialMeasurements,
  onSave,
  directAddToCart = false,
  selectedColor,
  quantity = 1,
}) => {
  const {
    products,
    addCustomizedOrder,
    storeSettings,
    addToCart,
    navigate,
    showToast,
    formatPrice,
  } = useStore() as any;

  // Resolve target product: if passed directly, use it. Otherwise, look for active product or fallback to a Men product if in men wear context.
  const activeProduct: Product | undefined = React.useMemo(() => {
    if (propProduct) return propProduct;
    // Fallback if opened generically
    return products.find((p: Product) => p.category === 'men') || products[0];
  }, [propProduct, products]);

  const [unit, setUnit] = useState<'inches' | 'cm'>(initialMeasurements?.unit || 'inches');
  const [fullName, setFullName] = useState(initialMeasurements?.fullName || '');
  const [phone, setPhone] = useState(initialMeasurements?.phone || '');
  const [productRef, setProductRef] = useState('');

  // Men & Apparel Measurements
  const [height, setHeight] = useState(initialMeasurements?.height || '');
  const [shoulder, setShoulder] = useState(initialMeasurements?.shoulder || '');
  const [bustChest, setBustChest] = useState(initialMeasurements?.bustChest || '');
  const [waist, setWaist] = useState(initialMeasurements?.waist || '');
  const [hip, setHip] = useState(initialMeasurements?.hip || '');
  const [armhole, setArmhole] = useState(initialMeasurements?.armhole || '');
  const [sleeveLength, setSleeveLength] = useState(initialMeasurements?.sleeveLength || '');
  const [upperArm, setUpperArm] = useState(initialMeasurements?.upperArm || '');
  const [wrist, setWrist] = useState(initialMeasurements?.wrist || '');
  const [shirtKurtaLength, setShirtKurtaLength] = useState(initialMeasurements?.shirtKurtaLength || '');
  const [trouserLength, setTrouserLength] = useState(initialMeasurements?.trouserLength || '');
  const [thigh, setThigh] = useState(initialMeasurements?.thigh || '');
  const [knee, setKnee] = useState(initialMeasurements?.knee || '');
  const [bottomAnkle, setBottomAnkle] = useState(initialMeasurements?.bottomAnkle || '');
  const [otherMeasurement, setOtherMeasurement] = useState(initialMeasurements?.otherMeasurement || '');
  const [specialInstructions, setSpecialInstructions] = useState(initialMeasurements?.specialInstructions || '');

  // UI state
  const [showGuide, setShowGuide] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [nameError, setNameError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [submittedOrderInfo, setSubmittedOrderInfo] = useState<CustomizedMeasurementOrder | null>(null);

  useEffect(() => {
    if (activeProduct) {
      setProductRef(`${activeProduct.name} (SKU: ${activeProduct.sku})`);
    }
  }, [activeProduct]);

  useEffect(() => {
    if (initialMeasurements) {
      setFullName(initialMeasurements.fullName || '');
      setPhone(initialMeasurements.phone || '');
      setUnit(initialMeasurements.unit || 'inches');
      setHeight(initialMeasurements.height || '');
      setShoulder(initialMeasurements.shoulder || '');
      setBustChest(initialMeasurements.bustChest || '');
      setWaist(initialMeasurements.waist || '');
      setHip(initialMeasurements.hip || '');
      setArmhole(initialMeasurements.armhole || '');
      setSleeveLength(initialMeasurements.sleeveLength || '');
      setUpperArm(initialMeasurements.upperArm || '');
      setWrist(initialMeasurements.wrist || '');
      setShirtKurtaLength(initialMeasurements.shirtKurtaLength || '');
      setTrouserLength(initialMeasurements.trouserLength || '');
      setThigh(initialMeasurements.thigh || '');
      setKnee(initialMeasurements.knee || '');
      setBottomAnkle(initialMeasurements.bottomAnkle || '');
      setOtherMeasurement(initialMeasurements.otherMeasurement || '');
      setSpecialInstructions(initialMeasurements.specialInstructions || '');
    }
  }, [initialMeasurements, isOpen]);

  if (!isOpen) return null;

  // Pakistani phone number validation (+92 3XX XXXXXXX or 03XXXXXXXXX) or international
  const validatePhone = (value: string): boolean => {
    const cleaned = value.replace(/[\s-]/g, '');
    const pkRegex = /^((\+92|0092|92)?(3\d{2})|03\d{2})\d{7}$/;
    const intlRegex = /^\+?[0-9]{8,15}$/;
    return pkRegex.test(cleaned) || intlRegex.test(cleaned);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPhone(val);
    if (phoneError && val.trim()) {
      if (validatePhone(val)) {
        setPhoneError('');
      }
    }
  };

  const isMenWear = activeProduct?.category === 'men' || (activeProduct?.subcategory || '').toLowerCase().includes('men');

  const gatherMeasurements = (): CustomizedMeasurements => {
    return {
      fullName: fullName.trim(),
      phone: phone.trim(),
      productRef: productRef.trim() || (activeProduct ? `${activeProduct.name} (SKU: ${activeProduct.sku})` : "ROSHI'S Custom Article"),
      unit,
      height: height.trim() || undefined,
      shoulder: shoulder.trim() || undefined,
      bustChest: bustChest.trim() || undefined,
      waist: waist.trim() || undefined,
      hip: hip.trim() || undefined,
      armhole: armhole.trim() || undefined,
      sleeveLength: sleeveLength.trim() || undefined,
      upperArm: upperArm.trim() || undefined,
      wrist: wrist.trim() || undefined,
      shirtKurtaLength: shirtKurtaLength.trim() || undefined,
      trouserLength: trouserLength.trim() || undefined,
      thigh: thigh.trim() || undefined,
      knee: knee.trim() || undefined,
      bottomAnkle: bottomAnkle.trim() || undefined,
      otherMeasurement: otherMeasurement.trim() || undefined,
      specialInstructions: specialInstructions.trim() || undefined,
      submittedAt: new Date().toISOString(),
    };
  };

  const handleSubmit = (actionType: 'save' | 'whatsapp') => {
    let hasError = false;

    if (!fullName.trim()) {
      setNameError('Please provide your full name.');
      hasError = true;
    } else {
      setNameError('');
    }

    if (!phone.trim()) {
      setPhoneError('WhatsApp / Phone number is required for custom stitching.');
      hasError = true;
    } else if (!validatePhone(phone)) {
      setPhoneError('Please enter a valid phone number (e.g. +92 307 8889147 or 0307 8889147).');
      hasError = true;
    } else {
      setPhoneError('');
    }

    if (hasError) return;

    const measurements = gatherMeasurements();
    setIsSubmitting(true);

    // Capture the exact article image, ID, SKU, and details
    const capturedImage =
      activeProduct?.images?.[0] ||
      'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=900&q=80';

    // 1. Create permanent CustomizedMeasurementOrder record for Admin Panel
    const newOrderRecord = addCustomizedOrder({
      customerName: fullName.trim(),
      phone: phone.trim(),
      productId: activeProduct?.id || 'custom-article',
      productSku: activeProduct?.sku || 'RSH-CUSTOM',
      productName: activeProduct?.name || "ROSHI'S Tailored Article",
      productCategory: activeProduct?.category || 'men',
      productSubcategory: activeProduct?.subcategory || (isMenWear ? 'Men Wear' : 'Apparel'),
      productImage: capturedImage,
      productPrice: activeProduct?.price || 0,
      selectedColor: selectedColor || activeProduct?.colors?.[0]?.name || 'Standard',
      size: 'Customized',
      measurements,
      specialInstructions: specialInstructions.trim() || undefined,
      status: 'Pending',
    });

    setSubmittedOrderInfo(newOrderRecord);

    // 2. If WhatsApp was requested, trigger WhatsApp pre-filled chat
    if (actionType === 'whatsapp') {
      const officialNumber = storeSettings?.whatsappNumber || '923078889147';
      const lines = [
        `*ROSHI’S CUSTOMIZED ORDER & MEASUREMENTS*`,
        `──────────────────────`,
        `*Customer Name:* ${measurements.fullName}`,
        `*Phone / WhatsApp:* ${measurements.phone}`,
        `*Article Name:* ${activeProduct?.name || measurements.productRef}`,
        `*Article SKU / ID:* ${activeProduct?.sku || activeProduct?.id || 'N/A'}`,
        `*Category:* ${activeProduct?.category?.toUpperCase()} · ${activeProduct?.subcategory || 'Custom'}`,
        `*Measurement Unit:* ${measurements.unit.toUpperCase()}`,
        `──────────────────────`,
        `*MEASUREMENTS:*`,
        measurements.height ? `• Height: ${measurements.height}` : '',
        measurements.shoulder ? `• Shoulder: ${measurements.shoulder} ${measurements.unit}` : '',
        measurements.bustChest ? `• Chest / Bust: ${measurements.bustChest} ${measurements.unit}` : '',
        measurements.waist ? `• Waist: ${measurements.waist} ${measurements.unit}` : '',
        measurements.hip ? `• Hip: ${measurements.hip} ${measurements.unit}` : '',
        measurements.armhole ? `• Armhole: ${measurements.armhole} ${measurements.unit}` : '',
        measurements.sleeveLength ? `• Sleeve Length: ${measurements.sleeveLength} ${measurements.unit}` : '',
        measurements.upperArm ? `• Upper Arm: ${measurements.upperArm} ${measurements.unit}` : '',
        measurements.wrist ? `• Wrist: ${measurements.wrist} ${measurements.unit}` : '',
        measurements.shirtKurtaLength ? `• Kurta / Shirt Length: ${measurements.shirtKurtaLength} ${measurements.unit}` : '',
        measurements.trouserLength ? `• Trouser Length: ${measurements.trouserLength} ${measurements.unit}` : '',
        measurements.thigh ? `• Thigh: ${measurements.thigh} ${measurements.unit}` : '',
        measurements.knee ? `• Knee: ${measurements.knee} ${measurements.unit}` : '',
        measurements.bottomAnkle ? `• Bottom / Paincha: ${measurements.bottomAnkle} ${measurements.unit}` : '',
        measurements.otherMeasurement ? `• Other: ${measurements.otherMeasurement}` : '',
        measurements.specialInstructions ? `\n*SPECIAL INSTRUCTIONS:*\n${measurements.specialInstructions}` : '',
        `──────────────────────`,
        `Please confirm my custom stitching request. Thank you!`,
      ].filter(Boolean).join('\n');

      const isMobile =
        typeof navigator !== 'undefined' &&
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const waUrl = isMobile
        ? `https://wa.me/${officialNumber}?text=${encodeURIComponent(lines)}`
        : `https://web.whatsapp.com/send?phone=${officialNumber}&text=${encodeURIComponent(lines)}`;

      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }

    if (onSave) {
      onSave(measurements);
    }

    if (directAddToCart && activeProduct) {
      const color = selectedColor || activeProduct.colors[0]?.name || 'Standard';
      addToCart(activeProduct, 'Customized', color, quantity, measurements);
      showToast(`Customized "${activeProduct.name}" added to bag with your measurements!`, 'success');
    }

    setIsSubmitting(false);
    setShowSuccessDialog(true);
  };

  const handleFinishSuccess = () => {
    setShowSuccessDialog(false);
    onClose();
  };

  const articleImg =
    activeProduct?.images?.[0] ||
    'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=900&q=80';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-3xl bg-[#FCFAF7] border border-[#211C1D]/20 shadow-2xl z-10 max-h-[92vh] flex flex-col my-auto overflow-hidden rounded-xl">
        {/* Header */}
        <div className="px-5 sm:px-8 py-4 border-b border-[#211C1D]/10 bg-[#F5EFE6]/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#B91C1C]/10 border border-[#B91C1C]/20 flex items-center justify-center text-[#B91C1C] shrink-0">
              <Sparkles className="w-5 h-5 text-[#B91C1C]" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#B91C1C] block">
                ROSHI’S Atelier Tailoring · {isMenWear ? 'Men Wear Special' : 'Custom Fit'}
              </span>
              <h2 className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium leading-tight">
                Customized Measurement Form
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-[#211C1D] hover:bg-stone-200/50 rounded-full transition-colors cursor-pointer"
            aria-label="Close customized measurement form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 space-y-5 text-xs text-[#211C1D]">
          {/* ============================================================ */}
          {/* TOP ARTICLE LINKING CARD (AUTOMATICALLY CAPTURED & DISPLAYED) */}
          {/* ============================================================ */}
          {activeProduct && (
            <div className="bg-white border border-[#211C1D]/15 rounded-xl p-3.5 sm:p-4 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {/* Captured Exact Product Image */}
                <div className="relative w-20 h-24 sm:w-22 sm:h-28 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0 shadow-2xs">
                  <img
                    src={articleImg}
                    alt={activeProduct.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute top-1 left-1 bg-[#211C1D]/85 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                    Linked
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-[#B91C1C] border border-rose-200">
                      {activeProduct.category?.toUpperCase()}
                    </span>
                    {activeProduct.subcategory && (
                      <span className="text-[11px] text-stone-500 font-medium">
                        • {activeProduct.subcategory}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-stone-400">
                      ID: {activeProduct.id}
                    </span>
                  </div>

                  <h3 className="font-serif text-base sm:text-lg font-bold text-stone-900 leading-tight truncate">
                    {activeProduct.name}
                  </h3>

                  <div className="flex items-center gap-3 mt-1.5 text-xs text-stone-600 flex-wrap">
                    <span className="font-mono font-bold text-stone-900 bg-stone-100 px-2 py-0.5 rounded text-[11px]">
                      SKU: {activeProduct.sku}
                    </span>
                    {selectedColor && (
                      <span className="text-stone-600 text-[11px]">
                        Color: <strong>{selectedColor}</strong>
                      </span>
                    )}
                    {typeof activeProduct.price === 'number' && (
                      <span className="text-[#B91C1C] font-semibold font-mono text-xs">
                        PKR {activeProduct.price.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Exact article photo and details locked to this measurement submission.</span>
                  </p>
                </div>
              </div>

              {/* Unit Switcher */}
              <div className="self-end sm:self-center shrink-0 bg-[#FAF6F0] p-1.5 border border-[#C9AA72]/40 rounded-lg">
                <span className="text-[10px] uppercase font-bold text-stone-500 block text-center mb-1">
                  Units
                </span>
                <div className="inline-flex rounded border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setUnit('inches')}
                    className={`px-2.5 py-1 font-mono text-xs font-semibold cursor-pointer ${
                      unit === 'inches' ? 'bg-[#211C1D] text-white' : 'text-stone-600'
                    }`}
                  >
                    Inches
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnit('cm')}
                    className={`px-2.5 py-1 font-mono text-xs font-semibold cursor-pointer ${
                      unit === 'cm' ? 'bg-[#211C1D] text-white' : 'text-stone-600'
                    }`}
                  >
                    CM
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Section 1: Customer Contact Information */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-[#211C1D]/10">
              <User className="w-4 h-4 text-[#B91C1C]" />
              <h3 className="font-serif text-sm sm:text-base font-bold text-[#211C1D] uppercase tracking-wider">
                1. Customer Contact Details
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#211C1D] mb-1">
                  Full Name <span className="text-[#B91C1C]">* REQUIRED</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (nameError) setNameError('');
                  }}
                  placeholder="e.g. Tariq Mansoor"
                  className={`w-full px-3.5 py-2.5 bg-stone-50 border text-xs focus:outline-none focus:bg-white focus:border-[#B91C1C] transition-colors rounded-lg ${
                    nameError ? 'border-red-500 bg-red-50/20' : 'border-stone-300'
                  }`}
                  required
                />
                {nameError && (
                  <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{nameError}</span>
                  </p>
                )}
              </div>

              {/* WhatsApp / Phone Number */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider font-semibold text-[#211C1D] mb-1">
                  WhatsApp / Phone Number <span className="text-[#B91C1C]">* REQUIRED</span>
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="e.g. +92 301 8452199 or 0301 8452199"
                    className={`w-full px-3.5 py-2.5 bg-stone-50 border text-xs font-mono focus:outline-none focus:bg-white focus:border-[#B91C1C] transition-colors rounded-lg ${
                      phoneError ? 'border-red-500 bg-red-50/20' : 'border-stone-300'
                    }`}
                    required
                  />
                  <Phone className="w-3.5 h-3.5 text-stone-400 absolute right-3 top-3 pointer-events-none" />
                </div>
                {phoneError ? (
                  <p className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{phoneError}</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-stone-500 mt-1">
                    Supports Pakistani numbers (+92 3XX / 03XX) and international format.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Complete Measurements */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#211C1D]/10">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#B91C1C]" />
                <h3 className="font-serif text-sm sm:text-base font-bold text-[#211C1D] uppercase tracking-wider">
                  2. Measurements ({unit.toUpperCase()})
                </h3>
              </div>
              <span className="text-[11px] text-stone-500 italic">
                {isMenWear ? 'Tailored for Men Kameez, Kurta & Trousers' : 'Personal Tailoring Specifications'}
              </span>
            </div>

            {/* Upper Garment / Kurta / Kameez Fields */}
            <div>
              <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider block mb-2">
                {isMenWear ? 'Kameez / Kurta Specifications:' : 'Upper Body & Shirt / Kurta:'}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Height</label>
                  <input
                    type="text"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    placeholder={`e.g. 5 ft 10 in`}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Shoulder (Tera)</label>
                  <input
                    type="text"
                    value={shoulder}
                    onChange={(e) => setShoulder(e.target.value)}
                    placeholder={unit === 'inches' ? '18.5' : '47'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Chest / Bust (Chhati)</label>
                  <input
                    type="text"
                    value={bustChest}
                    onChange={(e) => setBustChest(e.target.value)}
                    placeholder={unit === 'inches' ? '42' : '106'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Waist (Kamar)</label>
                  <input
                    type="text"
                    value={waist}
                    onChange={(e) => setWaist(e.target.value)}
                    placeholder={unit === 'inches' ? '36' : '91'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Hip (Ghera / Kula)</label>
                  <input
                    type="text"
                    value={hip}
                    onChange={(e) => setHip(e.target.value)}
                    placeholder={unit === 'inches' ? '42' : '106'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Armhole (Mudha)</label>
                  <input
                    type="text"
                    value={armhole}
                    onChange={(e) => setArmhole(e.target.value)}
                    placeholder={unit === 'inches' ? '9.5' : '24'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Sleeve Length (Aasteen)</label>
                  <input
                    type="text"
                    value={sleeveLength}
                    onChange={(e) => setSleeveLength(e.target.value)}
                    placeholder={unit === 'inches' ? '24.5' : '62'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Shirt / Kurta Length</label>
                  <input
                    type="text"
                    value={shirtKurtaLength}
                    onChange={(e) => setShirtKurtaLength(e.target.value)}
                    placeholder={unit === 'inches' ? '42' : '107'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Upper Arm / Bicep</label>
                  <input
                    type="text"
                    value={upperArm}
                    onChange={(e) => setUpperArm(e.target.value)}
                    placeholder={unit === 'inches' ? '14' : '35'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Wrist / Cuff</label>
                  <input
                    type="text"
                    value={wrist}
                    onChange={(e) => setWrist(e.target.value)}
                    placeholder={unit === 'inches' ? '8.5' : '21'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Lower Body / Trouser / Shalwar Fields */}
            <div className="pt-3 border-t border-stone-200">
              <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider block mb-2">
                Trouser, Shalwar & Paincha Specifications:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Trouser / Shalwar Length</label>
                  <input
                    type="text"
                    value={trouserLength}
                    onChange={(e) => setTrouserLength(e.target.value)}
                    placeholder={unit === 'inches' ? '40.5' : '103'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Thigh (Raan)</label>
                  <input
                    type="text"
                    value={thigh}
                    onChange={(e) => setThigh(e.target.value)}
                    placeholder={unit === 'inches' ? '27' : '68'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Knee (Ghutna)</label>
                  <input
                    type="text"
                    value={knee}
                    onChange={(e) => setKnee(e.target.value)}
                    placeholder={unit === 'inches' ? '20' : '50'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-stone-700 font-medium mb-1">Bottom / Paincha Opening</label>
                  <input
                    type="text"
                    value={bottomAnkle}
                    onChange={(e) => setBottomAnkle(e.target.value)}
                    placeholder={unit === 'inches' ? '8.5' : '21'}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* Other & Special Notes */}
            <div className="pt-3 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-stone-700 font-medium mb-1">
                  Other Measurements (e.g. Collar Band, Bicep, Ghera)
                </label>
                <input
                  type="text"
                  value={otherMeasurement}
                  onChange={(e) => setOtherMeasurement(e.target.value)}
                  placeholder="e.g. Collar Band: 16 inches, Pocket depth: 6 inches"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] text-stone-700 font-medium mb-1">
                  Special Instructions / Styling Notes
                </label>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="e.g. Loose fit with 2 side pockets, broad paincha, cuff sleeve"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-300 text-xs focus:border-[#B91C1C] focus:bg-white focus:outline-none rounded-lg"
                />
              </div>
            </div>

            {/* Measurement Guide Accordion */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowGuide(!showGuide)}
                className="text-[11px] text-[#B91C1C] hover:text-[#991b1b] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showGuide ? 'Hide How to Measure Guide' : 'How to Take Your Measurements Guide'}</span>
                {showGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showGuide && (
                <div className="mt-3 p-3.5 bg-stone-50 border border-stone-200 rounded-lg text-[11px] text-stone-600 space-y-1.5 leading-relaxed font-sans">
                  <p>• <strong>Shoulder (Tera):</strong> Measure from edge of one shoulder bone across the back to the edge of the other.</p>
                  <p>• <strong>Chest (Chhati):</strong> Measure around the fullest part of your chest, keeping the tape level under the arms.</p>
                  <p>• <strong>Sleeve (Aasteen):</strong> Measure from shoulder point down over the elbow to wrist bone.</p>
                  <p>• <strong>Kurta / Kameez Length:</strong> From highest point of shoulder next to neck down to the desired hemline.</p>
                  <p>• <strong>Trouser / Shalwar Length:</strong> From waist/navel straight down to the ankle bone.</p>
                  <p>• <strong>Paincha / Bottom:</strong> The desired flat width or circumference of the bottom ankle opening.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-8 py-4 border-t border-[#211C1D]/10 bg-[#F5EFE6] flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-stone-500 text-center sm:text-left">
            <span>Linked to exact article: <strong>{activeProduct?.name || 'Custom Garment'}</strong></span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 border border-stone-300 hover:bg-stone-200/50 text-[#211C1D] text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer rounded-lg"
            >
              Cancel
            </button>

            {/* Submit & WhatsApp */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit('whatsapp')}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer rounded-lg"
              title="Save measurements and open WhatsApp with our master tailor"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit & WhatsApp</span>
            </button>

            {/* Submit Customized Measurements */}
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit('save')}
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer rounded-lg"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
              <span>Submit Customized Measurements</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* CUSTOMER CONFIRMATION DIALOG (EXACT REQUESTED COPY) */}
      {/* ============================================================ */}
      {showSuccessDialog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-2xl p-6 sm:p-7 shadow-2xl border border-stone-200 text-center animate-in fade-in zoom-in-95">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-200">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-[#B91C1C] block mb-1">
              ROSHI’S Atelier Confirmation
            </span>

            <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 mb-2">
              Measurements Received Successfully
            </h3>

            {/* Exact Required Confirmation Message */}
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed mb-4 bg-stone-50 p-3.5 rounded-xl border border-stone-200 font-sans">
              “Your customized measurements have been received successfully. Our team will contact you on WhatsApp to confirm your measurements and customization details.”
            </p>

            {/* Linked Article Summary in confirmation */}
            {submittedOrderInfo && (
              <div className="bg-[#FAF6F0] p-3 rounded-xl border border-[#C9AA72]/30 text-left flex items-center gap-3 mb-5">
                <img
                  src={submittedOrderInfo.productImage}
                  alt={submittedOrderInfo.productName}
                  className="w-14 h-16 object-cover object-top rounded border border-stone-200 shrink-0"
                />
                <div className="min-w-0 text-xs">
                  <span className="text-[10px] font-mono text-stone-500 block">
                    Record ID: {submittedOrderInfo.id}
                  </span>
                  <strong className="text-stone-900 block truncate">
                    {submittedOrderInfo.productName}
                  </strong>
                  <span className="text-stone-600 text-[11px]">
                    SKU: {submittedOrderInfo.productSku} · Customer: {submittedOrderInfo.customerName}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleFinishSuccess}
                className="w-full py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-[#211C1D] hover:bg-stone-900 rounded-xl transition-colors cursor-pointer shadow-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
