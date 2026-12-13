import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { ShippingAddress } from '../../types';
import { PAKISTAN_CITIES, PAKISTAN_PROVINCES } from '../../data/mockData';
import { BrandLogo } from '../common/BrandLogo';
import { ShieldCheck, Lock, Truck, CreditCard, Banknote, ArrowLeft, CheckCircle2 } from 'lucide-react';

export const CheckoutView: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    cartShipping,
    cartDiscount,
    cartTotal,
    appliedCoupon,
    placeOrder,
    navigate,
  } = useStore();

  const [formData, setFormData] = useState<ShippingAddress>({
    fullName: '',
    phone: '',
    email: '',
    addressLine1: '',
    addressLine2: '',
    city: 'Lahore',
    province: 'Punjab',
    postalCode: '',
    notes: '',
  });

  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer' | 'card'>('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // If cart is empty, redirect
  if (cart.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-sm text-stone-600">Your bag is empty.</p>
        <button onClick={() => navigate('shop')} className="mt-4 text-[#B91C1C] font-semibold underline">
          Return to Shop
        </button>
      </div>
    );
  }

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^(\+92|0)?3[0-9]{9}$/.test(formData.phone.replace(/[\s-]/g, ''))) {
      errors.phone = 'Please enter a valid Pakistani mobile number (e.g. 03001234567)';
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      errors.email = 'Valid email is required for tracking updates';
    }
    if (!formData.addressLine1.trim()) errors.addressLine1 = 'Street address is required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.province.trim()) errors.province = 'Province is required';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await placeOrder(formData, paymentMethod);
      navigate('order-success');
    } catch (err) {
      console.error('Order error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen">
      {/* Distraction-Free Header */}
      <header className="bg-white border-b border-[#211C1D]/10 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <button
            onClick={() => navigate('cart')}
            className="flex items-center gap-1.5 text-xs text-stone-600 hover:text-[#B91C1C] font-medium uppercase tracking-wider"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Bag</span>
          </button>

          <div className="py-1">
            <BrandLogo variant="horizontal" size="sm" theme="light" />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-stone-500 font-sans mr-22 sm:mr-28 md:mr-32">
            <Lock className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">256-Bit SSL Encrypted Checkout</span>
          </div>
        </div>
      </header>

      {/* Main Checkout Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Customer & Address Form Left (7 columns) */}
          <div className="lg:col-span-7 space-y-10">
            {/* Step 1: Customer Contact */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-[#B91C1C] text-white text-xs flex items-center justify-center font-mono">
                  1
                </span>
                <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                  Contact Information
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Ayesha Tariq"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                  />
                  {formErrors.fullName && (
                    <p className="text-[11px] text-red-600 mt-1">{formErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Phone Number (for Courier Delivery) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="0300 1234567"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs font-mono text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                  />
                  {formErrors.phone && (
                    <p className="text-[11px] text-red-600 mt-1">{formErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Email Address (for Order Updates) *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="ayesha@example.com"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                  />
                  {formErrors.email && (
                    <p className="text-[11px] text-red-600 mt-1">{formErrors.email}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Step 2: Delivery Address (Pakistan) */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-[#B91C1C] text-white text-xs flex items-center justify-center font-mono">
                  2
                </span>
                <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                  Shipping Address (Pakistan)
                </h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Complete Street Address (House/Flat No., Street, Sector/Block) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.addressLine1}
                    onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
                    placeholder="e.g. House 14-B, Street 9, Phase 5 DHA"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                  />
                  {formErrors.addressLine1 && (
                    <p className="text-[11px] text-red-600 mt-1">{formErrors.addressLine1}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Apartment, Suite, Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={formData.addressLine2 || ''}
                    onChange={(e) => setFormData({ ...formData, addressLine2: e.target.value })}
                    placeholder="e.g. Near Mall of Lahore"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#211C1D] mb-1">
                      City *
                    </label>
                    <select
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#211C1D] mb-1">
                      Province *
                    </label>
                    <select
                      value={formData.province}
                      onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                    >
                      {PAKISTAN_PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#211C1D] mb-1">
                      Postal Code (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.postalCode}
                      onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                      placeholder="e.g. 54000"
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 text-xs font-mono text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Special Delivery Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.notes || ''}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="e.g. Call before delivery or leave with security."
                    className="w-full px-3.5 py-2 bg-white border border-stone-300 text-xs text-[#211C1D] focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Payment Method Architecture */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-[#B91C1C] text-white text-xs flex items-center justify-center font-mono">
                  3
                </span>
                <h2 className="font-serif text-xl text-[#211C1D] font-medium">
                  Payment Method
                </h2>
              </div>

              <div className="space-y-3">
                {/* Cash on Delivery */}
                <label
                  className={`block p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#B91C1C] bg-[#F5EFE6]/60'
                      : 'border-stone-300 bg-white hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="text-[#B91C1C] focus:ring-[#B91C1C]"
                      />
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-[#B91C1C]" />
                        <span className="text-xs font-semibold text-[#211C1D]">
                          Cash on Delivery (COD)
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-800 font-semibold px-2 py-0.5 bg-emerald-100">
                      Most Popular
                    </span>
                  </div>
                  {paymentMethod === 'cod' && (
                    <p className="text-xs text-stone-600 mt-3 pt-3 border-t border-stone-200 leading-relaxed font-sans">
                      Pay cash directly to the courier rider upon delivery of your parcel at your doorstep. Please keep the exact amount ready.
                    </p>
                  )}
                </label>

                {/* Direct Bank Transfer */}
                <label
                  className={`block p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-[#B91C1C] bg-[#F5EFE6]/60'
                      : 'border-stone-300 bg-white hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={() => setPaymentMethod('bank_transfer')}
                      className="text-[#B91C1C] focus:ring-[#B91C1C]"
                    />
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#B91C1C]" />
                      <span className="text-xs font-semibold text-[#211C1D]">
                        Direct Bank Transfer (1Link / Raast)
                      </span>
                    </div>
                  </div>
                  {paymentMethod === 'bank_transfer' && (
                    <div className="text-xs text-stone-600 mt-3 pt-3 border-t border-stone-200 space-y-1 font-sans">
                      <p className="font-semibold text-[#211C1D]">ROSHI’S Fashion Atelier Bank Details:</p>
                      <p>Bank: Meezan Bank Ltd (Gulberg Branch, Lahore)</p>
                      <p>Title: ROSHI’S APPAREL PRIVATE LIMITED</p>
                      <p className="font-mono text-[#B91C1C]">IBAN: PK64MEZN0001090104829102</p>
                      <p className="text-[11px] text-stone-500">
                        Transfer the order total and send your receipt screenshot to our WhatsApp helpline (+92 307 8889147) along with your Order ID.
                      </p>
                    </div>
                  )}
                </label>

                {/* Online Card Gateway Architecture */}
                <label
                  className={`block p-4 border cursor-pointer transition-colors ${
                    paymentMethod === 'card'
                      ? 'border-[#B91C1C] bg-[#F5EFE6]/60'
                      : 'border-stone-300 bg-white hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'card'}
                      onChange={() => setPaymentMethod('card')}
                      className="text-[#B91C1C] focus:ring-[#B91C1C]"
                    />
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#B91C1C]" />
                      <span className="text-xs font-semibold text-[#211C1D]">
                        Credit / Debit Card (Visa, MasterCard, PayPak)
                      </span>
                    </div>
                  </div>
                  {paymentMethod === 'card' && (
                    <div className="text-xs text-stone-600 mt-3 pt-3 border-t border-stone-200 space-y-3 font-sans">
                      <p className="text-[11px] text-stone-600">
                        Secure gateway test mode active. No charges will be made.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Card Number (4000 1234 5678 9010)"
                          className="col-span-2 px-3 py-2 bg-white border border-stone-300 font-mono text-xs"
                          defaultValue="4242 •••• •••• 4242"
                        />
                        <input
                          type="text"
                          placeholder="MM/YY"
                          className="px-3 py-2 bg-white border border-stone-300 font-mono text-xs"
                          defaultValue="08/28"
                        />
                        <input
                          type="text"
                          placeholder="CVC"
                          className="px-3 py-2 bg-white border border-stone-300 font-mono text-xs"
                          defaultValue="789"
                        />
                      </div>
                    </div>
                  )}
                </label>
              </div>
            </div>

          </div>

          {/* Order Summary Column Right (5 columns) */}
          <div className="lg:col-span-5">
            <div className="bg-[#F5EFE6] p-6 sm:p-8 border border-[#211C1D]/15 sticky top-24">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium tracking-tight mb-4 pb-3 border-b border-[#211C1D]/10">
                Order Review ({cart.length} {cart.length === 1 ? 'item' : 'items'})
              </h2>

              {/* Items mini list */}
              <div className="divide-y divide-[#211C1D]/10 max-h-72 overflow-y-auto mb-6 pr-1">
                {cart.map((item) => (
                  <div key={item.id} className="py-3 flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-14 object-cover bg-stone-200 shrink-0 border border-stone-200"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-medium text-[#211C1D] truncate">{item.name}</h4>
                      <p className="text-[11px] text-stone-500">
                        Size: <strong className={item.size === 'Customized' ? 'text-[#B91C1C]' : 'text-stone-700'}>{item.size}</strong> · Qty: {item.quantity}
                      </p>
                      {item.customizedMeasurements && (
                        <span className="inline-block text-[9px] bg-[#B91C1C]/10 text-[#B91C1C] px-1.5 py-0.5 font-semibold uppercase tracking-wider mt-0.5">
                          Custom Measurements Attached
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#211C1D] tabular-nums shrink-0">
                      PKR {(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 text-xs font-sans pb-4 border-b border-[#211C1D]/10">
                <div className="flex justify-between text-stone-700">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">PKR {cartSubtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-stone-700">
                  <span>Shipping (Pakistan)</span>
                  <span className="font-mono tabular-nums">
                    {cartShipping === 0 ? <span className="text-emerald-700 font-semibold">FREE</span> : `PKR ${cartShipping.toLocaleString()}`}
                  </span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount {appliedCoupon ? `(${appliedCoupon.code})` : ''}</span>
                    <span className="font-mono tabular-nums">- PKR {cartDiscount.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="py-4 flex justify-between items-baseline">
                <span className="font-serif text-lg font-semibold text-[#211C1D]">Total Amount</span>
                <span className="font-mono text-2xl font-bold text-[#B91C1C] tabular-nums">
                  PKR {cartTotal.toLocaleString()}
                </span>
              </div>

              {/* Place Order CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-[#B91C1C] hover:bg-[#7F1D1D] disabled:bg-stone-400 text-white text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                {isSubmitting ? (
                  <span>Processing Order...</span>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#C9AA72]" />
                    <span>Complete Order (PKR {cartTotal.toLocaleString()})</span>
                  </>
                )}
              </button>

              <div className="mt-4 text-[11px] text-stone-500 text-center leading-relaxed">
                By placing your order, you agree to ROSHI’S Terms of Sale and 7-day exchange policy.
              </div>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
