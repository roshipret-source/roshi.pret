import React from 'react';
import { useStore } from '../../context/StoreContext';
import { OrderStatus } from '../../types';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
  Truck,
  ArrowRight,
  Clock,
  Scissors,
  Box,
  Check,
  Sparkles,
} from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast, navigate } = useStore();

  if (toasts.length === 0) return null;

  const getStatusIcon = (status?: OrderStatus) => {
    switch (status) {
      case 'Processing':
        return <Scissors className="w-3.5 h-3.5 text-indigo-400" />;
      case 'Packed':
        return <Box className="w-3.5 h-3.5 text-blue-400" />;
      case 'Shipped':
        return <Truck className="w-3.5 h-3.5 text-amber-400" />;
      case 'Delivered':
        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case 'Confirmed':
        return <Check className="w-3.5 h-3.5 text-stone-300" />;
      case 'Cancelled':
        return <AlertCircle className="w-3.5 h-3.5 text-red-400" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-stone-400" />;
    }
  };

  const getStatusBadgeStyle = (status?: OrderStatus) => {
    switch (status) {
      case 'Processing':
        return 'bg-indigo-900/60 text-indigo-200 border-indigo-700/60';
      case 'Packed':
        return 'bg-blue-900/60 text-blue-200 border-blue-700/60';
      case 'Shipped':
        return 'bg-amber-900/60 text-amber-200 border-amber-600/70';
      case 'Delivered':
        return 'bg-emerald-900/60 text-emerald-200 border-emerald-600/70';
      case 'Confirmed':
        return 'bg-stone-800 text-stone-200 border-stone-600';
      case 'Cancelled':
        return 'bg-red-900/60 text-red-200 border-red-700';
      default:
        return 'bg-stone-800 text-stone-300 border-stone-700';
    }
  };

  return (
    <div
      className="fixed bottom-20 right-4 sm:bottom-22 sm:right-6 z-50 flex flex-col gap-3 max-w-sm sm:max-w-md w-full pointer-events-none"
      role="region"
      aria-live="polite"
      aria-label="Real-time notifications"
    >
      {toasts.map((toast) => {
        const isOrderStatus = toast.type === 'order-status';

        if (isOrderStatus) {
          return (
            <div
              key={toast.id}
              className="pointer-events-auto relative overflow-hidden bg-[#1C1819] text-[#FCFAF7] border-2 border-[#C9AA72] shadow-2xl transition-all duration-300 rounded-xs animate-in slide-in-from-bottom-5 fade-in"
            >
              {/* Subtle gold glow accent */}
              <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-[#C9AA72]/15 blur-xl pointer-events-none" />

              {/* Top Banner: Atelier Branding + Live Pulse */}
              <div className="flex items-center justify-between px-4 pt-3.5 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-[#C9AA72]">
                    Real-Time Dispatch Alert
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-stone-400 font-mono">Just Now</span>
                  <button
                    onClick={() => removeToast(toast.id)}
                    className="p-1 text-stone-400 hover:text-white transition-colors cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="p-4 space-y-3">
                {/* Order ID & Status Transition Row */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-white tracking-wide">
                      {toast.orderId ? `Order #${toast.orderId}` : toast.title}
                    </span>
                    {toast.trackingNumber && (
                      <span className="text-[10px] font-mono text-stone-400">
                        AWB: {toast.trackingNumber}
                      </span>
                    )}
                  </div>

                  {/* Status Progression Badges */}
                  <div className="flex items-center gap-2 text-xs">
                    {toast.previousStatus && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border text-[11px] font-medium ${getStatusBadgeStyle(
                          toast.previousStatus
                        )} opacity-80`}
                      >
                        {getStatusIcon(toast.previousStatus)}
                        <span>{toast.previousStatus}</span>
                      </span>
                    )}

                    {toast.previousStatus && toast.newStatus && (
                      <ArrowRight className="w-3.5 h-3.5 text-[#C9AA72] shrink-0" />
                    )}

                    {toast.newStatus && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-xs border text-[11px] font-bold shadow-xs ${getStatusBadgeStyle(
                          toast.newStatus
                        )}`}
                      >
                        {getStatusIcon(toast.newStatus)}
                        <span>{toast.newStatus}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Message / Courier Description */}
                <p className="text-xs text-stone-300 font-sans leading-relaxed">
                  {toast.message}
                </p>

                {/* Interactive Action Bar */}
                <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/10">
                  <span className="text-[10px] text-stone-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#C9AA72]" />
                    <span>Database Telemetry Synced</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (toast.orderId) {
                          navigate('order-tracking', toast.orderId);
                        } else {
                          navigate('order-tracking');
                        }
                        removeToast(toast.id);
                      }}
                      className="px-3 py-1.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-[11px] uppercase tracking-wider font-semibold rounded-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Track Order</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Auto-Dismiss Timer Bar */}
              <div className="h-1 w-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#C9AA72] animate-[shrinkWidth_8.5s_linear_forwards]"
                  style={{
                    animationDuration: `${(toast.duration || 8500) / 1000}s`,
                  }}
                />
              </div>
            </div>
          );
        }

        // Regular Toast Layout
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex flex-col p-4 bg-[#211C1D] text-[#FCFAF7] border border-[#C9AA72]/40 shadow-xl transition-all duration-200 rounded-xs gap-2"
          >
            <div className="flex items-start gap-3">
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              ) : toast.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              ) : toast.type === 'info' ? (
                <Info className="w-4 h-4 text-[#C9AA72] shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}

              <div className="flex-1 text-xs leading-relaxed font-sans">
                {toast.title && (
                  <strong className="block text-stone-200 font-semibold mb-0.5">
                    {toast.title}
                  </strong>
                )}
                <span>{toast.message}</span>
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="text-stone-400 hover:text-white transition-colors cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {toast.actionText && toast.onAction && (
              <div className="pt-2 border-t border-white/10 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    removeToast(toast.id);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white bg-[#B91C1C] hover:bg-[#7F1D1D] rounded-xs transition-colors cursor-pointer shadow-xs"
                >
                  {toast.actionText}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
