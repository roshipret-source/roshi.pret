import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  Truck,
  RotateCcw,
  HelpCircle,
  ShieldCheck,
  FileText,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
} from 'lucide-react';

export type PolicyFaqPageType =
  | 'shipping-policy'
  | 'return-policy'
  | 'faq'
  | 'privacy-policy'
  | 'terms';

interface PolicyFaqViewProps {
  page: PolicyFaqPageType;
}

const FAQ_ITEMS = [
  {
    q: 'How long does delivery take across Pakistan?',
    a: 'Orders within Lahore, Karachi, and Islamabad typically arrive within 2–3 working days. Nationwide deliveries across Pakistan take 3–5 working days via trusted courier partners.',
  },
  {
    q: 'How do I qualify for free shipping?',
    a: 'Orders above our free-shipping threshold automatically qualify for complimentary nationwide delivery at checkout. Standard shipping applies to smaller orders.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'Only Cash on Delivery (COD) is currently active nationwide across Pakistan. Direct Bank Transfer and Credit/Debit Card payments are disabled.',
  },
  {
    q: 'What is ROSHI’S return and exchange policy?',
    a: 'We offer a hassle-free 7-day return and size exchange policy on all unworn, unwashed items returned in original packaging with tags intact. Customized stitched pieces and opened personal care items are eligible for review only in case of damage or defect.',
  },
  {
    q: 'Can I request customized measurements for Women’s Pret?',
    a: 'Yes! Select the "Customized" size option on eligible apparel items to submit your exact measurements directly on the product page, or contact our styling concierge on WhatsApp for assistance.',
  },
  {
    q: 'How can I track my order after placing it?',
    a: 'Use the Track Order page in our header or footer and enter your Order ID or courier tracking code for live dispatch and delivery status updates.',
  },
  {
    q: 'Are Herbal Essence Hair Care products 100% natural?',
    a: 'Yes, our Herbal Essence botanical range—including Hair Oil, Shampoo, Conditioner, Serum, Hair Mask, and Hair Protein—is formulated with pure cold-pressed herbal extracts designed for everyday nourishment.',
  },
];

