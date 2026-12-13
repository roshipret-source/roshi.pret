import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Order, OrderStatus } from '../../types';
import {
  Search,
  Truck,
  Package,
  CheckCircle2,
  Clock,
  ArrowRight,
  Copy,
  Check,
  RotateCw,
  MapPin,
  Calendar,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  Phone,
  CreditCard,
  X,
} from 'lucide-react';

interface TrackMyOrderSectionProps {
  initialOrderId?: string;
  onNavigateToTab?: (tab: 'orders' | 'loyalty' | 'reviews') => void;
}

export const TrackMyOrderSection: React.FC<TrackMyOrderSectionProps> = ({
  initialOrderId,
  onNavigateToTab,
}) => {
  const {
    orders,
    navigate,
    showToast,
    updateOrderStatus,
    advanceOrderStatusDemo,
  } = useStore();

  const [orderIdInput, setOrderIdInput] = useState<string>(
    initialOrderId || (orders.length > 0 ? orders[0].id : '')
  );
  const [searchedId, setSearchedId] = useState<string>(
    initialOrderId || (orders.length > 0 ? orders[0].id : '')
  );
  const [matchedOrder, setMatchedOrder] = useState<Order | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [copiedTracking, setCopiedTracking] = useState<boolean>(false);
  const [searchAttempted, setSearchAttempted] = useState<boolean>(false);

  // Search logic: finds by exact ID, stripped digits, or tracking number
  const findOrder = (query: string): Order | null => {
    const trimmed = query.trim().toUpperCase();
    if (!trimmed) return null;

    // 1. Direct match on id
    const directMatch = orders.find((o) => o.id.toUpperCase() === trimmed);
    if (directMatch) return directMatch;

    // 2. Direct match on trackingNumber
    const trackingMatch = orders.find(
      (o) => o.trackingNumber && o.trackingNumber.toUpperCase() === trimmed
    );
    if (trackingMatch) return trackingMatch;

    // 3. Partial / numeric ID match (e.g. "9041" inside "ORD-2026-9041")
    const numericPart = trimmed.replace(/[^0-9]/g, '');
    if (numericPart.length >= 3) {
      const partialMatch = orders.find((o) => o.id.includes(numericPart));
      if (partialMatch) return partialMatch;
    }

    // 4. Case-insensitive substring match
    const substringMatch = orders.find(
      (o) => o.id.toUpperCase().includes(trimmed) ||
             (o.trackingNumber && o.trackingNumber.toUpperCase().includes(trimmed))
    );
    return substringMatch || null;
  };

  // Perform search on mount or when searchedId changes
  useEffect(() => {
    if (searchedId) {
      const found = findOrder(searchedId);
      setMatchedOrder(found);
      setSearchAttempted(true);
    } else if (orders.length > 0) {
      setMatchedOrder(orders[0]);
      setOrderIdInput(orders[0].id);
      setSearchedId(orders[0].id);
      setSearchAttempted(true);
    }
  }, [searchedId, orders]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const query = orderIdInput.trim();
    if (!query) {
      showToast('Please enter an Order ID or Tracking Number', 'warning');
      return;
    }

    setIsSearching(true);
    setTimeout(() => {
      setSearchedId(query);
      const found = findOrder(query);
      setMatchedOrder(found);
      setIsSearching(false);
      setSearchAttempted(true);
      if (found) {
        showToast(`Found Order #${found.id} (${found.status})`, 'success');
      } else {
        showToast(`No order found matching "${query}"`, 'error');
      }
    }, 250);
  };

  const handleQuickSelect = (orderId: string) => {
    setOrderIdInput(orderId);
    setSearchedId(orderId);
    const found = findOrder(orderId);
    setMatchedOrder(found);
    setSearchAttempted(true);
  };

  const handleCopyTracking = (trackingNum: string) => {
    navigator.clipboard?.writeText(trackingNum);
    setCopiedTracking(true);
    showToast(`Tracking # ${trackingNum} copied to clipboard!`, 'info');
    setTimeout(() => setCopiedTracking(false), 2500);
  };

  // Status milestone definitions focusing on Processing, Shipped, Delivered
  type CoreMilestone = 'Processing' | 'Shipped' | 'Delivered';

  const getStatusStageIndex = (status: OrderStatus): number => {
    switch (status) {
      case 'Pending':
      case 'Confirmed':
        return 0; // Placed / Confirmed
      case 'Processing':
        return 1; // Processing (Tailoring & QC)
      case 'Packed':
        return 2; // Packed & Handed to Courier
      case 'Shipped':
        return 3; // Shipped / In Transit
      case 'Delivered':
        return 4; // Delivered
      default:
        return 1;
    }
  };

  // Status badge styling and text
  const getStatusBadgeConfig = (status: OrderStatus) => {
    switch (status) {
      case 'Processing':
        return {
          title: 'Processing',
          color: 'bg-amber-500 text-white',
          bgColor: 'bg-amber-50 border-amber-200',
          textColor: 'text-amber-800',
          accent: 'border-amber-500',
          description: 'Your garment is currently being tailored, hand-embroidered, and inspected in our master atelier.',
          icon: <RotateCw className="w-4 h-4 animate-spin text-amber-600" />,
        };
      case 'Shipped':
        return {
          title: 'Shipped',
          color: 'bg-blue-600 text-white',
          bgColor: 'bg-blue-50 border-blue-200',
          textColor: 'text-blue-800',
          accent: 'border-blue-600',
          description: 'Your parcel has been dispatched from the warehouse and is currently in transit with the courier partner.',
          icon: <Truck className="w-4 h-4 text-blue-600" />,
        };
      case 'Delivered':
        return {
          title: 'Delivered',
          color: 'bg-emerald-600 text-white',
          bgColor: 'bg-emerald-50 border-emerald-200',
          textColor: 'text-emerald-800',
          accent: 'border-emerald-600',
          description: 'Package successfully delivered and handed over to recipient. Thank you for shopping with ROSHI’S Atelier.',
          icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        };
      case 'Confirmed':
      case 'Pending':
        return {
          title: status,
          color: 'bg-stone-700 text-white',
          bgColor: 'bg-stone-50 border-stone-200',
          textColor: 'text-stone-800',
          accent: 'border-stone-500',
          description: 'Order confirmed and registered in our system. Atelier tailoring preparation is underway.',
          icon: <Clock className="w-4 h-4 text-stone-600" />,
        };
      default:
        return {
          title: status,
          color: 'bg-stone-600 text-white',
          bgColor: 'bg-stone-50 border-stone-200',
          textColor: 'text-stone-800',
          accent: 'border-stone-400',
          description: `Order status is currently marked as ${status}.`,
          icon: <Package className="w-4 h-4 text-stone-600" />,
        };
    }
  };

  const currentStage = matchedOrder ? getStatusStageIndex(matchedOrder.status) : 0;
  const statusConfig = matchedOrder ? getStatusBadgeConfig(matchedOrder.status) : null;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-[#211C1D]/10 p-6 sm:p-8 rounded-xs shadow-2xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#B91C1C]/5 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />

        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-xs text-[11px] uppercase tracking-wider font-semibold text-[#211C1D] mb-3">
            <Truck className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>Customer Account Logistics Portal</span>
          </div>

          <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-bold tracking-tight">
            Track My Order
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 font-sans mt-1.5 leading-relaxed">
            Enter your <strong>Order ID</strong> below to view the current status of your package—from atelier 
            crafting (<strong>Processing</strong>) to courier transit (<strong>Shipped</strong>) and doorstep handover (<strong>Delivered</strong>).
          </p>

          {/* Search Input Form */}
          <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                placeholder="Enter Order ID (e.g. ORD-2026-9041 or 9041)"
                className="w-full pl-10 pr-10 py-3 bg-[#FCFAF7] border border-stone-300 rounded-xs text-xs sm:text-sm text-[#211C1D] font-mono placeholder:font-sans placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:border-[#B91C1C] transition-colors shadow-inner"
              />
              {orderIdInput && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderIdInput('');
                  }}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="px-6 py-3 bg-[#B91C1C] hover:bg-[#7F1D1D] active:scale-[0.99] text-white text-xs uppercase tracking-wider font-semibold rounded-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
            >
              {isSearching ? (
                <>
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Tracking...</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5" />
                  <span>Track Order</span>
                </>
              )}
            </button>
          </form>

          {/* Quick-Pick Recent Orders Chips */}
          {orders.length > 0 && (
            <div className="mt-4 pt-4 border-t border-stone-200">
              <span className="text-[11px] uppercase tracking-wider text-stone-500 font-semibold block mb-2">
                Quick-Select From Your Account Orders:
              </span>
              <div className="flex flex-wrap gap-2">
                {orders.map((o) => {
                  const isSelected = matchedOrder?.id === o.id;
                  const isProcessing = o.status === 'Processing';
                  const isShipped = o.status === 'Shipped';
                  const isDelivered = o.status === 'Delivered';

                  let statusBadgeColor = 'bg-stone-100 text-stone-700';
                  if (isProcessing) statusBadgeColor = 'bg-amber-100 text-amber-800';
                  if (isShipped) statusBadgeColor = 'bg-blue-100 text-blue-800';
                  if (isDelivered) statusBadgeColor = 'bg-emerald-100 text-emerald-800';

                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => handleQuickSelect(o.id)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xs text-xs font-mono transition-all border cursor-pointer ${
                        isSelected
                          ? 'bg-[#211C1D] text-white border-[#211C1D] shadow-xs ring-1 ring-[#211C1D]'
                          : 'bg-white hover:bg-stone-50 text-stone-800 border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <span className="font-bold">{o.id}</span>
                      <span
                        className={`text-[9px] uppercase px-1.5 py-0.2 rounded-xs font-sans font-semibold tracking-wide ${statusBadgeColor}`}
                      >
                        {o.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* When Order is Found */}
      {matchedOrder ? (
        <div className="space-y-6">
          {/* Main Status Hero Card */}
          <div className="bg-white border border-[#211C1D]/10 rounded-xs shadow-2xs overflow-hidden">
            {/* Top Status Banner with Key Status Indicators (Processing, Shipped, Delivered) */}
            <div className={`p-6 border-b ${statusConfig?.bgColor} flex flex-col md:flex-row md:items-center justify-between gap-4`}>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-stone-500 uppercase tracking-wider">
                    Order #{matchedOrder.id}
                  </span>
                  <span className="text-stone-300">·</span>
                  <span className="text-xs text-stone-500 font-sans">
                    Placed {new Date(matchedOrder.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-1">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xs text-xs font-semibold uppercase tracking-wider ${statusConfig?.color}`}>
                    {statusConfig?.icon}
                    <span>Current Status: {matchedOrder.status}</span>
                  </span>
                  
                  {/* Visual Indicator of 3 core prompt statuses */}
                  <div className="hidden sm:flex items-center gap-1 text-[11px] font-sans font-medium text-stone-500">
                    <span className={matchedOrder.status === 'Processing' ? 'text-amber-700 font-bold underline' : ''}>
                      Processing
                    </span>
                    <span>→</span>
                    <span className={matchedOrder.status === 'Shipped' ? 'text-blue-700 font-bold underline' : ''}>
                      Shipped
                    </span>
                    <span>→</span>
                    <span className={matchedOrder.status === 'Delivered' ? 'text-emerald-700 font-bold underline' : ''}>
                      Delivered
                    </span>
                  </div>
                </div>

                <p className={`text-xs font-sans ${statusConfig?.textColor} mt-1 max-w-xl`}>
                  {statusConfig?.description}
                </p>
              </div>

              {/* Quick Actions (Copy tracking & Courier link) */}
              <div className="flex flex-col sm:flex-row md:flex-col items-start md:items-end gap-2 shrink-0">
                {matchedOrder.trackingNumber && (
                  <div className="flex items-center gap-2 bg-white/90 backdrop-blur-xs px-3 py-1.5 border border-stone-200 rounded-xs">
                    <span className="text-[10px] text-stone-500 uppercase tracking-wider font-semibold">
                      Courier AWB:
                    </span>
                    <span className="font-mono text-xs font-bold text-stone-800">
                      {matchedOrder.trackingNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyTracking(matchedOrder.trackingNumber)}
                      className="text-stone-400 hover:text-stone-800 transition-colors p-0.5 cursor-pointer"
                      title="Copy Tracking Number"
                    >
                      {copiedTracking ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {/* Switch / Simulate status demo bar for quick verification */}
                <div className="flex items-center gap-1.5 bg-white/80 p-1 rounded-xs border border-stone-200">
                  <span className="text-[10px] text-stone-500 font-semibold px-1.5 uppercase tracking-wide">
                    Test Status:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(matchedOrder.id, 'Processing', 'Tailoring underway in atelier');
                      showToast(`Order #${matchedOrder.id} status updated to Processing`, 'order-status');
                    }}
                    className={`px-2 py-0.5 text-[10px] uppercase font-semibold rounded-2xs transition-colors cursor-pointer ${
                      matchedOrder.status === 'Processing'
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-100 hover:bg-amber-100 text-stone-700'
                    }`}
                  >
                    Processing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(matchedOrder.id, 'Shipped', 'Dispatched with Leopard Courier');
                      showToast(`Order #${matchedOrder.id} status updated to Shipped`, 'order-status');
                    }}
                    className={`px-2 py-0.5 text-[10px] uppercase font-semibold rounded-2xs transition-colors cursor-pointer ${
                      matchedOrder.status === 'Shipped'
                        ? 'bg-blue-600 text-white'
                        : 'bg-stone-100 hover:bg-blue-100 text-stone-700'
                    }`}
                  >
                    Shipped
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateOrderStatus(matchedOrder.id, 'Delivered', 'Delivered to customer address');
                      showToast(`Order #${matchedOrder.id} status updated to Delivered`, 'order-status');
                    }}
                    className={`px-2 py-0.5 text-[10px] uppercase font-semibold rounded-2xs transition-colors cursor-pointer ${
                      matchedOrder.status === 'Delivered'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 hover:bg-emerald-100 text-stone-700'
                    }`}
                  >
                    Delivered
                  </button>
                </div>
              </div>
            </div>

            {/* Visual Step Progress Tracker */}
            <div className="p-6 sm:p-8 bg-white">
              <div className="max-w-4xl mx-auto">
                <div className="relative">
                  {/* Step Connector Line */}
                  <div className="hidden sm:block absolute top-5 left-10 right-10 h-1 bg-stone-200 -z-0">
                    <div
                      className="h-full bg-gradient-to-r from-stone-800 via-amber-500 to-emerald-600 transition-all duration-500"
                      style={{
                        width:
                          matchedOrder.status === 'Delivered'
                            ? '100%'
                            : matchedOrder.status === 'Shipped'
                            ? '75%'
                            : matchedOrder.status === 'Packed'
                            ? '50%'
                            : matchedOrder.status === 'Processing'
                            ? '35%'
                            : '10%',
                      }}
                    />
                  </div>

                  {/* 4 Core Steps: Placed -> Processing -> Shipped -> Delivered */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 sm:gap-2 relative z-10">
                    {/* Step 1: Placed & Confirmed */}
                    <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                      <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      </div>
                      <div>
                        <span className="block text-xs font-bold uppercase tracking-wider text-stone-800">
                          1. Order Placed
                        </span>
                        <span className="text-[11px] text-stone-500 font-sans block mt-0.5">
                          Verified & Confirmed
                        </span>
                      </div>
                    </div>

                    {/* Step 2: Processing (Atelier Crafting) */}
                    <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shadow-xs shrink-0 transition-all ${
                          currentStage >= 1
                            ? matchedOrder.status === 'Processing'
                              ? 'bg-amber-500 text-white ring-4 ring-amber-100 animate-pulse'
                              : 'bg-emerald-600 text-white'
                            : 'bg-stone-100 text-stone-400 border border-stone-300'
                        }`}
                      >
                        {currentStage > 1 ? (
                          <Check className="w-5 h-5 stroke-[2.5]" />
                        ) : (
                          <RotateCw
                            className={`w-4 h-4 ${
                              matchedOrder.status === 'Processing' ? 'animate-spin' : ''
                            }`}
                          />
                        )}
                      </div>
                      <div>
                        <span
                          className={`block text-xs font-bold uppercase tracking-wider ${
                            matchedOrder.status === 'Processing'
                              ? 'text-amber-700 underline underline-offset-2'
                              : currentStage >= 1
                              ? 'text-stone-800'
                              : 'text-stone-400'
                          }`}
                        >
                          2. Processing
                        </span>
                        <span className="text-[11px] text-stone-500 font-sans block mt-0.5">
                          Atelier Tailoring & QC
                        </span>
                        {matchedOrder.status === 'Processing' && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-amber-100 text-amber-800 text-[9px] font-semibold uppercase tracking-wider rounded-full">
                            Active Stage
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Step 3: Shipped (Courier Dispatched) */}
                    <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shadow-xs shrink-0 transition-all ${
                          currentStage >= 3
                            ? matchedOrder.status === 'Shipped'
                              ? 'bg-blue-600 text-white ring-4 ring-blue-100 animate-pulse'
                              : 'bg-emerald-600 text-white'
                            : 'bg-stone-100 text-stone-400 border border-stone-300'
                        }`}
                      >
                        {currentStage > 3 ? (
                          <Check className="w-5 h-5 stroke-[2.5]" />
                        ) : (
                          <Truck className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <span
                          className={`block text-xs font-bold uppercase tracking-wider ${
                            matchedOrder.status === 'Shipped'
                              ? 'text-blue-700 underline underline-offset-2'
                              : currentStage >= 3
                              ? 'text-stone-800'
                              : 'text-stone-400'
                          }`}
                        >
                          3. Shipped
                        </span>
                        <span className="text-[11px] text-stone-500 font-sans block mt-0.5">
                          In Transit with Courier
                        </span>
                        {matchedOrder.status === 'Shipped' && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-[9px] font-semibold uppercase tracking-wider rounded-full">
                            On The Way
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Step 4: Delivered (Handed over) */}
                    <div className="flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shadow-xs shrink-0 transition-all ${
                          matchedOrder.status === 'Delivered'
                            ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                            : 'bg-stone-100 text-stone-400 border border-stone-300'
                        }`}
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <div>
                        <span
                          className={`block text-xs font-bold uppercase tracking-wider ${
                            matchedOrder.status === 'Delivered'
                              ? 'text-emerald-700 underline underline-offset-2'
                              : 'text-stone-400'
                          }`}
                        >
                          4. Delivered
                        </span>
                        <span className="text-[11px] text-stone-500 font-sans block mt-0.5">
                          Doorstep Handover
                        </span>
                        {matchedOrder.status === 'Delivered' && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-semibold uppercase tracking-wider rounded-full">
                            Completed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Status History & Live Courier Telemetry */}
            {matchedOrder.statusHistory && matchedOrder.statusHistory.length > 0 && (
              <div className="p-6 border-t border-stone-100 bg-[#FCFAF7]">
                <h4 className="text-xs uppercase tracking-wider font-bold text-[#211C1D] mb-3 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#B91C1C]" />
                  <span>Verified Tracking Log & Milestones</span>
                </h4>
                <div className="space-y-2.5">
                  {matchedOrder.statusHistory.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 text-xs bg-white p-3 border border-stone-200/80 rounded-xs"
                    >
                      <span className="w-2 h-2 rounded-full bg-[#B91C1C] mt-1.5 shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-stone-800 uppercase tracking-wide text-[11px]">
                            {step.status}
                          </span>
                          <span className="text-[10px] font-mono text-stone-500">
                            {new Date(step.timestamp).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        {step.note && (
                          <p className="text-stone-600 text-[11px] mt-0.5">{step.note}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2-Column: Order Summary & Delivery Address */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Items in this Order (2 columns) */}
            <div className="md:col-span-2 bg-white border border-[#211C1D]/10 p-6 rounded-xs shadow-2xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#B91C1C]" />
                  <h3 className="font-serif text-lg font-bold text-[#211C1D]">
                    Items in Order ({matchedOrder.items.length})
                  </h3>
                </div>
                <span className="text-xs font-mono font-bold text-[#211C1D]">
                  Total: PKR {matchedOrder.total.toLocaleString()}
                </span>
              </div>

              <div className="divide-y divide-stone-100">
                {matchedOrder.items.map((item, idx) => (
                  <div key={idx} className="py-3 flex items-center gap-4 first:pt-0 last:pb-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-14 h-18 object-cover rounded-xs border border-stone-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-[#211C1D] truncate">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-3 text-[11px] text-stone-500 font-sans mt-0.5">
                        <span>Size: <strong className="text-stone-700">{item.size}</strong></span>
                        <span>·</span>
                        <span>Color: <strong className="text-stone-700">{item.color}</strong></span>
                        <span>·</span>
                        <span>Qty: <strong className="text-stone-700">{item.quantity}</strong></span>
                      </div>
                      {item.customizedMeasurements && (
                        <span className="inline-block text-[9px] bg-[#C9AA72]/20 text-[#856832] font-semibold uppercase px-1.5 py-0.2 rounded-2xs mt-1">
                          ✦ Bespoke Tailored
                        </span>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-bold text-[#211C1D] block">
                        PKR {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Address & Carrier Info (1 column) */}
            <div className="space-y-6">
              {/* Shipping Address */}
              <div className="bg-white border border-[#211C1D]/10 p-5 rounded-xs shadow-2xs">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-stone-100">
                  <MapPin className="w-4 h-4 text-[#B91C1C]" />
                  <h4 className="font-serif text-base font-bold text-[#211C1D]">
                    Shipping Destination
                  </h4>
                </div>
                <div className="text-xs text-stone-600 font-sans space-y-1">
                  <p className="font-bold text-stone-900">{matchedOrder.customer.fullName}</p>
                  <p>{matchedOrder.customer.addressLine1}</p>
                  {matchedOrder.customer.addressLine2 && <p>{matchedOrder.customer.addressLine2}</p>}
                  <p>
                    {matchedOrder.customer.city}, {matchedOrder.customer.province}{' '}
                    {matchedOrder.customer.postalCode}
                  </p>
                  <p className="flex items-center gap-1.5 pt-1 text-stone-500 font-mono text-[11px]">
                    <Phone className="w-3 h-3 text-[#B91C1C]" />
                    <span>{matchedOrder.customer.phone}</span>
                  </p>
                </div>
              </div>

              {/* Payment & Courier Info */}
              <div className="bg-white border border-[#211C1D]/10 p-5 rounded-xs shadow-2xs">
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-stone-100">
                  <CreditCard className="w-4 h-4 text-[#B91C1C]" />
                  <h4 className="font-serif text-base font-bold text-[#211C1D]">
                    Payment & Courier
                  </h4>
                </div>
                <div className="text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Method:</span>
                    <span className="font-semibold text-stone-800 uppercase tracking-wide">
                      {matchedOrder.paymentMethod === 'cod' ? 'Cash On Delivery' : matchedOrder.paymentMethod}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Payment Status:</span>
                    <span className={`font-semibold capitalize ${
                      matchedOrder.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      {matchedOrder.paymentStatus}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Carrier Partner:</span>
                    <span className="font-semibold text-stone-800">
                      {matchedOrder.trackingNumber?.startsWith('LEP') ? 'Leopard Courier' : 'TCS Express'}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-stone-100">
                    <span className="font-bold text-stone-800">Grand Total:</span>
                    <span className="font-mono font-bold text-[#B91C1C]">
                      PKR {matchedOrder.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : searchAttempted ? (
        /* Order Not Found State */
        <div className="bg-white border border-stone-200 p-8 rounded-xs text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-serif text-xl font-bold text-[#211C1D]">
            Order Not Found
          </h3>
          <p className="text-xs text-stone-500 font-sans max-w-md mx-auto mt-1 leading-relaxed">
            We couldn't locate an active order matching <strong>"{searchedId}"</strong>.
            Please verify the order ID from your email receipt or choose from your active account orders below.
          </p>

          {orders.length > 0 && (
            <div className="mt-5 max-w-sm mx-auto">
              <span className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold block mb-2">
                Available Orders in Your Account:
              </span>
              <div className="flex flex-col gap-2">
                {orders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => handleQuickSelect(o.id)}
                    className="p-2.5 bg-stone-50 hover:bg-[#F5EFE6] border border-stone-200 rounded-xs flex items-center justify-between text-xs transition-colors cursor-pointer text-left"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#211C1D]">{o.id}</span>
                      <span className="text-[10px] text-stone-500 block font-sans">
                        PKR {o.total.toLocaleString()} · {o.items.length} items
                      </span>
                    </div>
                    <span className="px-2 py-0.5 bg-[#211C1D] text-white text-[10px] font-semibold uppercase tracking-wider rounded-2xs">
                      Track ({o.status}) →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
