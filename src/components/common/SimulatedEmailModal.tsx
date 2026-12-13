import React from 'react';
import { SimulatedEmailNotification } from '../../types';
import {
  Mail,
  X,
  Truck,
  CheckCircle2,
  Package,
  Calendar,
  ExternalLink,
  ShieldCheck,
  MapPin,
  Clock,
  Printer,
  Sparkles,
} from 'lucide-react';

interface SimulatedEmailModalProps {
  email: SimulatedEmailNotification | null;
  isOpen: boolean;
  onClose: () => void;
  onTrackOrder?: (orderId: string) => void;
}

export const SimulatedEmailModal: React.FC<SimulatedEmailModalProps> = ({
  email,
  isOpen,
  onClose,
  onTrackOrder,
}) => {
  if (!isOpen || !email) return null;

  const isShipped = email.status === 'Shipped';
  const isDelivered = email.status === 'Delivered';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="simulated-email-title"
    >
      <div className="bg-white max-w-2xl w-full border border-stone-200 shadow-2xl rounded-xs overflow-hidden my-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Email Client Header Bar */}
        <div className="bg-[#211C1D] text-white px-5 py-3.5 flex items-center justify-between border-b border-stone-700">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#C9AA72]/20 border border-[#C9AA72]/40 flex items-center justify-center text-[#C9AA72]">
              <Mail className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-widest text-[#C9AA72] font-semibold block leading-tight">
                Automated Customer Email Dispatch Simulation
              </span>
              <h2 id="simulated-email-title" className="text-xs sm:text-sm font-medium text-stone-200">
                Inbox Preview · {email.recipientEmail}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="p-1.5 text-stone-300 hover:text-white hover:bg-white/10 rounded-xs transition-colors cursor-pointer"
              title="Print Receipt"
              aria-label="Print receipt"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-stone-300 hover:text-white hover:bg-white/10 rounded-xs transition-colors cursor-pointer"
              aria-label="Close email preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Email Metadata Header */}
        <div className="bg-[#FCFAF7] px-5 sm:px-7 py-4 border-b border-stone-200 text-xs font-sans space-y-1.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <div className="text-stone-700">
              <span className="text-stone-400 font-medium">From: </span>
              <span className="font-semibold text-stone-900">ROSHI’S Atelier Logistics</span> &lt;orders@roshis.com&gt;
            </div>
            <div className="text-stone-500 text-[11px] font-mono">
              {new Date(email.sentAt).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>

          <div className="text-stone-700">
            <span className="text-stone-400 font-medium">To: </span>
            <span className="font-semibold text-stone-900">{email.recipientName}</span> &lt;{email.recipientEmail}&gt;
          </div>

          <div className="text-stone-900 pt-1 font-semibold flex items-center gap-2 text-sm sm:text-base font-serif">
            <span>{email.subject}</span>
            <span
              className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-xs font-sans ${
                isDelivered
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : 'bg-amber-100 text-amber-800 border border-amber-300'
              }`}
            >
              {email.status}
            </span>
          </div>
        </div>

        {/* Email Body Content */}
        <div className="p-5 sm:p-7 max-h-[68vh] overflow-y-auto space-y-6">
          
          {/* Atelier Brand Greeting */}
          <div className="text-center pb-4 border-b border-stone-200">
            <span className="font-serif text-xl sm:text-2xl font-bold tracking-wider text-[#211C1D]">
              ROSHI&rsquo;S
            </span>
            <span className="block text-[10px] uppercase tracking-[0.25em] text-[#C9AA72] font-semibold mt-0.5">
              Ready to Wear Atelier
            </span>
          </div>

          {/* Status Alert Banner */}
          <div
            className={`p-4 rounded-xs border flex items-start gap-3.5 ${
              isDelivered
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-amber-50/70 border-amber-200 text-amber-900'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                isDelivered ? 'bg-emerald-600 text-white' : 'bg-[#B91C1C] text-white'
              }`}
            >
              {isDelivered ? <CheckCircle2 className="w-5 h-5" /> : <Truck className="w-5 h-5" />}
            </div>
            <div className="flex-1">
              <h4 className="font-serif text-base font-bold">
                {isDelivered
                  ? 'Your Order Has Been Successfully Delivered!'
                  : 'Great News! Your Order Has Been Dispatched'}
              </h4>
              <p className="text-xs mt-1 leading-relaxed opacity-90 font-sans">
                {isDelivered
                  ? `Your package containing bespoke pret pieces has been handed over safely. Thank you for choosing ROSHI’S! We hope you love your new ensemble.`
                  : `Your package has left our atelier and is in transit via ${email.carrierName}. You can track the progress of your parcel live below.`}
              </p>
            </div>
          </div>

          {/* Consignment & Tracking Highlights */}
          <div className="bg-[#FCFAF7] border border-stone-200 p-4 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block">
                Carrier & Consignment Number
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs font-semibold text-stone-900">{email.carrierName}</span>
                <span className="font-mono text-xs font-bold text-[#B91C1C] bg-white px-2 py-0.5 border border-stone-200 rounded-xs">
                  {email.trackingNumber}
                </span>
              </div>
            </div>

            {onTrackOrder && (
              <button
                type="button"
                onClick={() => {
                  onTrackOrder(email.orderId);
                  onClose();
                }}
                className="px-4 py-2 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs font-semibold uppercase tracking-wider rounded-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Track Order Live</span>
              </button>
            )}
          </div>

          {/* Mock Receipt Summary */}
          <div>
            <div className="flex items-center justify-between border-b border-stone-200 pb-2 mb-3">
              <h4 className="font-serif text-base font-bold text-stone-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-[#C9AA72]" />
                <span>Mock Receipt & Items Summary</span>
              </h4>
              <span className="text-xs text-stone-500 font-mono">Order #{email.orderId}</span>
            </div>

            {/* Order Items Table */}
            <div className="divide-y divide-stone-100 border border-stone-200 bg-white mb-4">
              {email.orderSummary.items.map((item, idx) => (
                <div key={idx} className="p-3 sm:p-4 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-14 object-cover object-top border border-stone-200 rounded-xs shrink-0"
                      />
                    )}
                    <div>
                      <p className="font-medium text-stone-900 line-clamp-1">{item.name}</p>
                      <div className="text-[11px] text-stone-500 flex items-center gap-2 mt-0.5">
                        <span>Size: {item.size}</span>
                        <span>·</span>
                        <span>Color: {item.color}</span>
                        <span>·</span>
                        <span>Qty: {item.quantity}</span>
                      </div>
                      {item.customizedMeasurements && (
                        <span className="inline-block mt-1 text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.2 rounded-xs">
                          Bespoke Tailoring Sizing
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-mono font-semibold text-stone-900">
                      PKR {(item.price * item.quantity).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="bg-[#FCFAF7] border border-stone-200 p-4 rounded-xs text-xs space-y-2">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-mono">PKR {email.orderSummary.subtotal.toLocaleString()}</span>
              </div>
              {email.orderSummary.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Special Voucher Discount</span>
                  <span className="font-mono">-PKR {email.orderSummary.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Standard Express Shipping</span>
                <span className="font-mono">
                  {email.orderSummary.shippingFee === 0
                    ? 'FREE'
                    : `PKR ${email.orderSummary.shippingFee.toLocaleString()}`}
                </span>
              </div>
              <div className="border-t border-stone-200 pt-2 flex justify-between text-stone-900 font-bold text-sm">
                <span>Total Amount</span>
                <span className="font-mono text-base text-[#B91C1C]">
                  PKR {email.orderSummary.total.toLocaleString()}
                </span>
              </div>
              <div className="text-[11px] text-stone-500 pt-1 flex items-center justify-between border-t border-stone-100">
                <span>Payment Method:</span>
                <span className="uppercase font-semibold text-stone-800">
                  {email.orderSummary.paymentMethod === 'cod'
                    ? 'Cash on Delivery (COD)'
                    : email.orderSummary.paymentMethod === 'bank_transfer'
                    ? 'Direct Bank Transfer'
                    : 'Online Card / Debit'}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery Destination */}
          <div className="border border-stone-200 p-4 rounded-xs text-xs bg-white">
            <h5 className="font-serif font-bold text-stone-900 flex items-center gap-1.5 mb-2">
              <MapPin className="w-3.5 h-3.5 text-[#B91C1C]" />
              <span>Delivery Address</span>
            </h5>
            <p className="text-stone-700 font-medium">{email.orderSummary.shippingAddress.fullName}</p>
            <p className="text-stone-600 mt-0.5">
              {email.orderSummary.shippingAddress.addressLine1}
              {email.orderSummary.shippingAddress.addressLine2 ? `, ${email.orderSummary.shippingAddress.addressLine2}` : ''}
            </p>
            <p className="text-stone-600">
              {email.orderSummary.shippingAddress.city}, {email.orderSummary.shippingAddress.province}{' '}
              {email.orderSummary.shippingAddress.postalCode}
            </p>
            <p className="text-stone-500 text-[11px] mt-1 font-mono">
              Phone: {email.orderSummary.shippingAddress.phone}
            </p>
          </div>

          {/* Atelier Sign-off */}
          <div className="text-xs text-stone-500 leading-relaxed pt-2 border-t border-stone-100">
            <p className="font-serif text-stone-800 font-medium italic">
              Warm regards,<br />
              ROSHI&rsquo;S Customer Care Concierge
            </p>
            <p className="text-[11px] text-stone-400 mt-2">
              For any transit assistance, reply directly to this notification or contact our 24/7 WhatsApp dispatch desk at 0308-7779147.
            </p>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="bg-stone-50 px-5 sm:px-7 py-3 border-t border-stone-200 flex items-center justify-between">
          <div className="text-[11px] text-stone-500 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Simulated Notification Logged to Local State</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:bg-stone-200 border border-stone-300 rounded-xs transition-colors cursor-pointer"
          >
            Close Preview
          </button>
        </div>

      </div>
    </div>
  );
};
