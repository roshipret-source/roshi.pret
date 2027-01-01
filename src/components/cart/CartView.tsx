import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Trash2, ArrowRight, ShoppingBag, Tag, Check, ArrowLeft, Truck, Sparkles } from 'lucide-react';

export const CartView: React.FC = () => {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    cartShipping,
    cartDiscount,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    navigate,
    storeSettings,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    if (!res.success) {
      setCouponError(res.message);
    } else {
      setCouponError('');
      setCouponInput('');
    }
  };

  const freeThreshold = storeSettings.freeShippingThreshold ?? 3000;
  const qualifiesForFreeShipping = cartSubtotal > freeThreshold;
  const remainingForFreeShipping = qualifiesForFreeShipping
    ? 0
    : Math.max(0, freeThreshold + 1 - cartSubtotal);
  const freeShippingProgress = qualifiesForFreeShipping
    ? 100
    : Math.min(99, Math.round((cartSubtotal / Math.max(1, freeThreshold + 1)) * 100));

  if (cart.length === 0) {
    return (
      <div className="bg-[#FCFAF7] min-h-[60vh] flex flex-col items-center justify-center px-4 py-20">
        <div className="w-16 h-16 rounded-full bg-[#F5EFE6] border border-[#C9AA72] flex items-center justify-center text-[#B91C1C] mb-4">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="font-serif text-3xl text-[#211C1D] mb-2 font-medium">Your Shopping Bag is Empty</h2>
        <p className="text-xs sm:text-sm text-stone-500 max-w-sm text-center mb-8 font-sans">
          Explore ROSHI’S latest ready-made collection and find your next effortless look.
        </p>
        <button
          onClick={() => navigate('shop')}
          className="py-3 px-8 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors"
        >
          Explore Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#FCFAF7] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Page Title */}
        <div className="flex items-center justify-between pb-6 border-b border-[#211C1D]/10 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium tracking-tight">
              Shopping Bag
            </h1>
            <p className="text-xs text-stone-500 mt-1 font-sans">
              Review your items before proceeding to secure checkout.
            </p>
          </div>
          <button
            onClick={() => navigate('shop')}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#B91C1C] hover:underline font-medium uppercase tracking-wider"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Continue Shopping</span>
          </button>
        </div>

        {/* Free Shipping Progress Alert */}
        <div className="mb-8 p-4 bg-[#F5EFE6] border border-[#C9AA72]/40">
          <div className="flex items-center gap-2 mb-2 text-xs font-medium text-[#211C1D]">
            <Truck className="w-4 h-4 text-[#B91C1C]" />
            {qualifiesForFreeShipping ? (
              <span className="text-emerald-800 font-semibold">
                Congratulations! You’ve unlocked FREE shipping all across Pakistan!
              </span>
            ) : (
              <span>
                Add <strong className="font-mono text-[#B91C1C]">PKR {remainingForFreeShipping.toLocaleString()}</strong> more to get <strong>FREE delivery</strong> on orders above PKR {freeThreshold.toLocaleString()}.
              </span>
            )}
          </div>
          <div className="w-full bg-stone-300 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-[#B91C1C] h-full transition-all duration-500 ease-out"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {/* 2-Column Cart Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Items Table Left (8 columns) */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-[#211C1D]/10 border-t border-b border-[#211C1D]/10">
              {cart.map((item) => {
                const itemTotal = item.price * item.quantity;
                return (
                  <div key={item.id} className="py-6 flex gap-4 sm:gap-6 items-start">
                    {/* Item Image */}
                    <div className="aspect-[3/4] w-20 sm:w-24 bg-[#F5EFE6] shrink-0 overflow-hidden border border-stone-200">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>

                    {/* Item Info */}
                    <div className="flex-1 flex flex-col justify-between self-stretch">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-base sm:text-lg text-[#211C1D] font-medium leading-snug">
                            {item.name}
                          </h3>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="p-1 text-stone-400 hover:text-red-600 transition-colors"
                            title="Remove item"
                            aria-label="Remove item from cart"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Variants */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-stone-500 font-sans mt-1">
                          <span>
                            Size:{' '}
                            <strong className={item.size === 'Customized' ? 'text-[#B91C1C] font-semibold' : 'text-stone-800'}>
                              {item.size}
                            </strong>
                          </span>
                          {item.packagingType && (
                            <>
                              <span>·</span>
                              <span>Packaging: <strong className="text-stone-800">{item.packagingType}</strong></span>
                            </>
                          )}
                          <span>·</span>
                          <span>Color: <strong className="text-stone-800">{item.color}</strong></span>
                        </div>

                        {/* Customized Measurement Summary if attached */}
                        {item.customizedMeasurements && (
                          <div className="mt-2.5 p-2.5 bg-amber-50/70 border border-[#C9AA72]/40 text-[11px] text-stone-700 font-sans space-y-1">
                            <div className="flex items-center gap-1.5 font-semibold text-[#B91C1C]">
                              <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
                              <span>Customized Measurements Recorded ({item.customizedMeasurements.unit})</span>
                            </div>
                            <div className="text-[10px] text-stone-600 grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-0.5 pt-1">
                              {item.customizedMeasurements.height && <span>Height: {item.customizedMeasurements.height}</span>}
                              {item.customizedMeasurements.shoulder && <span>Shoulder: {item.customizedMeasurements.shoulder}</span>}
                              {item.customizedMeasurements.bustChest && <span>Chest: {item.customizedMeasurements.bustChest}</span>}
                              {item.customizedMeasurements.waist && <span>Waist: {item.customizedMeasurements.waist}</span>}
                              {item.customizedMeasurements.hip && <span>Hip: {item.customizedMeasurements.hip}</span>}
                              {item.customizedMeasurements.shirtKurtaLength && <span>Length: {item.customizedMeasurements.shirtKurtaLength}</span>}
                              {item.customizedMeasurements.trouserLength && <span>Trouser: {item.customizedMeasurements.trouserLength}</span>}
                            </div>
                            {item.customizedMeasurements.phone && (
                              <p className="text-[10px] text-stone-500 pt-0.5">
                                Client WhatsApp: <strong className="text-stone-800">{item.customizedMeasurements.phone}</strong>
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Quantity & Price Row */}
                      <div className="flex items-center justify-between mt-4">
                        {/* Stepper */}
                        <div className="flex items-center border border-stone-300 bg-white">
                          <button
                            onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            className="px-2.5 py-1 text-xs hover:bg-stone-100"
                          >
                            -
                          </button>
                          <span className="px-3 py-1 font-mono text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            className="px-2.5 py-1 text-xs hover:bg-stone-100"
                          >
                            +
                          </button>
                        </div>

                        {/* Price */}
                        <div className="text-right">
                          <span className="font-mono text-sm sm:text-base font-semibold text-[#211C1D] tabular-nums block">
                            PKR {itemTotal.toLocaleString()}
                          </span>
                          {item.quantity > 1 && (
                            <span className="font-mono text-[11px] text-stone-400 tabular-nums">
                              (PKR {item.price.toLocaleString()} each)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Continue Shopping */}
            <div className="mt-6 sm:hidden">
              <button
                onClick={() => navigate('shop')}
                className="w-full py-2.5 border border-[#211C1D]/20 text-xs uppercase tracking-wider text-[#211C1D] text-center"
              >
                Continue Shopping
              </button>
            </div>
          </div>

          {/* Order Summary Right (4 columns) */}
          <div className="lg:col-span-4">
            <div className="bg-[#F5EFE6] p-6 sm:p-8 border border-[#211C1D]/15 sticky top-24">
              <h2 className="font-serif text-xl text-[#211C1D] font-medium tracking-tight mb-6 pb-3 border-b border-[#211C1D]/10">
                Order Summary
              </h2>

              {/* Coupon input */}
              <div className="mb-6">
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value);
                      setCouponError('');
                    }}
                    placeholder="Promo Code (e.g. WELCOME10)"
                    className="flex-1 px-3 py-2 bg-white border border-stone-300 text-xs uppercase font-mono placeholder:normal-case focus:outline-none focus:border-[#B91C1C]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#211C1D] text-white text-xs uppercase tracking-wider font-medium hover:bg-[#B91C1C] transition-colors"
                  >
                    Apply
                  </button>
                </form>

                {couponError && (
                  <p className="text-[11px] text-red-600 mt-1.5">{couponError}</p>
                )}

                {appliedCoupon && (
                  <div className="mt-2.5 p-2 bg-white border border-emerald-300 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-mono">
                      <Tag className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{appliedCoupon.code} applied</span>
                    </div>
                    <button
                      onClick={removeCoupon}
                      className="text-stone-400 hover:text-stone-800 text-[11px] underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {/* Cost Breakdown */}
              <div className="space-y-3 text-xs font-sans pb-6 border-b border-[#211C1D]/10">
                <div className="flex justify-between text-stone-700">
                  <span>Bag Subtotal</span>
                  <span className="font-mono text-stone-900 tabular-nums">
                    PKR {cartSubtotal.toLocaleString()}
                  </span>
                </div>

                <div className="flex justify-between text-stone-700">
                  <span>Standard Delivery (Pakistan)</span>
                  <span className="font-mono text-stone-900 tabular-nums">
                    {cartShipping === 0 ? (
                      <span className="text-emerald-700 font-semibold">FREE</span>
                    ) : (
                      `PKR ${cartShipping.toLocaleString()}`
                    )}
                  </span>
                </div>

                {cartDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums">
                      - PKR {cartDiscount.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="py-4 flex justify-between items-baseline">
                <span className="font-serif text-lg font-semibold text-[#211C1D]">Total Amount</span>
                <span className="font-mono text-xl font-bold text-[#B91C1C] tabular-nums">
                  PKR {cartTotal.toLocaleString()}
                </span>
              </div>

              {/* Checkout Action */}
              <button
                onClick={() => navigate('checkout')}
                className="w-full mt-2 py-4 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4 text-[#C9AA72]" />
              </button>

              <div className="mt-4 text-center">
                <span className="text-[10px] text-stone-500 uppercase tracking-widest block">
                  CASH ON DELIVERY & ONLINE TRANSFER ACCEPTED
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
