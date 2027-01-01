import React from 'react';
import { useStore } from '../../context/StoreContext';
import { CheckCircle2, Truck, Copy, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';

export const OrderSuccessView: React.FC = () => {
  const { lastPlacedOrder, navigate, showToast, calculateOrderPoints } = useStore();

  const order = lastPlacedOrder;

  const handleCopyTracking = () => {
    if (order?.trackingNumber) {
      navigator.clipboard?.writeText(order.trackingNumber);
      showToast(`Tracking ID ${order.trackingNumber} copied.`);
    }
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen py-16 sm:py-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        
        {/* Receipt Container */}
        <div className="bg-white border border-[#211C1D]/15 p-8 sm:p-12 shadow-sm text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-300 flex items-center justify-center mx-auto mb-6 text-emerald-700">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-2">
            Order Confirmed
          </span>

          <h1 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium tracking-tight mb-3">
            Thank You, {order?.customer.fullName || 'Valued Customer'}
          </h1>

          <p className="font-sans text-xs sm:text-sm text-stone-600 max-w-md mx-auto mb-8 leading-relaxed">
            Your ready-made garments are being carefully inspected and prepared for dispatch from our Lahore atelier. A confirmation SMS and email have been sent to your contacts.
          </p>

          {/* Tracking Number Callout */}
          <div className="p-4 bg-[#F5EFE6] border border-[#C9AA72]/50 max-w-md mx-auto mb-8 flex items-center justify-between">
            <div className="text-left">
              <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block">
                Courier Tracking ID
              </span>
              <span className="font-mono text-sm sm:text-base font-bold text-[#B91C1C]">
                {order?.trackingNumber || 'RSH-PK-982103'}
              </span>
            </div>
            <button
              onClick={handleCopyTracking}
              className="p-2 text-stone-600 hover:text-[#B91C1C] transition-colors"
              title="Copy tracking code"
              aria-label="Copy tracking code"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>

          {/* Order Details Grid */}
          <div className="border-t border-b border-stone-200 py-6 mb-8 text-left grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs font-sans">
            <div>
              <h3 className="font-serif text-sm font-semibold text-[#211C1D] uppercase tracking-wider mb-2">
                Delivery Address
              </h3>
              <p className="text-stone-700 font-medium">{order?.customer.fullName}</p>
              <p className="text-stone-600">{order?.customer.addressLine1}</p>
              {order?.customer.addressLine2 && <p className="text-stone-600">{order.customer.addressLine2}</p>}
              <p className="text-stone-600">
                {order?.customer.city}, {order?.customer.province} {order?.customer.postalCode}
              </p>
              <p className="text-stone-500 mt-1 font-mono">{order?.customer.phone}</p>
            </div>

            <div>
              <h3 className="font-serif text-sm font-semibold text-[#211C1D] uppercase tracking-wider mb-2">
                Order Summary
              </h3>
              <p className="text-stone-600">
                Order Number: <strong className="font-mono text-[#211C1D]">{order?.id}</strong>
              </p>
              <p className="text-stone-600">
                Payment Method:{' '}
                <strong className="text-[#211C1D] uppercase">
                  {order?.paymentMethod === 'cod'
                    ? 'Cash on Delivery (COD)'
                    : order?.paymentMethod === 'bank_transfer'
                    ? 'Direct Bank Transfer'
                    : 'Online Card'}
                </strong>
              </p>
              <p className="text-stone-600">
                Estimated Delivery: <strong>2 - 4 Business Days</strong>
              </p>
              <p className="text-stone-900 font-bold mt-2 font-mono text-sm">
                Total Paid: PKR {order?.total.toLocaleString()}
              </p>
              {order && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>+{calculateOrderPoints(order.total)} ROSHI Loyalty Points Earned!</span>
                </div>
              )}
            </div>
          </div>

          {order && order.items && order.items.length > 0 && (
            <div className="mb-8 text-left border-b border-stone-200 pb-6">
              <h3 className="font-serif text-sm font-semibold text-[#211C1D] uppercase tracking-wider mb-3">
                Ordered Items ({order.items.length})
              </h3>
              <div className="space-y-2.5">
                {order.items.map((item, idx) => (
                  <div key={`${item.productId}-${item.size}-${idx}`} className="flex items-center justify-between gap-3 text-xs font-sans">
                    <div className="min-w-0">
                      <p className="font-medium text-[#211C1D] truncate">{item.name}</p>
                      <p className="text-[11px] text-stone-500">
                        Size: <strong className="text-stone-800">{item.size}</strong>
                        {item.packagingType ? ` · Packaging: ${item.packagingType}` : ''}
                        {' · '}Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-[#211C1D] tabular-nums shrink-0">
                      PKR {(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => navigate('order-tracking', order?.id)}
              className="w-full sm:w-auto py-3 px-8 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs uppercase tracking-[0.16em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Truck className="w-4 h-4 text-[#C9AA72]" />
              <span>Track Real-Time Status</span>
            </button>
            <button
              onClick={() => navigate('account')}
              className="w-full sm:w-auto py-3 px-6 border border-stone-300 hover:border-[#211C1D] text-stone-700 text-xs uppercase tracking-[0.16em] font-medium transition-colors cursor-pointer"
            >
              <span>View All Orders</span>
            </button>
            <button
              onClick={() => navigate('shop')}
              className="w-full sm:w-auto py-3 px-8 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.16em] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Continue Shopping</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
