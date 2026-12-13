import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Order, OrderItem, OrderStatus, Review } from '../../types';
import { OrderReviewModal } from '../account/OrderReviewModal';
import {
  Search,
  Truck,
  Package,
  CheckCircle2,
  Clock,
  Check,
  Scissors,
  Box,
  AlertCircle,
  Copy,
  ExternalLink,
  ArrowRight,
  RotateCw,
  RotateCcw,
  FileText,
  MapPin,
  Calendar,
  Sparkles,
  PhoneCall,
  User,
  CreditCard,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  MessageCircle,
  X,
  Ban,
  Star,
  HelpCircle,
  Mail,
} from 'lucide-react';

export const OrderTrackingView: React.FC = () => {
  const {
    orders,
    reviews,
    trackingOrderId,
    setTrackingOrderId,
    navigate,
    showToast,
    calculateOrderPoints,
    storeSettings,
    advanceOrderStatusDemo,
    updateOrderStatus,
    submitReturnRequest,
    simulatedEmails,
    setActiveSimulatedEmail,
  } = useStore();

  const [searchInput, setSearchInput] = useState<string>(trackingOrderId || '');
  const [searchedId, setSearchedId] = useState<string | null>(trackingOrderId || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showMeasurements, setShowMeasurements] = useState<boolean>(false);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Order Review Modal State
  const [reviewModalState, setReviewModalState] = useState<{
    isOpen: boolean;
    order: Order | null;
    item: OrderItem | null;
  }>({
    isOpen: false,
    order: null,
    item: null,
  });

  const getItemReview = (orderId: string, productId: string): Review | undefined => {
    return reviews.find((r) => r.orderId === orderId && r.productId === productId);
  };

  // Order Cancellation Dialog State
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('Changed my mind');
  const [cancelCustomNote, setCancelCustomNote] = useState<string>('');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState<boolean>(false);

  // Self-Service Return / Exchange Modal State
  const [returnModalOpen, setReturnModalOpen] = useState<boolean>(false);
  const [selectedReturnItems, setSelectedReturnItems] = useState<{
    [productId: string]: {
      selected: boolean;
      actionType: 'return' | 'exchange';
      reason: string;
      exchangeSize?: string;
    };
  }>({});
  const [returnOverallReason, setReturnOverallReason] = useState<string>('Size / fit did not suit');
  const [returnCustomerNotes, setReturnCustomerNotes] = useState<string>('');
  const [returnPickupMethod, setReturnPickupMethod] = useState<'courier_pickup' | 'atelier_dropoff'>('courier_pickup');
  const [isSubmittingReturn, setIsSubmittingReturn] = useState<boolean>(false);
  const [returnSuccessRma, setReturnSuccessRma] = useState<string | null>(null);

  const openReturnModalForOrder = (order: Order, preselectedItem?: OrderItem) => {
    const initialMap: {
      [productId: string]: {
        selected: boolean;
        actionType: 'return' | 'exchange';
        reason: string;
        exchangeSize?: string;
      };
    } = {};

    order.items.forEach((item) => {
      const isThisItem = preselectedItem ? item.productId === preselectedItem.productId : true;
      initialMap[item.productId] = {
        selected: isThisItem,
        actionType: 'exchange',
        reason: 'Size / fit did not suit',
        exchangeSize: item.size === 'M' ? 'L' : 'M',
      };
    });

    setSelectedReturnItems(initialMap);
    setReturnOverallReason('Size / fit did not suit');
    setReturnCustomerNotes('');
    setReturnSuccessRma(null);
    setReturnModalOpen(true);
  };

  const handleReturnSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;

    const chosenItems = activeOrder.items
      .filter((item) => selectedReturnItems[item.productId]?.selected)
      .map((item) => {
        const sel = selectedReturnItems[item.productId];
        return {
          productId: item.productId,
          productName: item.name,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          reason: sel.reason,
          actionType: sel.actionType,
          exchangeSize: sel.actionType === 'exchange' ? sel.exchangeSize : undefined,
        };
      });

    if (chosenItems.length === 0) {
      showToast('Please select at least one garment from your order to return or exchange.', 'error');
      return;
    }

    setIsSubmittingReturn(true);
    try {
      const rmaCode = await submitReturnRequest(activeOrder.id, {
        items: chosenItems,
        overallReason: returnOverallReason,
        customerNotes: returnCustomerNotes,
        preferredPickupMethod: returnPickupMethod,
      });

      setReturnSuccessRma(rmaCode);
      showToast(`Return & Exchange request filed successfully! RMA: ${rmaCode}`, 'success');

      // Keep activeOrder synchronized with new return request
      setActiveOrder((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          returnRequest: {
            id: `return_${Date.now()}`,
            rmaCode,
            orderId: prev.id,
            customerName: prev.customer.fullName,
            customerEmail: prev.customer.email,
            customerPhone: prev.customer.phone,
            items: chosenItems,
            overallReason: returnOverallReason,
            customerNotes: returnCustomerNotes,
            preferredPickupMethod: returnPickupMethod,
            status: 'Under Review',
            createdAt: new Date().toISOString(),
          },
        };
      });
    } catch (err: any) {
      showToast(`Failed to submit return request: ${err.message}`, 'error');
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  // Order FAQ Accordion State
  const [openFaqIndices, setOpenFaqIndices] = useState<number[]>([0]);

  const toggleFaq = (index: number) => {
    setOpenFaqIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const faqItems = [
    {
      q: 'What shipping carriers do you use for nationwide delivery?',
      category: 'Shipping Carriers',
      a: 'We partner with Pakistan’s premier logistics and express couriers, including TCS Express, Leopard Courier, Call Courier, and M&P Logistics. The designated courier and tracking consign number are assigned immediately upon parcel dispatch from our atelier.',
    },
    {
      q: 'What are the estimated delivery timelines for domestic and international orders?',
      category: 'Delivery Timelines',
      a: 'Major metropolitan hubs (Karachi, Lahore, Islamabad, Rawalpindi) typically receive deliveries within 2 to 4 business days post-dispatch. Regional & secondary cities take approximately 3 to 5 business days. International orders via DHL Express take 5 to 8 business days once tailoring is fulfilled.',
    },
    {
      q: 'How long does bespoke tailoring and custom sizing take before shipping?',
      category: 'Tailoring & Processing',
      a: 'Ready-to-wear pret orders process and dispatch within 24 to 48 hours. Items requiring bespoke tailoring, custom sizing, or lace detailing take 3 to 6 atelier craftsmanship days before being packaged and handed over to the courier partner.',
    },
    {
      q: 'Can I track my parcel live using the courier tracking number?',
      category: 'Live Tracking',
      a: 'Yes! As soon as your order status progresses to "Shipped", a unique courier tracking number (e.g., TCS-XXXXX or LEP-XXXXX) is generated. You can click the "Track on Carrier Site" button directly from this tracking view or enter your consignment number on the carrier’s tracking portal.',
    },
    {
      q: 'What should I do if my shipment is delayed or shows an exception?',
      category: 'Delivery Support',
      a: 'If weather conditions, transit delays, or public holidays affect your delivery, our dispatch concierge actively follows up with the carrier. You can also reach our 24/7 dedicated support via WhatsApp at 03087779147 or email us at support@rashida.com with your Order ID.',
    },
    {
      q: 'Can I change my delivery address or delivery instructions after ordering?',
      category: 'Address Updates',
      a: 'You can update your shipping address or special instructions as long as your order status remains in "Pending" or "Processing". Once the parcel status switches to "Shipped" and is scanned by the courier hub, rerouting requests must be facilitated directly with our logistics helpline.',
    },
  ];

  // Sync if trackingOrderId changes from external source (like navigation)
  useEffect(() => {
    if (trackingOrderId) {
      setSearchInput(trackingOrderId);
      executeSearch(trackingOrderId);
    }
  }, [trackingOrderId]);

  // Keep activeOrder strictly updated if its status or milestones change in real time
  useEffect(() => {
    if (activeOrder) {
      const updated = orders.find((o) => o.id === activeOrder.id);
      if (updated && (updated.status !== activeOrder.status || updated.statusHistory.length !== activeOrder.statusHistory.length)) {
        setActiveOrder(updated);
      }
    }
  }, [orders, activeOrder]);

  // Find order from store mock database
  const findOrderInDatabase = (query: string): Order | null => {
    const cleanQuery = query.trim().replace(/^#/, '').toLowerCase();
    if (!cleanQuery) return null;

    // Direct ID or tracking match (case-insensitive)
    const exact = orders.find(
      (o) =>
        o.id.toLowerCase() === cleanQuery ||
        o.trackingNumber.toLowerCase() === cleanQuery
    );
    if (exact) return exact;

    // Partial numeric match (e.g., if user entered "9821" for "ORD-9821")
    const partial = orders.find(
      (o) =>
        o.id.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cleanQuery.replace(/[^a-z0-9]/g, '')) ||
        o.trackingNumber.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cleanQuery.replace(/[^a-z0-9]/g, ''))
    );
    return partial || null;
  };

  const executeSearch = (idToSearch: string) => {
    const trimmed = idToSearch.trim();
    if (!trimmed) {
      showToast('Please enter an Order ID or Tracking Number', 'error');
      return;
    }

    setIsLoading(true);
    setSearchedId(trimmed);
    setHasSearched(true);

    // Simulate realistic live database & courier telemetry query
    setTimeout(() => {
      const match = findOrderInDatabase(trimmed);
      setActiveOrder(match);
      setIsLoading(false);
      if (match) {
        showToast(`Tracking details found for Order ${match.id}`, 'success');
      }
    }, 380);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    executeSearch(searchInput);
  };

  const handleQuickChipSelect = (id: string) => {
    setSearchInput(id);
    setTrackingOrderId(id);
    executeSearch(id);
  };

  const handleRequestCancellation = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeOrder) return;
    if (activeOrder.status !== 'Processing') {
      showToast('Only orders currently in Processing status can be cancelled.', 'error');
      return;
    }

    setIsSubmittingCancel(true);

    setTimeout(() => {
      const reasonDetail = cancelCustomNote.trim()
        ? `${cancelReason} (${cancelCustomNote.trim()})`
        : cancelReason;

      const cancellationNote = `Customer requested cancellation: ${reasonDetail}`;

      // Update order status to 'Cancelled' in mock state
      updateOrderStatus(activeOrder.id, 'Cancelled', cancellationNote);

      setIsSubmittingCancel(false);
      setCancelModalOpen(false);
      showToast(`Order #${activeOrder.id} has been cancelled successfully.`, 'info');
    }, 400);
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      showToast(`${label} copied to clipboard!`, 'success');
    }
  };

  // Status Lifecycle Steps Configuration
  const STATUS_STEPS: OrderStatus[] = [
    'Pending',
    'Confirmed',
    'Processing',
    'Packed',
    'Shipped',
    'Delivered',
  ];

  const STEP_DETAILS: Record<OrderStatus, { label: string; icon: React.ReactNode; hint: string }> = {
    Pending: {
      label: 'Order Placed',
      icon: <Clock className="w-4 h-4" />,
      hint: 'Order received & recorded in atelier database',
    },
    Confirmed: {
      label: 'Confirmed',
      icon: <Check className="w-4 h-4" />,
      hint: 'Payment verified & concierge order confirmation',
    },
    Processing: {
      label: 'In Tailoring',
      icon: <Scissors className="w-4 h-4" />,
      hint: 'Fabric cutting, bespoke stitching & master crafting',
    },
    Packed: {
      label: 'Quality Boxed',
      icon: <Box className="w-4 h-4" />,
      hint: 'Pre-dispatch inspection & sealed gift packaging',
    },
    Shipped: {
      label: 'In Transit',
      icon: <Truck className="w-4 h-4" />,
      hint: 'Handed over to courier; on the road to destination',
    },
    Delivered: {
      label: 'Delivered',
      icon: <CheckCircle2 className="w-4 h-4" />,
      hint: 'Delivered safely to recipient address',
    },
    Cancelled: {
      label: 'Cancelled',
      icon: <AlertCircle className="w-4 h-4" />,
      hint: 'Order cancelled / refunded',
    },
    Returned: {
      label: 'Returned',
      icon: <AlertCircle className="w-4 h-4" />,
      hint: 'Return package initiated',
    },
    Refunded: {
      label: 'Refunded',
      icon: <CreditCard className="w-4 h-4" />,
      hint: 'Amount refunded to customer',
    },
  };

  const getStatusIndex = (status: OrderStatus) => {
    return STATUS_STEPS.indexOf(status);
  };

  const getOrderStatusMeta = (status: OrderStatus) => {
    switch (status) {
      case 'Processing':
        return {
          badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          indicatorBg: 'bg-indigo-500',
          title: 'Currently in Master Tailoring & Production',
          description: 'Our master craftsmen in Lahore are cutting and tailoring your pieces to ROSHI’S standards.',
        };
      case 'Shipped':
        return {
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
          indicatorBg: 'bg-amber-500',
          title: 'Dispatched & In Transit with Courier',
          description: 'Your parcel has departed our Lahore atelier and is en route to your local delivery hub.',
        };
      case 'Delivered':
        return {
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
          indicatorBg: 'bg-emerald-500',
          title: 'Delivered Successfully',
          description: 'The package was safely delivered to the shipping address and signed.',
        };
      case 'Packed':
        return {
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
          indicatorBg: 'bg-blue-500',
          title: 'Packed & Awaiting Courier Handover',
          description: 'Quality checks completed. Garment boxed with signature fragrance and ready for dispatch.',
        };
      case 'Confirmed':
        return {
          badgeClass: 'bg-stone-100 text-stone-800 border-stone-300',
          indicatorBg: 'bg-stone-500',
          title: 'Order Verified & Queued',
          description: 'Your order details have been verified by our concierge and allocated to production.',
        };
      case 'Cancelled':
        return {
          badgeClass: 'bg-red-50 text-red-700 border-red-200',
          indicatorBg: 'bg-red-500',
          title: 'Order Cancelled',
          description: 'This order was cancelled. Please contact concierge support for assistance.',
        };
      default:
        return {
          badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
          indicatorBg: 'bg-stone-400',
          title: 'Order Logged',
          description: 'Order placed via online checkout. Processing will commence shortly.',
        };
    }
  };

  // WhatsApp concierge message link
  const getWhatsAppTrackingHref = (order: Order) => {
    const phone = '923087779147';
    const text = encodeURIComponent(
      `Hello ROSHI’S Concierge, I would like to get a status update for Order ID: ${order.id} (Tracking: ${order.trackingNumber}) destined for ${order.customer.city}.`
    );
    return `https://wa.me/${phone}?text=${text}`;
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen py-10 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-stone-500 mb-6 font-sans">
          <button
            onClick={() => navigate('home')}
            className="hover:text-[#B91C1C] transition-colors"
          >
            Home
          </button>
          <span>/</span>
          <button
            onClick={() => navigate('account')}
            className="hover:text-[#B91C1C] transition-colors"
          >
            Client Suite
          </button>
          <span>/</span>
          <span className="text-[#211C1D] font-medium">Order Tracking</span>
        </div>

        {/* Hero Header */}
        <div className="bg-white border border-[#211C1D]/10 p-6 sm:p-10 mb-8 shadow-xs relative overflow-hidden">
          {/* Subtle gold accent corner watermark */}
          <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#C9AA72]/10 blur-2xl pointer-events-none" />

          <div className="max-w-3xl">
            <div className="flex items-center gap-2.5 mb-2">
              <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                Live Dispatch Telemetry
              </span>
              <span className="text-stone-300">·</span>
              <span className="px-2 py-0.5 bg-[#F5EFE6] border border-[#C9AA72]/60 text-[10px] text-[#211C1D] font-medium tracking-wide">
                Direct Mock Database Sync
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium tracking-tight mb-3">
              Track Your Order Status
            </h1>
            <p className="text-stone-600 text-xs sm:text-sm font-sans leading-relaxed">
              Enter your Order ID or Courier Airway Bill (AWB) to view real-time production stages, master tailoring progress, and transit telemetry directly from our database.
            </p>
          </div>

          {/* Search Form Box */}
          <form onSubmit={handleFormSubmit} className="mt-6 sm:mt-8">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Search className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Enter Order ID (e.g. ORD-9821, ORD-9823) or Tracking Number..."
                  className="w-full pl-10 pr-10 py-3.5 text-xs sm:text-sm border border-stone-300 rounded-xs bg-[#FCFAF7] focus:bg-white focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C] font-mono transition-all text-stone-900 placeholder:font-sans placeholder:text-stone-400"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setActiveOrder(null);
                      setHasSearched(false);
                      setTrackingOrderId(null);
                    }}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-stone-400 hover:text-stone-600"
                    title="Clear input"
                  >
                    ×
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="py-3.5 px-8 bg-[#B91C1C] hover:bg-[#7F1D1D] disabled:bg-stone-400 text-white text-xs uppercase tracking-[0.16em] font-medium transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {isLoading ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin" />
                    <span>Querying Records...</span>
                  </>
                ) : (
                  <>
                    <Truck className="w-4 h-4" />
                    <span>Fetch Status</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Instant Quick-Test Demo Orders Chips */}
          <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold mr-1">
              Sample Orders in Database:
            </span>
            <button
              type="button"
              onClick={() => handleQuickChipSelect('ORD-9821')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 hover:bg-[#B91C1C] hover:text-white border border-stone-200 text-stone-700 text-[11px] font-mono transition-colors rounded-xs cursor-pointer"
            >
              <span className="font-bold">ORD-9821</span>
              <span className="text-[10px] opacity-75">(Shipped · Sana Farhan)</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickChipSelect('ORD-9823')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 hover:bg-[#B91C1C] hover:text-white border border-stone-200 text-stone-700 text-[11px] font-mono transition-colors rounded-xs cursor-pointer"
            >
              <span className="font-bold">ORD-9823</span>
              <span className="text-[10px] opacity-75">(Processing · Custom Fit)</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickChipSelect('ORD-9822')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-100 hover:bg-[#B91C1C] hover:text-white border border-stone-200 text-stone-700 text-[11px] font-mono transition-colors rounded-xs cursor-pointer"
            >
              <span className="font-bold">ORD-9822</span>
              <span className="text-[10px] opacity-75">(Delivered · Omer Farooq)</span>
            </button>
            {orders.length > 3 && (
              <button
                type="button"
                onClick={() => handleQuickChipSelect(orders[0].id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FEF3C7] hover:bg-[#B91C1C] hover:text-white border border-[#FDE68A] text-[#92400E] text-[11px] font-mono transition-colors rounded-xs cursor-pointer"
              >
                <Spark1Icon />
                <span className="font-bold">{orders[0].id}</span>
                <span className="text-[10px] opacity-75">(Latest Checkout)</span>
              </button>
            )}
          </div>
        </div>

        {/* Loading Transition State */}
        {isLoading && (
          <div className="bg-white border border-stone-200 p-12 text-center my-6 shadow-xs animate-pulse">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-[#B91C1C]">
              <RotateCw className="w-6 h-6 animate-spin" />
            </div>
            <h3 className="font-serif text-lg text-stone-900 font-medium mb-1">
              Connecting with Atelier Dispatch Telemetry...
            </h3>
            <p className="text-xs text-stone-500 font-sans">
              Fetching verified order status, tailoring milestones, and courier tracking from mock database.
            </p>
          </div>
        )}

        {/* Order Found: Comprehensive Real-Time Details */}
        {!isLoading && activeOrder && (
          <div className="space-y-6">
            
            {/* Top Status & Summary Card */}
            <div className="bg-white border border-[#211C1D]/15 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-6 border-b border-stone-100 gap-4">
                
                {/* Order Identification */}
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 mb-2">
                    <span className="font-mono text-xl sm:text-2xl font-bold text-[#211C1D]">
                      {activeOrder.id}
                    </span>
                    
                    {/* Status Pill with Pulsing Light */}
                    {(() => {
                      const meta = getOrderStatusMeta(activeOrder.status);
                      return (
                        <div
                          className={`inline-flex items-center gap-2 px-3 py-1 border text-xs font-semibold rounded-xs uppercase tracking-wider ${meta.badgeClass}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${meta.indicatorBg} ${activeOrder.status === 'Shipped' || activeOrder.status === 'Processing' ? 'animate-ping' : ''}`} />
                          <span>{activeOrder.status}</span>
                        </div>
                      );
                    })()}

                    {/* Loyalty Points Earned Tag */}
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#854D0E] bg-[#FEF3C7] border border-[#FDE68A] px-2.5 py-1 rounded-xs">
                      <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>+{calculateOrderPoints(activeOrder.total)} Pts Credited</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 font-sans">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      Placed:{' '}
                      <strong className="text-stone-700">
                        {new Date(activeOrder.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </strong>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-stone-400" />
                      Recipient:{' '}
                      <strong className="text-stone-800">{activeOrder.customer.fullName}</strong>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-stone-400" />
                      Destination:{' '}
                      <strong className="text-stone-800">{activeOrder.customer.city}</strong>
                    </span>
                  </div>
                </div>

                {/* Right: Courier Tracking ID + Copy Button */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-[#FCFAF7] border border-stone-200 p-3.5 sm:px-4 rounded-xs shrink-0">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block">
                      Courier AWB Tracking Number
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-[#B91C1C]">
                      {activeOrder.trackingNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-2 sm:pt-0 sm:border-l sm:border-stone-200 sm:pl-3">
                    <button
                      type="button"
                      onClick={() => advanceOrderStatusDemo(activeOrder.id)}
                      className="px-2.5 py-1.5 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-[11px] font-medium rounded-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Advance order to next milestone to trigger real-time toast alert"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
                      <span className="hidden sm:inline">Simulate Courier Ping</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeOrder.trackingNumber, 'Tracking Number')}
                      className="p-2 text-stone-600 hover:text-[#B91C1C] hover:bg-stone-100 rounded-xs transition-colors cursor-pointer"
                      title="Copy Tracking Number"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => executeSearch(activeOrder.id)}
                      className="p-2 text-stone-600 hover:text-[#B91C1C] hover:bg-stone-100 rounded-xs transition-colors cursor-pointer"
                      title="Refresh real-time telemetry"
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>

              {/* Status Headline Banner */}
              {(() => {
                const meta = getOrderStatusMeta(activeOrder.status);
                return (
                  <div className="pt-4 pb-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="font-serif text-lg text-stone-900 font-medium">
                          {meta.title}
                        </h3>
                        <p className="text-xs text-stone-600 font-sans mt-0.5 leading-relaxed">
                          {meta.description}
                        </p>
                      </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* View Automated Receipt Email button if available */}
                      {(() => {
                        const relatedEmail = simulatedEmails.find(
                          (e) => e.orderId === activeOrder.id && e.status === activeOrder.status
                        ) || (activeOrder.status === 'Shipped' || activeOrder.status === 'Delivered'
                          ? {
                              id: `fallback-email-${activeOrder.id}`,
                              orderId: activeOrder.id,
                              recipientEmail: activeOrder.customer.email || 'customer@example.com',
                              recipientName: activeOrder.customer.fullName || 'Valued Customer',
                              status: activeOrder.status as 'Shipped' | 'Delivered',
                              subject:
                                activeOrder.status === 'Shipped'
                                  ? `Your ROSHI’S Order #${activeOrder.id} Has Shipped! (${activeOrder.trackingNumber})`
                                  : `Delivered: Your ROSHI’S Order #${activeOrder.id} Receipt & Summary`,
                              sentAt: new Date().toISOString(),
                              trackingNumber: activeOrder.trackingNumber,
                              carrierName: activeOrder.trackingNumber.startsWith('LEP') ? 'Leopard Courier' : 'TCS Express',
                              orderSummary: {
                                items: activeOrder.items,
                                subtotal: activeOrder.subtotal,
                                shippingFee: activeOrder.shippingFee,
                                discount: activeOrder.discount,
                                total: activeOrder.total,
                                paymentMethod: activeOrder.paymentMethod,
                                shippingAddress: activeOrder.customer,
                              },
                            }
                          : null);

                        if (relatedEmail) {
                          return (
                            <button
                              type="button"
                              onClick={() => setActiveSimulatedEmail(relatedEmail)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-[#C9AA72]/20 hover:border-[#C9AA72] text-stone-800 border border-stone-300 text-xs font-semibold rounded-xs transition-colors cursor-pointer shadow-2xs"
                              title="View automated customer email receipt dispatched for this status"
                            >
                              <Mail className="w-3.5 h-3.5 text-[#B91C1C]" />
                              <span>View Receipt Email</span>
                            </button>
                          );
                        }
                        return null;
                      })()}

                      {/* Quick Cancellation Action Link when Order is in Processing */}
                      {activeOrder.status === 'Processing' && (
                        <button
                          type="button"
                          onClick={() => setCancelModalOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-[#B91C1C] border border-red-200 text-xs font-semibold rounded-xs transition-colors cursor-pointer"
                          title="Request cancellation for this processing order"
                        >
                          <Ban className="w-3.5 h-3.5 text-[#B91C1C]" />
                          <span>Request Cancellation</span>
                        </button>
                      )}

                      {/* Return / Exchange Status Badge or Trigger */}
                      {activeOrder.returnRequest ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReturnSuccessRma(activeOrder.returnRequest!.rmaCode);
                            setReturnModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold rounded-xs transition-colors cursor-pointer"
                          title="View submitted Return & Exchange details"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#B91C1C]" />
                          <span>Return Request: {activeOrder.returnRequest.status} ({activeOrder.returnRequest.rmaCode})</span>
                        </button>
                      ) : (activeOrder.status === 'Delivered' || activeOrder.status === 'Shipped') ? (
                        <button
                          type="button"
                          onClick={() => openReturnModalForOrder(activeOrder)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-[#211C1D] border border-stone-300 text-xs font-semibold rounded-xs transition-colors cursor-pointer"
                          title="Initiate self-service return or exchange for items in this order"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-[#B91C1C]" />
                          <span>Initiate Return / Exchange</span>
                        </button>
                      ) : null}
                    </div>
                    </div>
                  </div>
                );
              })()}

              {/* Visual Multi-Step Progression Tracker */}
              <div className="mt-8 pt-6 border-t border-stone-100">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-[#B91C1C]" />
                    Visual Stage Progression Tracker
                  </span>
                  <span className="text-xs font-mono text-stone-500">
                    Step {Math.max(1, getStatusIndex(activeOrder.status) + 1)} of {STATUS_STEPS.length}
                  </span>
                </div>

                {activeOrder.status === 'Cancelled' ? (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xs flex items-center gap-3 text-red-800 text-xs">
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                    <div>
                      <p className="font-semibold">This order was cancelled</p>
                      <p className="text-red-600 text-[11px] mt-0.5">
                        Please contact our atelier customer concierge if you need to place a replacement order or check your refund.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="relative pt-2 pb-2">
                    {/* Connecting Progress Line (Desktop) */}
                    <div className="hidden sm:block absolute top-[28px] left-[5%] right-[5%] h-1 bg-stone-200 z-0">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-700 ease-out"
                        style={{
                          width: `${Math.min(
                            100,
                            (getStatusIndex(activeOrder.status) / (STATUS_STEPS.length - 1)) * 100
                          )}%`,
                        }}
                      />
                    </div>

                    {/* Nodes */}
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 sm:gap-2 relative z-10">
                      {STATUS_STEPS.map((step, idx) => {
                        const currentIdx = getStatusIndex(activeOrder.status);
                        const isCompleted = currentIdx > idx;
                        const isCurrent = currentIdx === idx;
                        const detail = STEP_DETAILS[step];

                        return (
                          <div
                            key={step}
                            className={`flex flex-col items-center p-3 sm:p-2 text-center border sm:border-transparent rounded-xs sm:rounded-none transition-all ${
                              isCurrent
                                ? 'bg-red-50/60 sm:bg-transparent border-[#B91C1C]/40'
                                : isCompleted
                                ? 'bg-emerald-50/40 sm:bg-transparent border-emerald-200/50'
                                : 'bg-stone-50/40 sm:bg-transparent border-stone-200 opacity-60'
                            }`}
                          >
                            {/* Node Icon Circle */}
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all shadow-xs ${
                                isCurrent
                                  ? 'bg-[#B91C1C] text-white border-[#B91C1C] ring-4 ring-red-100 scale-105'
                                  : isCompleted
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-white text-stone-400 border-stone-300'
                              }`}
                            >
                              {isCompleted ? (
                                <Check className="w-4 h-4 stroke-[2.5]" />
                              ) : (
                                detail.icon
                              )}
                            </div>

                            {/* Label */}
                            <div className="mt-2 text-center w-full">
                              <span
                                className={`block text-[11px] uppercase tracking-wider leading-tight ${
                                  isCurrent
                                    ? 'font-bold text-[#B91C1C]'
                                    : isCompleted
                                    ? 'font-semibold text-emerald-800'
                                    : 'font-medium text-stone-500'
                                }`}
                              >
                                {step}
                              </span>
                              <span
                                className={`block text-[9px] mt-0.5 leading-snug line-clamp-2 ${
                                  isCurrent
                                    ? 'text-[#B91C1C] font-medium'
                                    : isCompleted
                                    ? 'text-emerald-700'
                                    : 'text-stone-400'
                                }`}
                              >
                                {detail.hint}
                              </span>
                            </div>

                            {/* Status Tag */}
                            {isCurrent && (
                              <span className="inline-block mt-2 px-2 py-0.5 bg-[#B91C1C] text-white text-[9px] font-semibold uppercase tracking-wider rounded-full shadow-xs animate-pulse">
                                Live Active
                              </span>
                            )}
                            {isCompleted && (
                              <span className="inline-flex items-center gap-0.5 mt-2 px-1.5 py-0.5 text-emerald-700 bg-emerald-100 text-[8px] font-semibold uppercase tracking-wide rounded-full">
                                <Check className="w-2.5 h-2.5" /> Completed
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* Middle Grid: Detailed Courier Telemetry & Event Audit Trail */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column (7 cols): Event Log History & Carrier Logistics */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* Chronological Event History */}
                <div className="bg-white border border-[#211C1D]/10 p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-4">
                    <h3 className="font-serif text-base text-[#211C1D] font-semibold uppercase tracking-wider flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#B91C1C]" />
                      Real-Time Milestone Audit Log
                    </h3>
                    <span className="text-[11px] text-stone-400 font-mono">
                      {activeOrder.statusHistory?.length || 0} Events Logged
                    </span>
                  </div>

                  {activeOrder.statusHistory && activeOrder.statusHistory.length > 0 ? (
                    <div className="space-y-4 relative before:absolute before:inset-0 before:left-3 before:w-0.5 before:bg-stone-200 pl-1">
                      {activeOrder.statusHistory.map((history, idx) => (
                        <div key={idx} className="relative flex items-start gap-4">
                          <div className="w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center shrink-0 z-10 shadow-xs ring-4 ring-white">
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          </div>
                          <div className="flex-1 bg-stone-50 border border-stone-200 p-3 rounded-xs text-xs">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-semibold text-stone-900 uppercase tracking-wide text-[11px]">
                                {history.status}
                              </span>
                              <span className="text-stone-400 font-mono text-[10px]">
                                {new Date(history.timestamp).toLocaleString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-stone-600 text-[11px] leading-relaxed">
                              {history.note || `Status milestone updated to ${history.status} in store database.`}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500 italic py-4">
                      Initial placement logged. Live tracking pings will update as courier scans the parcel.
                    </p>
                  )}
                </div>

                {/* Logistics Partner & Origin/Destination Card */}
                <div className="bg-white border border-[#211C1D]/10 p-6 shadow-xs">
                  <h3 className="font-serif text-base text-[#211C1D] font-semibold uppercase tracking-wider mb-4 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#C9AA72]" />
                    Courier Logistics & Route Details
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
                    <div className="p-3.5 bg-[#FCFAF7] border border-stone-200 rounded-xs">
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                        Dispatch Origin
                      </span>
                      <p className="font-semibold text-stone-900">ROSHI’S Flagship Atelier</p>
                      <p className="text-stone-500 text-[11px]">MM Alam Road, Gulberg III, Lahore</p>
                      <p className="text-emerald-700 text-[10px] font-medium mt-1">✓ Quality Sealed & Inspected</p>
                    </div>

                    <div className="p-3.5 bg-[#FCFAF7] border border-stone-200 rounded-xs">
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                        Delivery Destination
                      </span>
                      <p className="font-semibold text-stone-900">{activeOrder.customer.fullName}</p>
                      <p className="text-stone-500 text-[11px]">
                        {activeOrder.customer.city}, {activeOrder.customer.province}
                      </p>
                      <p className="text-stone-500 text-[11px] font-mono">{activeOrder.customer.phone}</p>
                    </div>

                    <div className="p-3.5 bg-[#FCFAF7] border border-stone-200 rounded-xs">
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                        Courier Partner
                      </span>
                      <p className="font-semibold text-stone-900">TCS Express Logistics / Leopard</p>
                      <p className="text-stone-500 text-[11px]">Overnight Priority Air Express</p>
                    </div>

                    <div className="p-3.5 bg-[#FCFAF7] border border-stone-200 rounded-xs">
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                        Estimated Delivery Window
                      </span>
                      <p className="font-semibold text-stone-900">2 - 4 Business Days</p>
                      <p className="text-stone-500 text-[11px]">Standard nationwide door-to-door</p>
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Column (5 cols): Package Items, Financial Summary & Quick Actions */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* Items in Package */}
                <div className="bg-white border border-[#211C1D]/10 p-6 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100 mb-3">
                    <h3 className="font-serif text-base text-[#211C1D] font-semibold uppercase tracking-wider flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#B91C1C]" />
                      Garments In Parcel
                    </h3>
                    <span className="text-xs font-mono text-stone-500">
                      {activeOrder.items.reduce((s, i) => s + i.quantity, 0)} Pcs
                    </span>
                  </div>

                  <div className="divide-y divide-stone-100">
                    {activeOrder.items.map((item, i) => (
                      <div key={i} className="py-3 flex items-start gap-3 text-xs">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-14 h-16 object-cover border border-stone-200 rounded-xs shrink-0 bg-stone-100"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-stone-900 truncate">{item.name}</h4>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 mt-1">
                            <span>Size: <strong className="text-stone-700">{item.size}</strong></span>
                            <span>•</span>
                            <span>Color: <strong className="text-stone-700">{item.color}</strong></span>
                            <span>•</span>
                            <span>Qty: <strong className="text-stone-700">{item.quantity}</strong></span>
                          </div>

                          {/* Bespoke measurements indicator if customized order */}
                          {item.customizedMeasurements && (
                            <div className="mt-2">
                              <button
                                type="button"
                                onClick={() => setShowMeasurements(!showMeasurements)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded-xs text-[10px] font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
                              >
                                <Scissors className="w-3 h-3 text-amber-700" />
                                <span>Custom Tailored Measurements Attached</span>
                                {showMeasurements ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>

                              {showMeasurements && (
                                <div className="mt-2 p-2.5 bg-stone-50 border border-stone-200 rounded-xs text-[10px] text-stone-700 space-y-1 animate-in fade-in duration-200">
                                  <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono">
                                    {item.customizedMeasurements.shirtKurtaLength && (
                                      <div>Kurta Length: {item.customizedMeasurements.shirtKurtaLength}&quot;</div>
                                    )}
                                    {item.customizedMeasurements.bustChest && (
                                      <div>Chest: {item.customizedMeasurements.bustChest}&quot;</div>
                                    )}
                                    {item.customizedMeasurements.waist && (
                                      <div>Waist: {item.customizedMeasurements.waist}&quot;</div>
                                    )}
                                    {item.customizedMeasurements.hip && (
                                      <div>Hip: {item.customizedMeasurements.hip}&quot;</div>
                                    )}
                                    {item.customizedMeasurements.shoulder && (
                                      <div>Shoulder: {item.customizedMeasurements.shoulder}&quot;</div>
                                    )}
                                    {item.customizedMeasurements.sleeveLength && (
                                      <div>Sleeve: {item.customizedMeasurements.sleeveLength}&quot;</div>
                                    )}
                                  </div>
                                  {item.customizedMeasurements.specialInstructions && (
                                    <div className="pt-1 text-[10px] text-stone-500 italic">
                                      Note: {item.customizedMeasurements.specialInstructions}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Delivered Item Review & Return Options */}
                          {(activeOrder.status === 'Delivered' || activeOrder.status === 'Shipped') && (
                            <div className="mt-2.5 pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                              {activeOrder.status === 'Delivered' && (
                                <>
                                  {(() => {
                                    const rev = getItemReview(activeOrder.id, item.productId);
                                    if (rev) {
                                      return (
                                        <div className="flex items-center gap-2">
                                          <div className="flex items-center text-amber-500">
                                            {[...Array(5)].map((_, idx) => (
                                              <Star
                                                key={idx}
                                                className={`w-3 h-3 ${idx < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
                                              />
                                            ))}
                                          </div>
                                          <span className="text-[10px] text-stone-600 font-medium truncate max-w-[140px]">
                                            &quot;{rev.reviewText}&quot;
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => setReviewModalState({ isOpen: true, order: activeOrder, item })}
                                            className="text-[10px] text-[#B91C1C] hover:underline font-semibold cursor-pointer shrink-0"
                                          >
                                            Edit Review
                                          </button>
                                        </div>
                                      );
                                    }
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => setReviewModalState({ isOpen: true, order: activeOrder, item })}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] border border-[#FDE68A] rounded-xs text-[10px] font-semibold transition-colors cursor-pointer"
                                      >
                                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                        <span>Rate & Review Garment (+25 pts)</span>
                                      </button>
                                    );
                                  })()}
                                </>
                              )}

                              {/* Self-service Return or Exchange trigger for this item */}
                              {activeOrder.returnRequest?.items.some((ri) => ri.productId === item.productId) ? (
                                <span className="inline-flex items-center gap-1 text-[10px] bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded font-mono font-semibold">
                                  <RotateCcw className="w-2.5 h-2.5 text-[#B91C1C]" />
                                  <span>{activeOrder.returnRequest.items.find((ri) => ri.productId === item.productId)?.actionType === 'exchange' ? 'Exchange Filed' : 'Return Filed'}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openReturnModalForOrder(activeOrder, item)}
                                  className="inline-flex items-center gap-1 text-[10px] text-stone-600 hover:text-[#B91C1C] hover:underline font-semibold cursor-pointer ml-auto"
                                >
                                  <RotateCcw className="w-3 h-3 text-[#B91C1C]" />
                                  <span>Return or Exchange</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-mono text-xs font-semibold text-stone-900">
                            PKR {(item.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Financial Breakdown */}
                  <div className="border-t border-stone-200 pt-3.5 mt-2 space-y-1.5 text-xs">
                    <div className="flex justify-between text-stone-500">
                      <span>Subtotal</span>
                      <span className="font-mono">PKR {activeOrder.subtotal.toLocaleString()}</span>
                    </div>
                    {activeOrder.discount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Discount Applied</span>
                        <span className="font-mono">- PKR {activeOrder.discount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-stone-500">
                      <span>Shipping Fee</span>
                      <span className="font-mono">
                        {activeOrder.shippingFee === 0 ? 'FREE' : `PKR ${activeOrder.shippingFee.toLocaleString()}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold text-stone-900 pt-2 border-t border-stone-100">
                      <span>Total Amount</span>
                      <span className="font-mono text-[#B91C1C]">
                        PKR {activeOrder.total.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] pt-1 text-stone-500">
                      <span>Payment Method</span>
                      <span className="font-medium text-stone-800 uppercase">
                        {activeOrder.paymentMethod === 'cod'
                          ? 'Cash on Delivery (COD)'
                          : activeOrder.paymentMethod === 'bank_transfer'
                          ? 'Direct Bank Transfer'
                          : 'Online Card'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Processing Order Cancellation Request Card */}
                {activeOrder.status === 'Processing' && (
                  <div className="bg-white border-2 border-red-100 p-5 shadow-xs rounded-xs">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-red-50 border border-red-200 text-[#B91C1C] flex items-center justify-center shrink-0">
                        <Ban className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold">
                            Order Cancellation Option
                          </span>
                          <span className="text-[10px] bg-red-100 text-red-800 px-1.5 py-0.2 rounded-xs font-mono font-bold">
                            Processing State
                          </span>
                        </div>
                        <h4 className="font-serif text-base font-semibold text-[#211C1D] mt-0.5">
                          Change of Mind?
                        </h4>
                        <p className="text-xs text-stone-600 font-sans mt-1 leading-relaxed">
                          Because this order is currently in master tailoring and has not yet been handed over to the courier, you can request an instant cancellation.
                        </p>
                        <button
                          type="button"
                          onClick={() => setCancelModalOpen(true)}
                          className="mt-3 w-full py-2.5 px-4 bg-white hover:bg-red-50 border border-[#B91C1C] text-[#B91C1C] hover:text-[#7F1D1D] text-xs font-semibold uppercase tracking-wider rounded-xs transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Request Order Cancellation</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Cancelled State Notice Card */}
                {activeOrder.status === 'Cancelled' && (
                  <div className="bg-red-50/60 border border-red-200 p-5 rounded-xs text-xs space-y-2">
                    <div className="flex items-center gap-2 text-red-900 font-semibold">
                      <AlertCircle className="w-4 h-4 text-red-600" />
                      <span>Order Cancelled & Production Halted</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-[11px]">
                      This order was updated to Cancelled. Tailoring and courier dispatch have been stopped. Any payment will be reconciled by our concierge team.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('shop')}
                      className="text-[#B91C1C] font-semibold hover:underline block pt-1 cursor-pointer text-xs"
                    >
                      Browse New Ready-to-Wear Ensembles →
                    </button>
                  </div>
                )}

                {/* Delivered State Reviews Card */}
                {activeOrder.status === 'Delivered' && (
                  <div className="bg-gradient-to-br from-[#FEF3C7]/40 to-[#FFFBEB] border border-[#FDE68A] p-5 rounded-xs text-xs space-y-2.5 shadow-xs">
                    <div className="flex items-center gap-2 text-[#92400E] font-semibold">
                      <Star className="w-4 h-4 fill-[#D97706] text-[#D97706]" />
                      <span>Order Delivered — Leave Item Reviews</span>
                    </div>
                    <p className="text-stone-700 leading-relaxed text-[11px]">
                      Your order has safely reached its destination! Share your review and rating for each garment in this parcel to earn <strong className="text-[#B91C1C]">+25 Loyalty Points</strong> per item.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('account')}
                      className="w-full py-2.5 px-4 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs font-semibold uppercase tracking-wider rounded-xs transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>Rate & Review Garments in Account →</span>
                    </button>
                  </div>
                )}

                {/* Action Shortcuts & Concierge Assistance */}
                <div className="bg-[#211C1D] text-white p-6 shadow-xs space-y-4">
                  <span className="text-[10px] uppercase tracking-[0.25em] text-[#C9AA72] font-semibold block">
                    Customer Concierge
                  </span>
                  <h4 className="font-serif text-lg font-medium text-white">
                    Need Help With This Order?
                  </h4>
                  <p className="text-xs text-stone-300 leading-relaxed font-sans">
                    Our Lahore concierge team is available to confirm delivery addresses, change phone contact, or provide courier dispatch updates.
                  </p>

                  <div className="space-y-2.5 pt-1">
                    <a
                      href={getWhatsAppTrackingHref(activeOrder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors rounded-xs shadow-xs"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Inquire via WhatsApp (03087779147)</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => navigate('account')}
                      className="w-full py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white text-xs font-medium uppercase tracking-wider flex items-center justify-center gap-2 transition-colors border border-white/20 rounded-xs cursor-pointer"
                    >
                      <span>View in Full Order History</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#C9AA72]" />
                    </button>
                  </div>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* Not Found State */}
        {!isLoading && hasSearched && !activeOrder && (
          <div className="bg-white border border-stone-200 p-8 sm:p-12 text-center shadow-xs">
            <div className="w-14 h-14 rounded-full bg-red-50 border border-red-200 text-[#B91C1C] flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-7 h-7" />
            </div>

            <span className="text-xs uppercase tracking-[0.2em] text-[#B91C1C] font-semibold block mb-1">
              Order Not Found
            </span>
            <h2 className="font-serif text-2xl text-stone-900 font-medium mb-3">
              No Record Matching &ldquo;{searchedId}&rdquo;
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed mb-6 font-sans">
              We could not find an order matching this Order ID or Tracking Number in our database. Please check your confirmation SMS or email, or choose one of the available demo orders below.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleQuickChipSelect('ORD-9821')}
                className="py-2.5 px-5 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-medium hover:bg-[#7F1D1D] transition-colors rounded-xs"
              >
                Try Demo Order ORD-9821
              </button>
              <button
                type="button"
                onClick={() => navigate('account')}
                className="py-2.5 px-5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs uppercase tracking-wider font-medium transition-colors border border-stone-300 rounded-xs"
              >
                Go to Order History
              </button>
            </div>
          </div>
        )}

        {/* Initial Empty State (Before search) */}
        {!isLoading && !hasSearched && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-white border border-stone-200 p-6 shadow-xs">
              <div className="w-10 h-10 rounded-full bg-red-50 text-[#B91C1C] flex items-center justify-center mb-3">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-base font-semibold text-stone-900 mb-1">
                Nationwide 2-4 Day Delivery
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                Real-time express dispatch covering Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Peshawar, Multan, and all cities across Pakistan.
              </p>
            </div>

            <div className="bg-white border border-stone-200 p-6 shadow-xs">
              <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mb-3">
                <Scissors className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-base font-semibold text-stone-900 mb-1">
                Bespoke Tailoring Tracking
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                Follow your customized prêt ensembles from fabric grading, lace application, to final pressing and quality sealing.
              </p>
            </div>

            <div className="bg-white border border-stone-200 p-6 shadow-xs">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                <PhoneCall className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-base font-semibold text-stone-900 mb-1">
                SMS & Helpline Concierge
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed font-sans">
                Automated SMS alerts dispatched at courier handover. Official helpline support via WhatsApp at 03087779147.
              </p>
            </div>
          </div>
        )}

        {/* ORDER FAQ ACCORDION SECTION */}
        <section aria-labelledby="order-faq-title" className="mt-12 bg-white border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-6 py-6 sm:px-8 border-b border-stone-100 bg-[#FCFAF7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 text-[#B91C1C] flex items-center justify-center shrink-0 border border-red-100">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold block">
                  Support & Assistance
                </span>
                <h3 id="order-faq-title" className="font-serif text-xl font-medium text-stone-900">
                  Order & Shipping FAQ
                </h3>
              </div>
            </div>
            <p className="text-xs text-stone-500 max-w-sm font-sans">
              Answers to questions regarding shipping carriers, delivery timelines, and atelier dispatch schedules.
            </p>
          </div>

          <div className="divide-y divide-stone-100">
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIndices.includes(idx);
              return (
                <div key={idx} className="transition-colors hover:bg-stone-50/50">
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full text-left px-6 py-4 sm:px-8 flex items-center justify-between gap-4 cursor-pointer focus:outline-none focus-visible:bg-stone-50"
                    aria-expanded={isOpen}
                  >
                    <div className="flex items-start sm:items-center gap-3">
                      <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-xs bg-stone-100 text-stone-600 shrink-0 border border-stone-200/60 mt-0.5 sm:mt-0">
                        {item.category}
                      </span>
                      <span className="text-sm font-medium text-stone-800 font-sans">
                        {item.q}
                      </span>
                    </div>
                    <div className="text-stone-400 shrink-0 ml-2">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#B91C1C]" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 sm:px-8 sm:pl-[7.5rem] pr-6 sm:pr-8 animate-in fade-in duration-200">
                      <p className="text-xs sm:text-[13px] text-stone-600 leading-relaxed font-sans border-l-2 border-[#B91C1C]/40 pl-3.5 py-0.5">
                        {item.a}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="px-6 py-4 sm:px-8 bg-stone-50 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-600 font-sans">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Need immediate assistance with a transit query?</span>
            </div>
            <a
              href="https://wa.me/923087779147"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] hover:text-[#7F1D1D] uppercase tracking-wider transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Dispatch Desk (0308-7779147)</span>
            </a>
          </div>
        </section>

        {/* Order Cancellation Confirmation Modal */}
        {cancelModalOpen && activeOrder && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div
              className="bg-white max-w-md w-full border border-stone-200 shadow-2xl rounded-xs p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-order-title"
            >
              <div className="flex items-start justify-between pb-4 border-b border-stone-100 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-[#B91C1C] shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold block">
                      Confirm Cancellation
                    </span>
                    <h3 id="cancel-order-title" className="font-serif text-lg font-semibold text-[#211C1D]">
                      Cancel Order #{activeOrder.id}?
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  className="text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-stone-600 font-sans leading-relaxed mb-4">
                Your order is currently in <strong className="text-stone-900 font-semibold">Processing</strong> status. Confirming cancellation will immediately halt atelier tailoring and update the order status to <strong className="text-[#B91C1C]">Cancelled</strong> in the database.
              </p>

              <form onSubmit={handleRequestCancellation} className="space-y-4">
                <div>
                  <label htmlFor="cancel-reason" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                    Reason for Cancellation:
                  </label>
                  <select
                    id="cancel-reason"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full text-xs p-2.5 bg-stone-50 border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] cursor-pointer"
                  >
                    <option value="Changed my mind">Changed my mind</option>
                    <option value="Need to change sizing or measurements">Need to change sizing or measurements</option>
                    <option value="Found an alternative ensemble">Found an alternative ensemble</option>
                    <option value="Delivery timeframe too long">Delivery timeframe too long</option>
                    <option value="Placed order by mistake">Placed order by mistake</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cancel-notes" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                    Additional Notes (Optional):
                  </label>
                  <textarea
                    id="cancel-notes"
                    rows={2}
                    value={cancelCustomNote}
                    onChange={(e) => setCancelCustomNote(e.target.value)}
                    placeholder="Tell our concierge team if there is anything we can do to help..."
                    className="w-full text-xs p-2.5 bg-stone-50 border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] placeholder:text-stone-400 font-sans"
                  />
                </div>

                {activeOrder.paymentMethod !== 'cod' && (
                  <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded-xs">
                    <strong>Refund Notice:</strong> Because this order was paid via {activeOrder.paymentMethod === 'card' ? 'Online Card' : 'Direct Bank Transfer'}, your payment will be reconciled and queued for refund.
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => setCancelModalOpen(false)}
                    disabled={isSubmittingCancel}
                    className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:bg-stone-100 border border-stone-300 rounded-xs transition-colors cursor-pointer"
                  >
                    Keep Order
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingCancel}
                    className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {isSubmittingCancel ? (
                      <>
                        <RotateCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Cancelling...</span>
                      </>
                    ) : (
                      <span>Confirm Cancellation</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Self-Service Order Return & Exchange Modal */}
        {returnModalOpen && activeOrder && (
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div
              className="bg-white max-w-xl w-full border border-stone-200 shadow-2xl rounded-xs p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 text-left my-8"
              role="dialog"
              aria-modal="true"
              aria-labelledby="return-modal-title"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between pb-4 border-b border-stone-100 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#B91C1C]/10 border border-[#B91C1C]/30 flex items-center justify-center text-[#B91C1C] shrink-0">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold block">
                      Self-Service Portal
                    </span>
                    <h3 id="return-modal-title" className="font-serif text-lg font-semibold text-[#211C1D]">
                      {returnSuccessRma || activeOrder.returnRequest
                        ? `Return & Exchange Status`
                        : `Initiate Return or Exchange (Order #${activeOrder.id})`}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReturnModalOpen(false)}
                  className="text-stone-400 hover:text-stone-700 p-1 cursor-pointer transition-colors"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {returnSuccessRma || activeOrder.returnRequest ? (
                /* Success & Existing Request Tracking Card */
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xs text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    </div>
                    <h4 className="font-serif text-base font-semibold text-emerald-950">
                      Request Filed &amp; Logged with Atelier
                    </h4>
                    <p className="text-xs text-emerald-800 font-sans">
                      Your return tracking RMA code is:
                    </p>
                    <div className="inline-block px-4 py-1.5 bg-white border border-emerald-300 font-mono text-sm font-bold text-emerald-900 rounded-xs shadow-2xs">
                      {returnSuccessRma || activeOrder.returnRequest?.rmaCode}
                    </div>
                  </div>

                  <div className="p-3 bg-stone-50 border border-stone-200 rounded-xs text-xs space-y-2">
                    <div className="flex justify-between text-stone-600">
                      <span>Status:</span>
                      <strong className="text-amber-800 font-semibold uppercase">
                        {activeOrder.returnRequest?.status || 'Under Review'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Recipient:</span>
                      <span className="text-stone-900 font-medium">
                        {activeOrder.customer.fullName} ({activeOrder.customer.phone})
                      </span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>Pickup Method:</span>
                      <span className="text-stone-900 font-medium">
                        {activeOrder.returnRequest?.preferredPickupMethod === 'atelier_dropoff'
                          ? 'Drop-off at ROSHI’S Lahore Atelier'
                          : 'Doorstep Courier Pickup (TCS / Leopard)'}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-stone-600 font-sans leading-relaxed space-y-2">
                    <p>
                      <strong>What happens next?</strong> Our concierge will verify your garment selections. If an exchange was requested, your replacement size will be prepared immediately in our dispatch queue. For returns, refund reconciliation is processed to your original payment method.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setReturnModalOpen(false)}
                      className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#211C1D] text-white rounded-xs hover:bg-black transition-colors cursor-pointer"
                    >
                      Close Portal
                    </button>
                  </div>
                </div>
              ) : (
                /* Interactive Form: Select Items & Details */
                <form onSubmit={handleReturnSubmit} className="space-y-4">
                  <p className="text-xs text-stone-600 font-sans leading-relaxed">
                    Select the garment(s) from this order you wish to return or exchange. Unworn pieces with original atelier tags are eligible within 7 days of delivery.
                  </p>

                  {/* Items Selection List */}
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider">
                      Select Item(s) to Return or Exchange:
                    </label>

                    {activeOrder.items.map((item) => {
                      const itemState = selectedReturnItems[item.productId] || {
                        selected: false,
                        actionType: 'exchange',
                        reason: 'Size / fit did not suit',
                        exchangeSize: 'M',
                      };

                      return (
                        <div
                          key={item.productId}
                          className={`p-3 border rounded-xs transition-colors ${
                            itemState.selected
                              ? 'bg-amber-50/50 border-[#C9AA72]'
                              : 'bg-stone-50 border-stone-200 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              id={`item-check-${item.productId}`}
                              checked={itemState.selected}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setSelectedReturnItems((prev) => ({
                                  ...prev,
                                  [item.productId]: {
                                    ...itemState,
                                    selected: checked,
                                  },
                                }));
                              }}
                              className="w-4 h-4 text-[#B91C1C] rounded border-stone-300 focus:ring-[#B91C1C] cursor-pointer"
                            />
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-10 h-12 object-cover rounded-xs border border-stone-200 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <label
                                htmlFor={`item-check-${item.productId}`}
                                className="font-serif text-xs font-semibold text-[#211C1D] block cursor-pointer truncate"
                              >
                                {item.name}
                              </label>
                              <span className="text-[11px] text-stone-500 font-sans">
                                Size: <strong>{item.size}</strong> &bull; Color: <strong>{item.color}</strong> &bull; Qty: <strong>{item.quantity}</strong>
                              </span>
                            </div>
                            <span className="font-mono text-xs font-semibold text-stone-900 shrink-0">
                              PKR {(item.price * item.quantity).toLocaleString()}
                            </span>
                          </div>

                          {/* Options when item is checked */}
                          {itemState.selected && (
                            <div className="mt-3 pt-3 border-t border-amber-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3 pl-7">
                              <div>
                                <label className="block text-[10px] font-semibold text-stone-600 uppercase tracking-wider mb-1">
                                  Action:
                                </label>
                                <select
                                  value={itemState.actionType}
                                  onChange={(e) => {
                                    const actionType = e.target.value as 'return' | 'exchange';
                                    setSelectedReturnItems((prev) => ({
                                      ...prev,
                                      [item.productId]: {
                                        ...itemState,
                                        actionType,
                                      },
                                    }));
                                  }}
                                  className="w-full text-xs p-2 bg-white border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] cursor-pointer"
                                >
                                  <option value="exchange">Exchange for Different Size/Color</option>
                                  <option value="return">Return for Full Refund</option>
                                </select>
                              </div>

                              {itemState.actionType === 'exchange' ? (
                                <div>
                                  <label className="block text-[10px] font-semibold text-stone-600 uppercase tracking-wider mb-1">
                                    Desired Replacement Size:
                                  </label>
                                  <select
                                    value={itemState.exchangeSize || 'M'}
                                    onChange={(e) => {
                                      const sz = e.target.value;
                                      setSelectedReturnItems((prev) => ({
                                        ...prev,
                                        [item.productId]: {
                                          ...itemState,
                                          exchangeSize: sz,
                                        },
                                      }));
                                    }}
                                    className="w-full text-xs p-2 bg-white border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] cursor-pointer"
                                  >
                                    <option value="XS">Size XS</option>
                                    <option value="S">Size S</option>
                                    <option value="M">Size M</option>
                                    <option value="L">Size L</option>
                                    <option value="XL">Size XL</option>
                                    <option value="Customized">Custom Sizing</option>
                                  </select>
                                </div>
                              ) : (
                                <div>
                                  <label className="block text-[10px] font-semibold text-stone-600 uppercase tracking-wider mb-1">
                                    Reason for Return:
                                  </label>
                                  <select
                                    value={itemState.reason}
                                    onChange={(e) => {
                                      const rsn = e.target.value;
                                      setSelectedReturnItems((prev) => ({
                                        ...prev,
                                        [item.productId]: {
                                          ...itemState,
                                          reason: rsn,
                                        },
                                      }));
                                    }}
                                    className="w-full text-xs p-2 bg-white border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] cursor-pointer"
                                  >
                                    <option value="Size too small / fit too tight">Size too small / fit too tight</option>
                                    <option value="Size too large / fit too loose">Size too large / fit too loose</option>
                                    <option value="Fabric not as expected">Fabric not as expected</option>
                                    <option value="Defective stitching or craftsmanship">Defective stitching or craftsmanship</option>
                                    <option value="Received incorrect garment">Received incorrect garment</option>
                                    <option value="Changed mind">Changed mind</option>
                                  </select>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Pickup Preference */}
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Return / Exchange Fulfillment Method:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className={`p-2.5 border rounded-xs text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                        returnPickupMethod === 'courier_pickup' ? 'border-[#B91C1C] bg-red-50/50' : 'border-stone-200 bg-stone-50'
                      }`}>
                        <input
                          type="radio"
                          name="returnMethod"
                          checked={returnPickupMethod === 'courier_pickup'}
                          onChange={() => setReturnPickupMethod('courier_pickup')}
                          className="text-[#B91C1C] focus:ring-[#B91C1C]"
                        />
                        <span className="font-medium text-stone-900">Doorstep Courier Pickup (TCS)</span>
                      </label>

                      <label className={`p-2.5 border rounded-xs text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                        returnPickupMethod === 'atelier_dropoff' ? 'border-[#B91C1C] bg-red-50/50' : 'border-stone-200 bg-stone-50'
                      }`}>
                        <input
                          type="radio"
                          name="returnMethod"
                          checked={returnPickupMethod === 'atelier_dropoff'}
                          onChange={() => setReturnPickupMethod('atelier_dropoff')}
                          className="text-[#B91C1C] focus:ring-[#B91C1C]"
                        />
                        <span className="font-medium text-stone-900">Drop-off at Lahore Atelier</span>
                      </label>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label htmlFor="return-notes" className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-1.5">
                      Special Notes or Sizing Instructions (Optional):
                    </label>
                    <textarea
                      id="return-notes"
                      rows={2}
                      value={returnCustomerNotes}
                      onChange={(e) => setReturnCustomerNotes(e.target.value)}
                      placeholder="e.g. Please send the Medium size in Maroon instead, or notes on body fit..."
                      className="w-full text-xs p-2.5 bg-stone-50 border border-stone-300 rounded-xs text-stone-900 focus:outline-none focus:border-[#B91C1C] placeholder:text-stone-400 font-sans"
                    />
                  </div>

                  {/* Submit Actions */}
                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => setReturnModalOpen(false)}
                      disabled={isSubmittingReturn}
                      className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:bg-stone-100 border border-stone-300 rounded-xs transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingReturn}
                      className="px-5 py-2 text-xs font-semibold uppercase tracking-wider bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      {isSubmittingReturn ? (
                        <>
                          <RotateCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Filing Request...</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Submit Return Request</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Order Review Modal */}
        {reviewModalState.isOpen && reviewModalState.order && reviewModalState.item && (
          <OrderReviewModal
            isOpen={reviewModalState.isOpen}
            onClose={() => setReviewModalState({ isOpen: false, order: null, item: null })}
            order={reviewModalState.order}
            item={reviewModalState.item}
            existingReview={getItemReview(reviewModalState.order.id, reviewModalState.item.productId)}
          />
        )}

      </div>
    </div>
  );
};

function Spark1Icon() {
  return (
    <svg className="w-3 h-3 text-[#D97706]" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4L22 12l-7.6 2.6L12 22l-2.4-7.4L2 12l7.6-2.6z" />
    </svg>
  );
}