export const PolicyFaqView: React.FC<PolicyFaqViewProps> = ({ page }) => {
  const { storeSettings, navigate, openSizeGuide } = useStore();
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const freeThreshold = storeSettings.freeShippingThreshold ?? 3000;
  const standardFee = storeSettings.standardShippingFee ?? 250;

  const pageMeta: Record<
    PolicyFaqPageType,
    { badge: string; title: string; subtitle: string; icon: React.ReactNode }
  > = {
    'shipping-policy': {
      badge: 'Nationwide Logistics',
      title: 'SHIPPING & DELIVERY POLICY',
      subtitle:
        'Fast, trackable atelier-to-doorstep dispatch across every city in Pakistan.',
      icon: <Truck className="w-5 h-5 text-[#B91C1C]" />,
    },
    'return-policy': {
      badge: 'Client Peace of Mind',
      title: 'RETURNS & EXCHANGES POLICY',
      subtitle:
        'Straightforward 7-day size exchanges and returns designed around your comfort.',
      icon: <RotateCcw className="w-5 h-5 text-[#B91C1C]" />,
    },
    faq: {
      badge: 'Customer Care Center',
      title: 'FREQUENTLY ASKED QUESTIONS',
      subtitle:
        'Quick answers about ordering, nationwide delivery, sizing, returns, and product care.',
      icon: <HelpCircle className="w-5 h-5 text-[#B91C1C]" />,
    },
    'privacy-policy': {
      badge: 'Data Protection',
      title: 'PRIVACY POLICY',
      subtitle:
        'How ROSHI’S Ready-to-Wear collects, safeguards, and uses your personal information.',
      icon: <ShieldCheck className="w-5 h-5 text-[#B91C1C]" />,
    },
    terms: {
      badge: 'Storefront Governance',
      title: 'TERMS & CONDITIONS',
      subtitle:
        'Clear terms governing orders, pricing, delivery, exchanges, and website use at ROSHI’S.',
      icon: <FileText className="w-5 h-5 text-[#B91C1C]" />,
    },
  };

  const meta = pageMeta[page];

  const tabs: { id: PolicyFaqPageType; label: string }[] = [
    { id: 'shipping-policy', label: 'Shipping & Delivery' },
    { id: 'return-policy', label: 'Returns & Exchanges' },
    { id: 'faq', label: 'FAQs' },
    { id: 'privacy-policy', label: 'Privacy Policy' },
    { id: 'terms', label: 'Terms & Conditions' },
  ];

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-24">
      {/* Editorial Header Banner */}
      <div className="py-14 sm:py-20 bg-[#F5EFE6] border-b border-[#211C1D]/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white border border-[#C9AA72] mb-4 shadow-2xs">
            {meta.icon}
          </div>
          <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-2">
            {meta.badge}
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#211C1D] font-medium tracking-tight mb-3">
            {meta.title}
          </h1>
          <p className="font-sans text-xs sm:text-sm text-stone-600 max-w-xl mx-auto leading-relaxed">
            {meta.subtitle}
          </p>

          {/* Quick Policy Navigation Tabs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            {tabs.map((tab) => {
              const active = tab.id === page;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigate(tab.id)}
                  className={`px-3.5 py-1.5 text-[11px] uppercase tracking-wider font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-xs'
                      : 'bg-white text-[#211C1D] border-stone-200 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-12 space-y-8">
        {page === 'shipping-policy' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="p-6 bg-white border border-[#211C1D]/10 shadow-2xs">
                <Clock className="w-5 h-5 text-[#B91C1C] mb-3" />
                <h2 className="font-serif text-lg font-semibold text-[#211C1D] mb-1.5">
                  Delivery Timeline
                </h2>
                <p className="text-xs text-stone-600 leading-relaxed">
                  2–3 working days in Lahore, Karachi &amp; Islamabad; 3–5 working days nationwide across Pakistan.
                </p>
              </div>
              <div className="p-6 bg-white border border-[#211C1D]/10 shadow-2xs">
                <Truck className="w-5 h-5 text-[#B91C1C] mb-3" />
                <h2 className="font-serif text-lg font-semibold text-[#211C1D] mb-1.5">
                  Shipping Rates
                </h2>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Standard delivery is <strong>PKR {standardFee.toLocaleString()}</strong>. Free nationwide delivery on orders above <strong>PKR {freeThreshold.toLocaleString()}</strong>.
                </p>
              </div>
              <div className="p-6 bg-white border border-[#211C1D]/10 shadow-2xs">
                <CreditCard className="w-5 h-5 text-[#B91C1C] mb-3" />
                <h2 className="font-serif text-lg font-semibold text-[#211C1D] mb-1.5">
                  Payment Options
                </h2>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Cash on Delivery (COD) is currently the only active payment method. Direct Bank Transfer and Credit/Debit Card are disabled.
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#211C1D]/10 p-6 sm:p-8 space-y-4 text-xs sm:text-sm text-stone-700 leading-relaxed">
              <h2 className="font-serif text-2xl text-[#211C1D] font-medium">
                Dispatch &amp; Tracking Details
              </h2>
              <p>
                Every ready-to-wear ensemble, Herbal Essence hair care item, and accessory undergoes quality inspection before dispatch from our Lahore atelier ({storeSettings.storeAddress}).
              </p>
              <ul className="space-y-2 list-disc pl-5 text-stone-600">
                <li>Ready-to-wear orders placed before 2:00 PM PKT are processed the same working day.</li>
                <li>Customized measurement orders require an additional 2–4 working days for bespoke tailoring.</li>
                <li>Once dispatched, you can monitor live parcel progression anytime on our Order Tracking page.</li>
              </ul>
              <div className="pt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('order-tracking')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Track Your Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('shop')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#211C1D]/20 hover:border-[#211C1D] text-[#211C1D] text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
                >
                  <span>Continue Shopping</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {page === 'return-policy' && (
          <div className="bg-white border border-[#211C1D]/10 p-6 sm:p-9 space-y-6 text-xs sm:text-sm text-stone-700 leading-relaxed shadow-2xs">
            <div className="p-4 sm:p-5 bg-[#F5EFE6]/70 border-l-4 border-[#B91C1C]">
              <p className="font-medium text-[#211C1D]">
                {storeSettings.returnPolicyText ||
                  '7-day hassle-free return and exchange policy on all unworn items with original tags.'}
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium">
                Eligibility Guidelines
              </h2>
              <ul className="space-y-2.5 text-stone-600">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                  <span>Return or exchange requests must be initiated within <strong>7 days</strong> of parcel delivery.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                  <span>Items must be unworn, unwashed, unaltered, and returned in original packaging with all price and brand tags attached.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                  <span>Hair Care products and personal items must be unopened and sealed unless received damaged or incorrect.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
                  <span>Custom-stitched outfits tailored to personal measurements are eligible for complimentary alteration support or replacement if defective.</span>
                </li>
              </ul>
            </div>

            <div className="space-y-3 pt-4 border-t border-stone-200">
              <h2 className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium">
                How To Request A Return Or Exchange
              </h2>
              <ol className="list-decimal pl-5 space-y-2 text-stone-600">
                <li>Contact our Customer Concierge via the Contact page or WhatsApp ({storeSettings.contactPhone}) with your Order ID and reason.</li>
                <li>Our team will verify eligibility and share return dispatch instructions within 24 hours.</li>
                <li>Once inspected at our Lahore atelier, your size exchange or refund/store credit is processed within 3–5 working days.</li>
              </ol>
            </div>

            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#C9AA72]" />
                <span>Start a Return / Contact Concierge</span>
              </button>
              <button
                type="button"
                onClick={() => openSizeGuide()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#211C1D]/20 hover:border-[#211C1D] text-[#211C1D] text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
              >
                <span>View Size Guide</span>
              </button>
            </div>
          </div>
        )}

        {page === 'faq' && (
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white border border-[#211C1D]/12 shadow-2xs overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#F5EFE6]/40 transition-colors"
                  >
                    <span className="font-serif text-base sm:text-lg font-medium text-[#211C1D]">
                      {item.q}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#B91C1C] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 pt-1 text-xs sm:text-sm text-stone-600 leading-relaxed border-t border-stone-100">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="mt-8 p-6 bg-[#F5EFE6]/70 border border-[#C9AA72]/40 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#211C1D]">
                  Still have a question?
                </h3>
                <p className="text-xs text-stone-600 mt-0.5">
                  Our client concierge is happy to help with sizing, fabric care, or order updates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="px-5 py-2.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer shrink-0"
              >
                Contact Customer Care
              </button>
            </div>
          </div>
        )}

        {page === 'privacy-policy' && (
          <div className="bg-white border border-[#211C1D]/10 p-6 sm:p-9 space-y-6 text-xs sm:text-sm text-stone-700 leading-relaxed shadow-2xs">
            <div className="p-4 sm:p-5 bg-[#F5EFE6]/70 border-l-4 border-[#C9AA72]">
              <p className="font-medium text-[#211C1D]">
                {storeSettings.privacyPolicyText ||
                  'Your personal data is encrypted and used exclusively for completing orders.'}
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                1. Information We Collect
              </h2>
              <p className="text-stone-600">
                When you place an order, create an account, or contact ROSHI’S Ready-to-Wear, we collect only the details necessary to process and deliver your purchase: your name, phone number, email address, shipping address, and optional customized sizing measurements.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                2. How We Use Your Information
              </h2>
              <p className="text-stone-600">
                Your contact and delivery details are used strictly to confirm orders, coordinate courier delivery, provide customer support, and send order status updates. We never sell or rent your personal information to third parties.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                3. Data Security &amp; Your Rights
              </h2>
              <p className="text-stone-600">
                All storefront data is transmitted over encrypted HTTPS connections. To request updates or deletion of your order or contact data, please reach out to us at <strong>{storeSettings.contactEmail}</strong>.
              </p>
            </div>
          </div>
        )}

        {page === 'terms' && (
          <div className="bg-white border border-[#211C1D]/10 p-6 sm:p-9 space-y-6 text-xs sm:text-sm text-stone-700 leading-relaxed shadow-2xs">
            <div className="p-4 sm:p-5 bg-[#F5EFE6]/70 border-l-4 border-[#211C1D]">
              <p className="font-medium text-[#211C1D]">
                {storeSettings.termsConditionsText ||
                  'All orders placed are subject to product availability and confirmation of price.'}
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                1. Orders &amp; Pricing
              </h2>
              <p className="text-stone-600">
                All prices on ROSHI’S Ready-to-Wear are listed in Pakistani Rupees (PKR). Placing an order constitutes an offer to purchase subject to inventory availability and order verification.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                2. Product Photography &amp; Craftsmanship
              </h2>
              <p className="text-stone-600">
                We make every effort to display fabric colors, embroidery, and packaging accurately. Minor tone variations may occur due to screen display settings and natural hand-finished materials.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                3. Shipping, Returns &amp; Intellectual Property
              </h2>
              <p className="text-stone-600">
                Deliveries and exchanges are governed by our Shipping Policy and 7-day Return Policy. All ROSHI’S Ready-to-Wear and Herbal Essence Oil logos, brand names, product photography, and editorial content remain the exclusive property of ROSHI’S.
              </p>
            </div>

            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('return-policy')}
                className="px-4 py-2 bg-[#F5EFE6] border border-[#C9AA72]/50 text-[#211C1D] hover:border-[#B91C1C] text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
              >
                Read Return Policy
              </button>
              <button
                type="button"
                onClick={() => navigate('privacy-policy')}
                className="px-4 py-2 bg-[#F5EFE6] border border-[#C9AA72]/50 text-[#211C1D] hover:border-[#B91C1C] text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
              >
                Read Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="px-4 py-2 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
              >
                Contact Us
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
