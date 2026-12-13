import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Order, OrderItem, OrderStatus, Review } from '../../types';
import { OrderReviewModal } from './OrderReviewModal';
import { TrackMyOrderSection } from './TrackMyOrderSection';
import {
  Package,
  MapPin,
  Heart,
  User,
  Shield,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  Award,
  Sparkles,
  Gift,
  Copy,
  Check,
  ChevronRight,
  Star,
  Tag,
  Coins,
  Scissors,
  Box,
  AlertCircle,
  Filter,
  ChevronDown,
  MessageSquare,
  Mail,
} from 'lucide-react';

export const CustomerAccountView: React.FC = () => {
  const {
    orders,
    wishlist,
    toggleWishlist,
    products,
    reviews,
    navigate,
    loyaltyPoints,
    loyaltyTier,
    loyaltyLifetimePoints,
    loyaltyHistory,
    redeemLoyaltyPoints,
    showToast,
    advanceOrderStatusDemo,
    simulatedEmails,
    setActiveSimulatedEmail,
  } = useStore();

  const [activeTab, setActiveTab] = useState<'orders' | 'track' | 'loyalty' | 'reviews' | 'addresses' | 'wishlist' | 'security'>('orders');
  const [trackOrderId, setTrackOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(orders[0] || null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [orderSortBy, setOrderSortBy] = useState<'newest' | 'oldest' | 'amount-high' | 'amount-low'>('newest');
  const [customPointsToRedeem, setCustomPointsToRedeem] = useState<number>(100);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [redeemedCoupon, setRedeemedCoupon] = useState<{ code: string; discount: number; points: number } | null>(null);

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

  // Helper: Find review by order ID and product ID
  const getItemReview = (orderId: string, productId: string): Review | undefined => {
    return reviews.find(
      (r) => r.orderId === orderId && r.productId === productId
    );
  };

  // Delivered orders & items metrics for reviews
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered');
  const deliveredItemsWithOrders = deliveredOrders.flatMap((order) =>
    order.items.map((item) => ({ order, item }))
  );
  const itemsAwaitingReview = deliveredItemsWithOrders.filter(
    ({ order, item }) => !getItemReview(order.id, item.productId)
  );
  const customerSubmittedReviews = reviews.filter((r) =>
    r.orderId ? orders.some((o) => o.id === r.orderId) : r.firstName.toLowerCase() === 'sana farhan'
  );

  const handleRedeem = (points: number) => {
    const res = redeemLoyaltyPoints(points);
    if (res.success && res.couponCode) {
      setRedeemedCoupon({
        code: res.couponCode,
        discount: points * 5,
        points,
      });
    }
  };

  const handleCopyVoucher = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`Voucher ${code} copied to clipboard!`, 'success');
    setTimeout(() => setCopiedCode(null), 3000);
  };

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  // Available status filter options for dropdown
  const STATUS_FILTER_OPTIONS: { label: string; value: OrderStatus | 'all' }[] = [
    { label: 'All Orders', value: 'all' },
    { label: 'Processing', value: 'Processing' },
    { label: 'Shipped', value: 'Shipped' },
    { label: 'Delivered', value: 'Delivered' },
    { label: 'Packed', value: 'Packed' },
    { label: 'Confirmed', value: 'Confirmed' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Cancelled', value: 'Cancelled' },
  ];

  const getOrderCountByStatus = (status: OrderStatus | 'all') => {
    if (status === 'all') return orders.length;
    return orders.filter((o) => o.status === status).length;
  };

  // Filter & sort orders
  const filteredOrders = orders
    .filter((o) => {
      if (orderStatusFilter === 'all') return true;
      return o.status === orderStatusFilter;
    })
    .sort((a, b) => {
      if (orderSortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (orderSortBy === 'amount-high') {
        return b.total - a.total;
      }
      if (orderSortBy === 'amount-low') {
        return a.total - b.total;
      }
      // default 'newest'
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  // Step indexes for tracking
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
      hint: 'Payment received & logged',
    },
    Confirmed: {
      label: 'Confirmed',
      icon: <Check className="w-4 h-4" />,
      hint: 'Verified by atelier team',
    },
    Processing: {
      label: 'In Tailoring',
      icon: <Scissors className="w-4 h-4" />,
      hint: 'Pattern cutting & stitching',
    },
    Packed: {
      label: 'Quality Boxed',
      icon: <Box className="w-4 h-4" />,
      hint: 'Inspected & gift packaged',
    },
    Shipped: {
      label: 'On the Way',
      icon: <Truck className="w-4 h-4" />,
      hint: 'Handed to courier',
    },
    Delivered: {
      label: 'Delivered',
      icon: <CheckCircle2 className="w-4 h-4" />,
      hint: 'Delivered to recipient',
    },
    Cancelled: {
      label: 'Cancelled',
      icon: <AlertCircle className="w-4 h-4" />,
      hint: 'Order was voided',
    },
    Returned: {
      label: 'Returned',
      icon: <AlertCircle className="w-4 h-4" />,
      hint: 'Item return initiated',
    },
    Refunded: {
      label: 'Refunded',
      icon: <Coins className="w-4 h-4" />,
      hint: 'Payment refunded to client',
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
          icon: <Clock className="w-3 h-3 text-indigo-600" />,
          description: 'In Production: Master cutting, bespoke stitching & hand finishing',
        };
      case 'Shipped':
        return {
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: <Truck className="w-3 h-3 text-amber-600" />,
          description: 'Dispatched: In transit with courier logistics to your delivery address',
        };
      case 'Delivered':
        return {
          badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          icon: <CheckCircle2 className="w-3 h-3 text-emerald-600" />,
          description: 'Delivered: Package successfully handed over to client',
        };
      case 'Packed':
        return {
          badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: <Package className="w-3 h-3 text-blue-600" />,
          description: 'Packaged: Quality inspection complete and boxed in Roshi signature packaging',
        };
      case 'Confirmed':
        return {
          badgeClass: 'bg-stone-100 text-stone-800 border-stone-200',
          icon: <Check className="w-3 h-3 text-stone-600" />,
          description: 'Confirmed: Order verified and queued for tailoring atelier',
        };
      case 'Cancelled':
        return {
          badgeClass: 'bg-red-50 text-red-700 border-red-200',
          icon: <Shield className="w-3 h-3 text-red-600" />,
          description: 'Cancelled: Order was cancelled',
        };
      default:
        return {
          badgeClass: 'bg-stone-50 text-stone-700 border-stone-200',
          icon: <Clock className="w-3 h-3 text-stone-500" />,
          description: 'Order placed and awaiting verification',
        };
    }
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header with Integrated Loyalty Rewards Balance Cockpit */}
        <div className="pb-8 border-b border-[#211C1D]/10 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            
            {/* Left: Brand Identity & Welcome */}
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold">
                  ROSHI’S Client Suite
                </span>
                <span className="text-stone-300">·</span>
                <span className="px-2 py-0.5 bg-[#F5EFE6] border border-[#C9AA72]/60 text-[10px] text-[#B91C1C] font-medium tracking-wide">
                  Verified Client
                </span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium tracking-tight">
                Customer Account
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mt-1">
                <span>
                  Welcome back, <span className="font-semibold text-stone-800">Sana Farhan</span>. Review your orders & rewards.
                </span>
                <span className="text-stone-300">·</span>
                <button
                  type="button"
                  onClick={() => navigate('order-tracking')}
                  className="inline-flex items-center gap-1.5 text-[#B91C1C] hover:text-[#7F1D1D] font-medium underline underline-offset-2 transition-colors cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Track Your Order →</span>
                </button>
              </div>
            </div>

            {/* Right: Actions Cockpit (Track Your Order + Integrated Loyalty Rewards Balance Widget) */}
            <div className="flex flex-col sm:flex-row sm:items-stretch lg:items-center gap-3">
              
              {/* Prominent Track Your Order Link Button */}
              <button
                type="button"
                onClick={() => {
                  setTrackOrderId(orders[0]?.id || null);
                  setActiveTab('track');
                }}
                className={`group relative overflow-hidden border p-4 sm:px-5 sm:py-3.5 rounded-xs transition-all shadow-xs hover:shadow-md cursor-pointer flex items-center justify-between gap-4 text-left ${
                  activeTab === 'track'
                    ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                    : 'bg-white hover:bg-[#B91C1C] border-[#211C1D]/15 hover:border-[#B91C1C] text-[#211C1D] hover:text-white'
                }`}
                title="Input an order ID to view current status (Processing, Shipped, Delivered)"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-red-50 group-hover:bg-white/20 border border-[#B91C1C]/20 group-hover:border-white/30 flex items-center justify-center text-[#B91C1C] group-hover:text-white transition-all shrink-0">
                    <Truck className="w-5 h-5 text-[#B91C1C] group-hover:text-white" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-widest font-semibold text-stone-500 group-hover:text-white/80">
                        Live Logistics
                      </span>
                      <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 group-hover:bg-white/20 group-hover:text-white text-[9px] font-mono font-bold uppercase rounded-xs">
                        ● Real-Time
                      </span>
                    </div>
                    <span className="block font-serif text-base sm:text-lg font-semibold tracking-tight text-[#211C1D] group-hover:text-white mt-0.5">
                      Track Your Order
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-medium text-[#B91C1C] group-hover:text-white transition-colors shrink-0 pl-3 border-l border-stone-200 group-hover:border-white/20">
                  <span className="hidden sm:inline">Track Now</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>

              {/* Integrated Loyalty Points & Rewards Balance Widget */}
              <button
                type="button"
                onClick={() => setActiveTab('loyalty')}
                className={`text-left group relative overflow-hidden rounded-xs p-4 sm:px-5 sm:py-3.5 border transition-all shadow-sm hover:shadow-md cursor-pointer ${
                  activeTab === 'loyalty'
                    ? 'bg-[#1C191A] text-white border-[#C9AA72] ring-1 ring-[#C9AA72]/50'
                    : 'bg-[#211C1D] text-white border-[#C9AA72]/60 hover:border-[#C9AA72]'
                }`}
                title="View ROSHI Loyalty Privilèges & redeem your points"
              >
                {/* Subtle gold glow background accent */}
                <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-[#C9AA72]/15 blur-xl pointer-events-none group-hover:bg-[#C9AA72]/25 transition-all" />

                <div className="flex items-center justify-between gap-6 relative z-10">
                  {/* Left part of card: Icon + Rewards info */}
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-full bg-[#C9AA72]/20 border border-[#C9AA72]/60 flex items-center justify-center text-[#C9AA72] group-hover:scale-105 transition-transform shrink-0">
                      <Coins className="w-5 h-5 text-[#C9AA72]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-widest text-[#C9AA72] font-semibold">
                          Earned Rewards Balance
                        </span>
                        <span className="px-1.5 py-0.2 bg-[#C9AA72]/20 border border-[#C9AA72]/40 text-[#E5D5B8] text-[9px] font-mono font-bold uppercase rounded-xs">
                          ✦ {loyaltyTier}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-mono text-2xl font-bold text-white tracking-tight">
                          {loyaltyPoints.toLocaleString()}
                        </span>
                        <span className="text-xs text-stone-300 font-sans">Pts</span>
                        <span className="text-stone-500 text-xs">·</span>
                        <span className="text-xs font-mono font-medium text-[#E5D5B8] bg-white/10 px-2 py-0.5 rounded-xs">
                          PKR {(loyaltyPoints * 5).toLocaleString()} Credit
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right part: CTA / Action button */}
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#C9AA72] group-hover:text-white transition-colors shrink-0 pl-2 border-l border-white/10">
                    <span className="hidden sm:inline">
                      {activeTab === 'loyalty' ? 'Viewing Privilèges' : 'Redeem Points'}
                    </span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>

                {/* Mini Tier Progression Line in Header Card */}
                <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-stone-400 relative z-10">
                  <span>
                    {loyaltyTier === 'Platinum'
                      ? '✦ VIP Atelier Tier Max'
                      : loyaltyTier === 'Gold'
                      ? `${Math.max(0, 500 - loyaltyLifetimePoints)} pts to Platinum Privilège`
                      : `${Math.max(0, 250 - loyaltyLifetimePoints)} pts to Gold Member`}
                  </span>
                  <span className="text-stone-300 font-mono">
                    Lifetime: {loyaltyLifetimePoints.toLocaleString()} Pts
                  </span>
                </div>
              </button>
            </div>

          </div>
        </div>

        {/* 2-Column Layout: Sidebar Nav + Tab Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Navigation Sidebar (3 columns) */}
          <aside className="lg:col-span-3">
            <div className="bg-white border border-[#211C1D]/10 p-4 space-y-1">
              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'orders'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Package className="w-4 h-4" />
                  <span>My Orders</span>
                </div>
                <span className="font-mono text-[11px]">{orders.length}</span>
              </button>

              <button
                onClick={() => setActiveTab('track')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'track'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
                title="Input an order ID to view current status (Processing, Shipped, Delivered)"
              >
                <div className="flex items-center gap-2.5">
                  <Truck className="w-4 h-4" />
                  <span>Track My Order</span>
                </div>
                <span
                  className={`text-[9px] px-1.5 py-0.2 font-mono font-bold uppercase rounded-xs ${
                    activeTab === 'track'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#B91C1C]/10 text-[#B91C1C]'
                  }`}
                >
                  STATUS
                </span>
              </button>

              <button
                onClick={() => setActiveTab('loyalty')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'loyalty'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-[#C9AA72]" />
                  <span>Loyalty Points</span>
                </div>
                <span
                  className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                    activeTab === 'loyalty'
                      ? 'bg-white/20 text-white'
                      : 'bg-[#F5EFE6] text-[#B91C1C]'
                  }`}
                >
                  {loyaltyPoints} pts
                </span>
              </button>

              <button
                onClick={() => setActiveTab('reviews')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'reviews'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Star className="w-4 h-4 text-[#D97706]" />
                  <span>Order Reviews</span>
                </div>
                {itemsAwaitingReview.length > 0 ? (
                  <span
                    className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      activeTab === 'reviews'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]'
                    }`}
                  >
                    {itemsAwaitingReview.length} to review
                  </span>
                ) : (
                  <span
                    className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      activeTab === 'reviews'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F5EFE6] text-[#B91C1C]'
                    }`}
                  >
                    {customerSubmittedReviews.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('addresses')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'addresses'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4" />
                  <span>Saved Addresses</span>
                </div>
              </button>

              <button
                onClick={() => setActiveTab('wishlist')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'wishlist'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Heart className="w-4 h-4" />
                  <span>My Wishlist</span>
                </div>
                <span className="font-mono text-[11px]">{wishlist.length}</span>
              </button>

              <button
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors ${
                  activeTab === 'security'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-stone-700 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Shield className="w-4 h-4" />
                  <span>Security & Login</span>
                </div>
              </button>
            </div>
          </aside>

          {/* Main Tab Content (9 columns) */}
          <main className="lg:col-span-9">
            
            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#211C1D] font-medium">Order History & Tracking</h2>
                    <p className="text-xs text-stone-500 font-sans mt-0.5">
                      Track the live status of your purchases from atelier tailoring to doorstep delivery.
                    </p>
                  </div>

                  {/* Complementary Track My Order Quick Link */}
                  <div className="p-3 bg-[#F5EFE6] border border-[#C9AA72]/60 rounded-xs flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-[#B91C1C] shrink-0" />
                      <span className="text-stone-800">
                        Need to check a parcel by Order ID? <strong className="text-[#211C1D]">Track your order status</strong> (Processing, Shipped, Delivered) directly in your account.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('track')}
                      className="px-3 py-1.5 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-[11px] uppercase tracking-wider font-semibold rounded-xs transition-colors shrink-0 cursor-pointer"
                    >
                      Track My Order →
                    </button>
                  </div>
                  {/* Filter & Sort Controls */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Status Filter Dropdown */}
                    <div className="flex items-center gap-2">
                      <label htmlFor="order-status-filter" className="text-xs text-stone-600 font-medium flex items-center gap-1.5 shrink-0">
                        <Filter className="w-3.5 h-3.5 text-[#B91C1C]" />
                        <span>Filter by Status:</span>
                      </label>
                      <div className="relative">
                        <select
                          id="order-status-filter"
                          value={orderStatusFilter}
                          onChange={(e) => setOrderStatusFilter(e.target.value as OrderStatus | 'all')}
                          className="appearance-none bg-white border border-stone-300 text-[#211C1D] text-xs py-2 pl-3 pr-8 rounded-xs font-medium hover:border-[#211C1D] focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:border-[#B91C1C] transition-colors cursor-pointer shadow-xs"
                        >
                          {STATUS_FILTER_OPTIONS.map((opt) => {
                            const count = getOrderCountByStatus(opt.value);
                            return (
                              <option key={opt.value} value={opt.value}>
                                {opt.label} ({count})
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Sort Order Dropdown */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-500 font-medium shrink-0">Sort:</span>
                      <div className="relative">
                        <select
                          id="order-sort-by"
                          value={orderSortBy}
                          onChange={(e) => setOrderSortBy(e.target.value as any)}
                          className="appearance-none bg-white border border-stone-300 text-[#211C1D] text-xs py-2 pl-3 pr-8 rounded-xs font-medium hover:border-[#211C1D] focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:border-[#B91C1C] transition-colors cursor-pointer shadow-xs"
                        >
                          <option value="newest">Newest First</option>
                          <option value="oldest">Oldest First</option>
                          <option value="amount-high">Total: High to Low</option>
                          <option value="amount-low">Total: Low to High</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Quick Reset Filter Pill if active */}
                    {orderStatusFilter !== 'all' && (
                      <button
                        onClick={() => setOrderStatusFilter('all')}
                        className="px-2.5 py-1 text-[11px] text-[#B91C1C] hover:bg-red-50 border border-red-200 rounded-xs font-medium transition-colors"
                      >
                        Reset Filter
                      </button>
                    )}

                    {/* Interactive Real-Time Status Notification Trigger */}
                    <button
                      type="button"
                      onClick={() => advanceOrderStatusDemo()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs font-medium rounded-xs shadow-xs transition-colors cursor-pointer"
                      title="Advance order status (e.g. Processing to Shipped) to test the real-time toast alert"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
                      <span>Simulate Status Alert</span>
                    </button>
                  </div>
                </div>

                {filteredOrders.length === 0 ? (
                  <div className="p-12 text-center bg-white border border-stone-200">
                    <Package className="w-10 h-10 mx-auto text-stone-300 mb-3" />
                    <p className="text-sm font-medium text-stone-700 mb-1">No orders found with status "{orderStatusFilter}"</p>
                    <p className="text-xs text-stone-500 mb-4">View your complete order history or discover new seasonal arrivals.</p>
                    <div className="flex items-center justify-center gap-3">
                      {orderStatusFilter !== 'all' && (
                        <button
                          onClick={() => setOrderStatusFilter('all')}
                          className="px-4 py-2 border border-stone-300 text-stone-700 text-xs uppercase tracking-wider hover:border-stone-400"
                        >
                          Show All Orders
                        </button>
                      )}
                      <button
                        onClick={() => navigate('shop')}
                        className="px-6 py-2 bg-[#B91C1C] text-white text-xs uppercase tracking-wider hover:bg-[#991B1B]"
                      >
                        Shop Catalog
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orderStatusFilter !== 'all' && (
                      <div className="flex items-center justify-between px-4 py-2.5 bg-stone-50 border border-stone-200 text-xs rounded-xs">
                        <span className="text-stone-600">
                          Showing <strong className="text-stone-900">{filteredOrders.length}</strong> {orderStatusFilter} {filteredOrders.length === 1 ? 'order' : 'orders'} (out of {orders.length} total)
                        </span>
                        <button
                          onClick={() => setOrderStatusFilter('all')}
                          className="text-[#B91C1C] hover:underline font-medium text-[11px]"
                        >
                          Clear filter
                        </button>
                      </div>
                    )}
                    {filteredOrders.map((o) => {
                      const statusMeta = getOrderStatusMeta(o.status);
                      const isExpanded = selectedOrder?.id === o.id;

                      return (
                        <div
                          key={o.id}
                          className={`bg-white border p-6 transition-all ${
                            isExpanded
                              ? 'border-[#B91C1C] shadow-md ring-1 ring-[#B91C1C]/20'
                              : 'border-stone-200 hover:border-stone-300'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-100 gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-sm font-bold text-[#211C1D]">
                                  {o.id}
                                </span>
                                
                                {/* Status Field Badge with Icon */}
                                <span
                                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 border rounded-xs uppercase tracking-wide ${statusMeta.badgeClass}`}
                                >
                                  {statusMeta.icon}
                                  <span>{o.status}</span>
                                </span>

                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#854D0E] bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 rounded-xs">
                                  <Sparkles className="w-3 h-3 text-[#D97706]" />
                                  <span>+{Math.max(1, Math.floor(o.total / 100))} Loyalty Pts</span>
                                </span>

                                {o.status === 'Delivered' && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-xs">
                                    <Star className="w-3 h-3 text-[#D97706] fill-[#D97706]" />
                                    <span>
                                      {o.items.filter((it) => getItemReview(o.id, it.productId)).length}/{o.items.length} Reviewed
                                    </span>
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-400 mt-1">
                                <span>
                                  Placed on{' '}
                                  {new Date(o.createdAt).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  })}
                                </span>
                                <span>•</span>
                                <span>Tracking: <strong className="font-mono text-stone-700">{o.trackingNumber}</strong></span>
                              </div>
                            </div>

                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <span className="font-mono text-sm font-semibold text-[#B91C1C]">
                                  PKR {o.total.toLocaleString()}
                                </span>
                                <span className="text-[10px] text-stone-400 block uppercase">
                                  {o.items.length} {o.items.length === 1 ? 'item' : 'items'} · {o.paymentMethod.toUpperCase()}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 sm:gap-3">
                                <button
                                  type="button"
                                  onClick={() => advanceOrderStatusDemo(o.id)}
                                  className="px-2.5 py-1.5 border border-stone-300 hover:border-[#C9AA72] hover:bg-[#F5EFE6] text-stone-700 text-xs font-medium transition-colors flex items-center gap-1 rounded-xs cursor-pointer"
                                  title={`Advance ${o.id} status to trigger real-time notification`}
                                >
                                  <Sparkles className="w-3 h-3 text-[#D97706]" />
                                  <span className="hidden lg:inline text-[11px]">Advance Status</span>
                                </button>
                                {(o.status === 'Shipped' || o.status === 'Delivered') && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const relatedEmail = simulatedEmails.find(
                                        (e) => e.orderId === o.id && e.status === o.status
                                      ) || {
                                        id: `order-email-${o.id}`,
                                        orderId: o.id,
                                        recipientEmail: o.customer.email || 'customer@example.com',
                                        recipientName: o.customer.fullName || 'Valued Customer',
                                        status: o.status as 'Shipped' | 'Delivered',
                                        subject:
                                          o.status === 'Shipped'
                                            ? `Your ROSHI’S Order #${o.id} Has Shipped! (${o.trackingNumber})`
                                            : `Delivered: Your ROSHI’S Order #${o.id} Receipt & Summary`,
                                        sentAt: new Date().toISOString(),
                                        trackingNumber: o.trackingNumber,
                                        carrierName: o.trackingNumber.startsWith('LEP') ? 'Leopard Courier' : 'TCS Express',
                                        orderSummary: {
                                          items: o.items,
                                          subtotal: o.subtotal,
                                          shippingFee: o.shippingFee,
                                          discount: o.discount,
                                          total: o.total,
                                          paymentMethod: o.paymentMethod,
                                          shippingAddress: o.customer,
                                        },
                                      };
                                      setActiveSimulatedEmail(relatedEmail);
                                    }}
                                    className="px-2.5 py-1.5 border border-stone-300 hover:border-[#C9AA72] hover:bg-stone-100 text-stone-700 text-xs font-medium transition-colors flex items-center gap-1 rounded-xs cursor-pointer"
                                    title="View automated customer receipt email"
                                  >
                                    <Mail className="w-3.5 h-3.5 text-[#B91C1C]" />
                                    <span className="hidden sm:inline text-[11px]">Email Receipt</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTrackOrderId(o.id);
                                    setActiveTab('track');
                                  }}
                                  className="px-3 py-1.5 border border-[#B91C1C] text-[#B91C1C] hover:bg-[#B91C1C] hover:text-white text-xs font-medium transition-colors flex items-center gap-1.5 rounded-xs cursor-pointer"
                                  title="Track this order's current status (Processing, Shipped, Delivered)"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Track Status</span>
                                </button>
                                <button
                                  onClick={() => setSelectedOrder(isExpanded ? null : o)}
                                  className={`px-3.5 py-1.5 border text-xs font-medium transition-colors ${
                                    isExpanded
                                      ? 'bg-[#211C1D] text-white border-[#211C1D]'
                                      : 'border-stone-300 hover:border-[#B91C1C] text-stone-700'
                                  }`}
                                >
                                  {isExpanded ? 'Hide Progress' : 'Track Progress'}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Quick Progress Bar (Always visible for quick glance) */}
                          <div className="pt-3 pb-1">
                            <div className="flex items-center justify-between text-[11px] mb-1.5">
                              <span className="text-stone-500 font-medium">Order Status & Progress:</span>
                              <span className="font-semibold text-stone-800">{statusMeta.description}</span>
                            </div>
                            <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden flex">
                              <div
                                className={`h-full transition-all duration-500 ${
                                  o.status === 'Cancelled'
                                    ? 'bg-red-500 w-full'
                                    : o.status === 'Delivered'
                                    ? 'bg-emerald-500'
                                    : 'bg-[#B91C1C]'
                                }`}
                                style={{
                                  width:
                                    o.status === 'Cancelled'
                                      ? '100%'
                                      : `${Math.max(16, ((getStatusIndex(o.status) + 1) / STATUS_STEPS.length) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>

                          {/* Order Expanded Details */}
                          {isExpanded && (
                            <div className="pt-6 space-y-6 border-t border-stone-100 mt-4 animate-in fade-in duration-200">
                              {/* Live Delivery Timeline Step Progression */}
                              <div>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-5 gap-2">
                                  <span className="text-xs uppercase tracking-wider text-[#211C1D] font-semibold flex items-center gap-1.5">
                                    <Truck className="w-4 h-4 text-[#B91C1C]" />
                                    Order Lifecycle & Visual Progress Tracker
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] text-stone-500 font-sans">
                                      Current Stage: <strong className="text-stone-900 font-medium">{o.status}</strong>
                                    </span>
                                    <span className="text-stone-300">•</span>
                                    <span className="font-mono text-[11px] text-[#B91C1C] font-semibold">
                                      Track ID: {o.trackingNumber}
                                    </span>
                                  </div>
                                </div>

                                {o.status === 'Cancelled' ? (
                                  <div className="p-4 bg-red-50 border border-red-200 rounded-xs flex items-center gap-3 text-red-800 text-xs">
                                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                                    <div>
                                      <p className="font-semibold">This order was cancelled</p>
                                      <p className="text-red-600 text-[11px] mt-0.5">Please contact customer concierge support if you have questions or wish to reorder.</p>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="relative pt-2 pb-4">
                                    {/* Timeline Connected Line (Desktop) */}
                                    <div className="hidden sm:block absolute top-[28px] left-[5%] right-[5%] h-1 bg-stone-200 -z-0">
                                      <div
                                        className="h-full bg-emerald-500 transition-all duration-700 ease-out"
                                        style={{
                                          width: `${Math.min(
                                            100,
                                            (getStatusIndex(o.status) / (STATUS_STEPS.length - 1)) * 100
                                          )}%`,
                                        }}
                                      />
                                    </div>

                                    {/* Responsive Milestone Nodes */}
                                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 sm:gap-2 relative z-10">
                                      {STATUS_STEPS.map((step, idx) => {
                                        const currentIdx = getStatusIndex(o.status);
                                        const isCompleted = currentIdx > idx;
                                        const isCurrent = currentIdx === idx;
                                        const isFuture = currentIdx < idx;
                                        const detail = STEP_DETAILS[step];

                                        return (
                                          <div
                                            key={step}
                                            className={`relative flex flex-col items-center p-3 sm:p-2 text-center border sm:border-transparent rounded-xs sm:rounded-none transition-all ${
                                              isCurrent
                                                ? 'bg-red-50/50 sm:bg-transparent border-[#B91C1C]/30 sm:border-transparent'
                                                : isCompleted
                                                ? 'bg-emerald-50/30 sm:bg-transparent border-emerald-200/50 sm:border-transparent'
                                                : 'bg-stone-50/50 sm:bg-transparent border-stone-200 sm:border-transparent opacity-60'
                                            }`}
                                          >
                                            {/* Step Icon Badge */}
                                            <div
                                              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border-2 transition-all shadow-xs ${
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

                                            {/* Step Label and Hint */}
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

                                            {/* Status Badge Tag */}
                                            {isCurrent && (
                                              <span className="inline-block mt-1.5 px-2 py-0.5 bg-[#B91C1C] text-white text-[9px] font-semibold uppercase tracking-wider rounded-full shadow-xs animate-pulse">
                                                Active
                                              </span>
                                            )}
                                            {isCompleted && (
                                              <span className="inline-flex items-center gap-0.5 mt-1.5 px-1.5 py-0.5 text-emerald-700 bg-emerald-100 text-[8px] font-semibold uppercase tracking-wide rounded-full">
                                                <Check className="w-2.5 h-2.5" /> Done
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Status History Audit Trail (if available) */}
                              {o.statusHistory && o.statusHistory.length > 0 && (
                                <div className="p-3.5 bg-stone-50 border border-stone-200 text-xs">
                                  <span className="font-semibold text-stone-800 uppercase tracking-wider text-[10px] block mb-2">
                                    Tracking Updates & Logs:
                                  </span>
                                  <div className="space-y-1.5">
                                    {o.statusHistory.map((history, hIdx) => (
                                      <div key={hIdx} className="flex items-start justify-between text-[11px] text-stone-600">
                                        <div className="flex items-center gap-2">
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C]" />
                                          <strong className="text-stone-900 font-medium">{history.status}</strong>
                                          {history.note && <span className="text-stone-500">— {history.note}</span>}
                                        </div>
                                        <span className="text-stone-400 font-mono text-[10px] shrink-0">
                                          {new Date(history.timestamp).toLocaleString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Itemized List with Order Reviews Support */}
                              <div className="space-y-3 pt-2">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <span className="text-xs uppercase tracking-wider text-stone-500 font-semibold block">
                                    Garments In This Order ({o.items.length})
                                  </span>
                                  {o.status === 'Delivered' && (
                                    <span className="text-[11px] text-[#B91C1C] font-medium flex items-center gap-1.5">
                                      <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                                      <span>+25 Loyalty Points credited per submitted garment review</span>
                                    </span>
                                  )}
                                </div>

                                {/* Delivered Order Review Invitation Banner */}
                                {o.status === 'Delivered' && (
                                  <div className="p-3.5 bg-gradient-to-r from-[#FEF3C7]/50 via-amber-50 to-orange-50 border border-[#FDE68A] rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 rounded-full bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#D97706] shrink-0">
                                        <Star className="w-4 h-4 fill-[#D97706]" />
                                      </div>
                                      <div>
                                        <p className="font-semibold text-stone-900">Garment Order Delivered — Rate & Review Your Items</p>
                                        <p className="text-stone-600 text-[11px] mt-0.5">
                                          Your order has safely arrived! Rate the craftsmanship and share your feedback for each garment to earn <strong className="text-[#B91C1C]">+25 Loyalty Points</strong> per item.
                                        </p>
                                      </div>
                                    </div>
                                    {o.items.some((it) => !getItemReview(o.id, it.productId)) && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const pendingItem = o.items.find((it) => !getItemReview(o.id, it.productId)) || o.items[0];
                                          setReviewModalState({ isOpen: true, order: o, item: pendingItem });
                                        }}
                                        className="px-3.5 py-1.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-[11px] uppercase tracking-wider font-semibold rounded-xs shadow-xs transition-colors shrink-0 cursor-pointer text-center"
                                      >
                                        ★ Review Items (+25 pts)
                                      </button>
                                    )}
                                  </div>
                                )}

                                <div className="divide-y divide-stone-100">
                                  {o.items.map((item, i) => {
                                    const existingRev = getItemReview(o.id, item.productId);
                                    const isDelivered = o.status === 'Delivered';

                                    return (
                                      <div key={i} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                        <div className="flex items-start gap-3 flex-1 min-w-0">
                                          <img
                                            src={item.image}
                                            alt={item.name}
                                            referrerPolicy="no-referrer"
                                            className="w-12 h-14 object-cover bg-stone-100 border border-stone-200 rounded-xs shrink-0"
                                          />
                                          <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-[#211C1D]">{item.name}</p>
                                            <p className="text-[11px] text-stone-400 mt-0.5">
                                              Size: <strong className={item.size === 'Customized' ? 'text-[#B91C1C]' : 'text-stone-700'}>{item.size}</strong> · Color: {item.color} · Qty: {item.quantity}
                                            </p>
                                            {item.customizedMeasurements && (
                                              <span className="inline-block text-[9px] bg-[#B91C1C]/10 text-[#B91C1C] px-1.5 py-0.2 font-semibold uppercase tracking-wider mt-0.5">
                                                Custom Stitched ({item.customizedMeasurements.unit})
                                              </span>
                                            )}

                                            {/* In-line Review Details if already reviewed */}
                                            {isDelivered && existingRev && (
                                              <div className="mt-2 p-2.5 bg-[#FCFAF7] border border-amber-200/80 rounded-xs max-w-lg">
                                                <div className="flex items-center gap-2 mb-1">
                                                  <div className="flex items-center text-[#D97706]">
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                      <Star
                                                        key={star}
                                                        className={`w-3 h-3 ${
                                                          star <= existingRev.rating
                                                            ? 'fill-[#C9AA72] text-[#C9AA72]'
                                                            : 'text-stone-300'
                                                        }`}
                                                      />
                                                    ))}
                                                  </div>
                                                  <span className="font-mono text-[10px] font-bold text-stone-800">
                                                    {existingRev.rating}.0 / 5.0
                                                  </span>
                                                  <span className="text-stone-300">•</span>
                                                  <span className="text-[10px] text-emerald-700 font-medium">
                                                    ✓ Verified Review
                                                  </span>
                                                </div>
                                                <p className="text-[11px] text-stone-700 italic line-clamp-2">
                                                  &ldquo;{existingRev.reviewText}&rdquo;
                                                </p>
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3.5 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
                                          <span className="font-mono font-medium tabular-nums text-stone-900">
                                            PKR {(item.price * item.quantity).toLocaleString()}
                                          </span>

                                          {/* Order Review Action Button */}
                                          {isDelivered ? (
                                            existingRev ? (
                                              <button
                                                type="button"
                                                onClick={() => setReviewModalState({ isOpen: true, order: o, item })}
                                                className="px-3 py-1.5 border border-stone-300 hover:border-[#B91C1C] text-stone-700 hover:text-[#B91C1C] text-xs font-medium rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer bg-white"
                                                title="Edit review for this garment"
                                              >
                                                <Star className="w-3.5 h-3.5 text-[#D97706] fill-[#D97706]" />
                                                <span>Edit Review</span>
                                              </button>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => setReviewModalState({ isOpen: true, order: o, item })}
                                                className="px-3 py-1.5 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs font-semibold rounded-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                                                title="Rate & Review this delivered garment (+25 Loyalty Points)"
                                              >
                                                <Star className="w-3.5 h-3.5 fill-current" />
                                                <span>Rate & Review</span>
                                                <span className="text-[10px] font-mono px-1 py-0.2 bg-white/20 rounded-xs">
                                                  +25 pts
                                                </span>
                                              </button>
                                            )
                                          ) : (
                                            <span
                                              className="text-[10px] text-stone-400 italic px-2 py-1 bg-stone-50 rounded-xs border border-stone-200"
                                              title="Reviews become available once the parcel status is Delivered"
                                            >
                                              Review after delivery
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Delivery Address Details */}
                              <div className="p-4 bg-[#F5EFE6] text-xs space-y-1">
                                <span className="font-semibold text-[#211C1D] uppercase tracking-wider block mb-1">
                                  Dispatched To:
                                </span>
                                <p className="text-stone-700">{o.customer.fullName} — {o.customer.phone}</p>
                                <p className="text-stone-600">
                                  {o.customer.addressLine1}, {o.customer.city}, {o.customer.province}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Track My Order Tab */}
            {activeTab === 'track' && (
              <div className="animate-in fade-in duration-200">
                <TrackMyOrderSection
                  initialOrderId={trackOrderId || selectedOrder?.id}
                  onNavigateToTab={setActiveTab}
                />
              </div>
            )}

            {/* Loyalty Points & Rewards Tab */}
            {activeTab === 'loyalty' && (
              <div className="space-y-8 animate-in fade-in duration-200">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl text-[#211C1D] font-medium">
                      ROSHI’S Privilège & Loyalty Club
                    </h2>
                    <p className="text-xs text-stone-500 font-sans mt-0.5">
                      Earn 1 point for every PKR 100 spent on ready-to-wear & couture purchases.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F5EFE6] border border-[#C9AA72] text-xs font-semibold text-[#B91C1C]">
                    <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>1 Point = PKR 5 Voucher Credit</span>
                  </span>
                </div>

                {/* VIP Atelier Privilège Pass Card */}
                <div className="bg-gradient-to-br from-[#1C191A] via-[#2A2224] to-[#120F10] text-[#FCFAF7] border border-[#C9AA72]/50 p-6 sm:p-8 rounded-sm shadow-xl relative overflow-hidden">
                  {/* Subtle Background Pattern Accent */}
                  <div className="absolute -right-8 -bottom-8 w-48 h-48 rounded-full border border-[#C9AA72]/15 pointer-events-none" />
                  <div className="absolute -right-16 -bottom-16 w-64 h-64 rounded-full border border-[#C9AA72]/10 pointer-events-none" />
                  
                  <div className="relative z-10 space-y-6">
                    {/* Top Row: Brand & Tier Badge */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-serif tracking-[0.25em] text-xs uppercase text-[#C9AA72] font-semibold">
                          ROSHI’S ATELIER PRIVILÈGE
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono">✦ VIP</span>
                      </div>
                      <span className="px-3 py-1 bg-[#C9AA72]/20 border border-[#C9AA72] text-[#E5D5B8] text-xs font-mono font-bold uppercase tracking-wider rounded-xs">
                        ✦ {loyaltyTier} Tier Member
                      </span>
                    </div>

                    {/* Middle: Available Balance */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 py-2 border-y border-white/10">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider text-stone-400 block mb-1">
                          Available Loyalty Balance
                        </span>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-4xl sm:text-5xl font-bold text-white tracking-tight">
                            {loyaltyPoints.toLocaleString()}
                          </span>
                          <span className="text-sm font-sans text-[#C9AA72] font-medium">ROSHI Points</span>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-[10px] uppercase tracking-wider text-stone-400 block">
                          Redeemable Atelier Value
                        </span>
                        <span className="font-mono text-lg sm:text-xl font-bold text-[#E5D5B8]">
                          PKR {(loyaltyPoints * 5).toLocaleString()}
                        </span>
                        <span className="text-[10px] text-stone-400 block mt-0.5">
                          Usable across ready-to-wear, unstitched & couture
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Client info & Lifetime stats */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-stone-300 font-sans pt-1">
                      <div>
                        <span className="text-[10px] uppercase text-stone-400 block">Client</span>
                        <span className="font-medium text-white">Sana Farhan</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-stone-400 block">Lifetime Points</span>
                        <span className="font-mono text-white font-semibold">{loyaltyLifetimePoints.toLocaleString()} Points</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-stone-400 block">Earning Formula</span>
                        <span className="text-stone-300">1 Pt per PKR 100 spent</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tier Progression Bar */}
                <div className="bg-white border border-stone-200 p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-base font-semibold text-[#211C1D]">
                        VIP Tier Status & Progression
                      </h3>
                      <p className="text-xs text-stone-500">
                        {loyaltyTier === 'Platinum'
                          ? 'You have attained ROSHI’S highest VIP Platinum Privilège tier.'
                          : loyaltyTier === 'Gold'
                          ? `Earn ${Math.max(0, 500 - loyaltyLifetimePoints)} more lifetime points on purchases to unlock Platinum Privilège status.`
                          : `Earn ${Math.max(0, 250 - loyaltyLifetimePoints)} more lifetime points on purchases to unlock Gold Member status.`}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#B91C1C]">
                      {loyaltyLifetimePoints} / {loyaltyTier === 'Silver' ? '250' : loyaltyTier === 'Gold' ? '500' : '500+'} Points
                    </span>
                  </div>

                  {/* Visual Progress Bar */}
                  <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden border border-stone-200">
                    <div
                      className="bg-gradient-to-r from-[#B91C1C] via-[#C9AA72] to-[#B91C1C] h-full transition-all duration-500 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          loyaltyTier === 'Platinum'
                            ? 100
                            : loyaltyTier === 'Gold'
                            ? Math.max(10, ((loyaltyLifetimePoints - 250) / 250) * 100)
                            : Math.max(10, (loyaltyLifetimePoints / 250) * 100)
                        )}%`,
                      }}
                    />
                  </div>

                  {/* 3 Tier Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    {/* Silver */}
                    <div
                      className={`p-4 border text-xs space-y-1.5 transition-all ${
                        loyaltyTier === 'Silver'
                          ? 'border-[#B91C1C] bg-[#FCFAF7] ring-1 ring-[#B91C1C]/20 shadow-xs'
                          : 'border-stone-200 bg-white opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-sm text-[#211C1D]">Silver Member</span>
                        {loyaltyTier === 'Silver' && (
                          <span className="text-[10px] uppercase font-bold text-[#B91C1C] bg-[#B91C1C]/10 px-2 py-0.5">
                            Active Tier
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-stone-500 block">0 – 249 Points</span>
                      <ul className="text-stone-600 space-y-1 text-[11px] pt-1">
                        <li>✦ 1 Pt per PKR 100 purchase</li>
                        <li>✦ Standard concierge support</li>
                        <li>✦ Seasonal pret sale invites</li>
                      </ul>
                    </div>

                    {/* Gold */}
                    <div
                      className={`p-4 border text-xs space-y-1.5 transition-all ${
                        loyaltyTier === 'Gold'
                          ? 'border-[#B91C1C] bg-[#FCFAF7] ring-1 ring-[#B91C1C]/20 shadow-xs'
                          : 'border-stone-200 bg-white opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-sm text-[#211C1D]">Gold Member</span>
                        {loyaltyTier === 'Gold' && (
                          <span className="text-[10px] uppercase font-bold text-[#B91C1C] bg-[#B91C1C]/10 px-2 py-0.5">
                            Active Tier
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-stone-500 block">250 – 499 Points</span>
                      <ul className="text-stone-600 space-y-1 text-[11px] pt-1">
                        <li>✦ Priority custom stitching queue</li>
                        <li>✦ Free delivery on orders above PKR 3,000</li>
                        <li>✦ 24-hr early drop access</li>
                      </ul>
                    </div>

                    {/* Platinum */}
                    <div
                      className={`p-4 border text-xs space-y-1.5 transition-all ${
                        loyaltyTier === 'Platinum'
                          ? 'border-[#B91C1C] bg-[#FCFAF7] ring-1 ring-[#B91C1C]/20 shadow-xs'
                          : 'border-stone-200 bg-white opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-serif font-bold text-sm text-[#211C1D]">Platinum Privilège</span>
                        {loyaltyTier === 'Platinum' && (
                          <span className="text-[10px] uppercase font-bold text-[#B91C1C] bg-[#B91C1C]/10 px-2 py-0.5">
                            Active Tier
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-stone-500 block">500+ Points</span>
                      <ul className="text-stone-600 space-y-1 text-[11px] pt-1">
                        <li>✦ Complimentary express shipping on all orders</li>
                        <li>✦ Dedicated WhatsApp master tailor concierge</li>
                        <li>✦ Private couture preview invitations</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Voucher Redemption Studio */}
                <div className="bg-white border border-stone-200 p-6 sm:p-8 space-y-6">
                  <div>
                    <span className="text-xs uppercase tracking-wider text-[#B91C1C] font-semibold block mb-1">
                      Convert Points To Savings
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium">
                      Redeem Points for Checkout Vouchers
                    </h3>
                    <p className="text-xs text-stone-500 mt-1">
                      Redeem your accumulated points for instant checkout coupon codes. Each point is worth PKR 5.
                    </p>
                  </div>

                  {/* Active Generated Voucher Notice */}
                  {redeemedCoupon && (
                    <div className="p-4 sm:p-5 bg-[#F5EFE6] border-2 border-[#C9AA72] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs uppercase tracking-wider font-bold text-[#211C1D]">
                            Voucher Successfully Unlocked!
                          </span>
                        </div>
                        <p className="text-xs text-stone-700">
                          Use code <strong className="font-mono text-[#B91C1C]">{redeemedCoupon.code}</strong> for{' '}
                          <strong>PKR {redeemedCoupon.discount.toLocaleString()} OFF</strong> at checkout.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCopyVoucher(redeemedCoupon.code)}
                          className="px-4 py-2 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          {copiedCode === redeemedCoupon.code ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Code</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => navigate('shop')}
                          className="px-4 py-2 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold hover:bg-[#7F1D1D] transition-colors"
                        >
                          Shop Now
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quick Preset Voucher Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* 100 Points */}
                    <div className="p-5 border border-stone-200 bg-[#FCFAF7] flex flex-col justify-between hover:border-[#C9AA72] transition-colors">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block mb-1">
                          Silver Perk
                        </span>
                        <h4 className="font-serif text-lg font-bold text-[#211C1D]">PKR 500 Off</h4>
                        <p className="text-xs text-stone-500 mt-0.5">Costs 100 Loyalty Points</p>
                      </div>
                      <button
                        onClick={() => handleRedeem(100)}
                        disabled={loyaltyPoints < 100}
                        className={`w-full mt-4 py-2 text-xs uppercase tracking-wider font-semibold transition-colors ${
                          loyaltyPoints >= 100
                            ? 'bg-[#211C1D] hover:bg-[#B91C1C] text-white'
                            : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                        }`}
                      >
                        {loyaltyPoints >= 100 ? 'Redeem 100 Pts' : 'Need 100 Pts'}
                      </button>
                    </div>

                    {/* 200 Points */}
                    <div className="p-5 border border-stone-200 bg-[#FCFAF7] flex flex-col justify-between hover:border-[#C9AA72] transition-colors">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block mb-1">
                          Gold Perk
                        </span>
                        <h4 className="font-serif text-lg font-bold text-[#211C1D]">PKR 1,000 Off</h4>
                        <p className="text-xs text-stone-500 mt-0.5">Costs 200 Loyalty Points</p>
                      </div>
                      <button
                        onClick={() => handleRedeem(200)}
                        disabled={loyaltyPoints < 200}
                        className={`w-full mt-4 py-2 text-xs uppercase tracking-wider font-semibold transition-colors ${
                          loyaltyPoints >= 200
                            ? 'bg-[#211C1D] hover:bg-[#B91C1C] text-white'
                            : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                        }`}
                      >
                        {loyaltyPoints >= 200 ? 'Redeem 200 Pts' : 'Need 200 Pts'}
                      </button>
                    </div>

                    {/* 400 Points */}
                    <div className="p-5 border border-stone-200 bg-[#FCFAF7] flex flex-col justify-between hover:border-[#C9AA72] transition-colors">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold block mb-1">
                          Platinum Perk
                        </span>
                        <h4 className="font-serif text-lg font-bold text-[#211C1D]">PKR 2,000 Off</h4>
                        <p className="text-xs text-stone-500 mt-0.5">Costs 400 Loyalty Points</p>
                      </div>
                      <button
                        onClick={() => handleRedeem(400)}
                        disabled={loyaltyPoints < 400}
                        className={`w-full mt-4 py-2 text-xs uppercase tracking-wider font-semibold transition-colors ${
                          loyaltyPoints >= 400
                            ? 'bg-[#211C1D] hover:bg-[#B91C1C] text-white'
                            : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                        }`}
                      >
                        {loyaltyPoints >= 400 ? 'Redeem 400 Pts' : 'Need 400 Pts'}
                      </button>
                    </div>
                  </div>

                  {/* Custom Amount Redemption Box */}
                  <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="w-full sm:w-auto">
                      <label className="block text-xs uppercase tracking-wider text-stone-600 font-semibold mb-1">
                        Custom Points Redemption
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="10"
                          max={loyaltyPoints || 10}
                          step="10"
                          value={customPointsToRedeem}
                          onChange={(e) => setCustomPointsToRedeem(Math.max(0, parseInt(e.target.value) || 0))}
                          className="w-28 px-3 py-1.5 border border-stone-300 font-mono text-xs focus:border-[#B91C1C] focus:outline-none"
                        />
                        <span className="text-xs text-stone-500">
                          points = <strong className="text-[#211C1D] font-mono">PKR {(customPointsToRedeem * 5).toLocaleString()}</strong> voucher
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleRedeem(customPointsToRedeem)}
                      disabled={customPointsToRedeem <= 0 || loyaltyPoints < customPointsToRedeem}
                      className={`w-full sm:w-auto px-6 py-2.5 text-xs uppercase tracking-wider font-semibold transition-colors ${
                        customPointsToRedeem > 0 && loyaltyPoints >= customPointsToRedeem
                          ? 'bg-[#B91C1C] hover:bg-[#7F1D1D] text-white'
                          : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      Redeem {customPointsToRedeem} Points
                    </button>
                  </div>
                </div>

                {/* Purchase Points Activity Ledger (Tracks user purchases) */}
                <div className="bg-white border border-stone-200 p-6 sm:p-8 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-stone-100">
                    <div>
                      <h3 className="font-serif text-lg sm:text-xl font-medium text-[#211C1D]">
                        Purchase Points Activity Ledger
                      </h3>
                      <p className="text-xs text-stone-500">
                        Real-time audit log of all points credited from your purchases, rewards, and redemptions.
                      </p>
                    </div>
                    <span className="text-xs font-mono text-stone-400">
                      {loyaltyHistory.length} Recorded Transactions
                    </span>
                  </div>

                  {loyaltyHistory.length === 0 ? (
                    <div className="text-center py-8 text-stone-500 text-xs">
                      No points transactions recorded yet. Place an order to begin earning points!
                    </div>
                  ) : (
                    <div className="divide-y divide-stone-100">
                      {loyaltyHistory.map((item) => (
                        <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="flex items-start sm:items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold font-mono ${
                                item.type === 'earned'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : item.type === 'bonus'
                                  ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {item.type === 'earned' ? '+' : item.type === 'bonus' ? '★' : '−'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-[#211C1D]">{item.description}</span>
                                {item.orderId && (
                                  <span className="font-mono text-[10px] bg-stone-100 px-1.5 py-0.5 text-stone-600">
                                    {item.orderId}
                                  </span>
                                )}
                                {item.type === 'earned' && (
                                  <span className="text-[9px] uppercase tracking-wider font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 border border-emerald-200">
                                    Purchase Verified
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-stone-400 block mt-0.5">
                                {new Date(item.date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                                {item.orderTotal && ` · Order Total: PKR ${item.orderTotal.toLocaleString()}`}
                              </span>
                            </div>
                          </div>

                          <div className="text-left sm:text-right pl-11 sm:pl-0">
                            <span
                              className={`font-mono font-bold text-sm ${
                                item.points > 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {item.points > 0 ? `+${item.points}` : item.points} pts
                            </span>
                            <span className="text-[10px] text-stone-400 block uppercase">
                              {item.type === 'earned' ? 'Credited' : item.type === 'bonus' ? 'Awarded' : 'Redeemed'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Order Reviews Tab */}
            {activeTab === 'reviews' && (
              <div className="space-y-8 animate-in fade-in duration-200">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs uppercase tracking-widest text-[#B91C1C] font-semibold">
                        Patron Feedback & Ratings
                      </span>
                      <span className="text-stone-300">·</span>
                      <span className="px-2 py-0.5 bg-[#FEF3C7] border border-[#FDE68A] text-[10px] text-[#92400E] font-medium tracking-wide">
                        +25 Pts Per Review
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-medium">
                      Order Reviews & Ratings
                    </h2>
                    <p className="text-xs text-stone-500 font-sans mt-0.5">
                      Rate and review each garment in your delivered orders to help fellow patrons and earn loyalty rewards.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => advanceOrderStatusDemo()}
                      className="px-3.5 py-2 border border-stone-300 hover:border-[#C9AA72] hover:bg-[#F5EFE6] text-stone-700 text-xs font-medium rounded-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Advance an order status to Delivered in the mock state to test the review flow"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>Advance Order to Delivered (Demo)</span>
                    </button>
                  </div>
                </div>

                {/* Performance & Rewards Cockpit Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 bg-white border border-stone-200 rounded-xs shadow-xs">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                      Published Reviews
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold text-[#211C1D]">
                        {customerSubmittedReviews.length}
                      </span>
                      <span className="text-[11px] text-stone-500">garments</span>
                    </div>
                  </div>

                  <div className="p-4 bg-white border border-stone-200 rounded-xs shadow-xs">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                      Awaiting Review
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold text-[#B91C1C]">
                        {itemsAwaitingReview.length}
                      </span>
                      <span className="text-[11px] text-stone-500">delivered items</span>
                    </div>
                  </div>

                  <div className="p-4 bg-white border border-stone-200 rounded-xs shadow-xs">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                      Review Rewards Earned
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold text-[#D97706]">
                        +{customerSubmittedReviews.length * 25}
                      </span>
                      <span className="text-[11px] text-stone-500">loyalty pts</span>
                    </div>
                  </div>

                  <div className="p-4 bg-white border border-stone-200 rounded-xs shadow-xs">
                    <span className="text-[10px] uppercase tracking-wider text-stone-400 font-semibold block mb-1">
                      Average Rating
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-2xl font-bold text-stone-900">
                        {customerSubmittedReviews.length > 0
                          ? (
                              customerSubmittedReviews.reduce((sum, r) => sum + r.rating, 0) /
                              customerSubmittedReviews.length
                            ).toFixed(1)
                          : '5.0'}
                      </span>
                      <Star className="w-4 h-4 fill-[#C9AA72] text-[#C9AA72]" />
                    </div>
                  </div>
                </div>

                {/* Section 1: Items Awaiting Review from Delivered Orders */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#B91C1C]" />
                      <h3 className="font-serif text-lg font-semibold text-[#211C1D]">
                        Delivered Items Awaiting Your Review ({itemsAwaitingReview.length})
                      </h3>
                    </div>
                    <span className="text-xs text-stone-500">
                      Earn <strong className="text-[#B91C1C]">+25 Loyalty Points</strong> for each review submitted
                    </span>
                  </div>

                  {itemsAwaitingReview.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {itemsAwaitingReview.map(({ order, item }, idx) => (
                        <div
                          key={`${order.id}-${item.productId}-${idx}`}
                          className="p-4 bg-white border border-stone-200 hover:border-[#B91C1C]/40 rounded-xs transition-all shadow-xs flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between text-[11px] text-stone-400 mb-2 pb-2 border-b border-stone-100">
                              <span className="font-mono font-medium text-stone-700">Order #{order.id}</span>
                              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-semibold uppercase rounded-xs">
                                Delivered
                              </span>
                            </div>

                            <div className="flex items-start gap-3.5 mb-3">
                              <img
                                src={item.image}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-16 h-20 object-cover bg-stone-100 border border-stone-200 rounded-xs shrink-0"
                              />
                              <div className="flex-1 min-w-0 text-xs">
                                <h4 className="font-semibold text-stone-900 truncate text-sm">{item.name}</h4>
                                <p className="text-[11px] text-stone-500 mt-0.5">
                                  Size: <strong className="text-stone-700">{item.size}</strong> · Color: {item.color}
                                </p>
                                <p className="font-mono text-xs font-semibold text-stone-900 mt-1">
                                  PKR {item.price.toLocaleString()}
                                </p>
                                {item.customizedMeasurements && (
                                  <span className="inline-block mt-1 text-[9px] bg-[#B91C1C]/10 text-[#B91C1C] px-1.5 py-0.2 font-semibold uppercase">
                                    Custom Tailored
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
                            <span className="text-[11px] text-[#D97706] font-medium flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>+25 Points Reward</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setReviewModalState({ isOpen: true, order, item })}
                              className="px-4 py-2 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs font-semibold uppercase tracking-wider rounded-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                              <span>Rate & Review</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white border border-stone-200 rounded-xs">
                      <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                      <h4 className="font-serif text-base font-semibold text-stone-900">
                        All Delivered Items Have Been Reviewed!
                      </h4>
                      <p className="text-xs text-stone-500 max-w-md mx-auto mt-1 mb-4 leading-relaxed">
                        Thank you for sharing your bespoke styling feedback. As soon as your pending or processing orders are delivered, they will appear here ready to review.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="px-5 py-2 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer"
                      >
                        View Order History
                      </button>
                    </div>
                  )}
                </div>

                {/* Section 2: Published Customer Reviews */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-200">
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-[#C9AA72]" />
                      <h3 className="font-serif text-lg font-semibold text-[#211C1D]">
                        Your Published Garment Reviews ({customerSubmittedReviews.length})
                      </h3>
                    </div>
                    <span className="text-xs text-stone-500">Verified Client Testimonials</span>
                  </div>

                  {customerSubmittedReviews.length > 0 ? (
                    <div className="space-y-4">
                      {customerSubmittedReviews.map((rev) => {
                        // Find matching order and item if available
                        const parentOrder = orders.find((o) => o.id === rev.orderId);
                        const parentItem = parentOrder?.items.find((i) => i.productId === rev.productId);

                        return (
                          <div
                            key={rev.id}
                            className="p-5 bg-white border border-stone-200 hover:border-stone-300 rounded-xs shadow-xs transition-all space-y-3"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                              <div className="flex items-center gap-3">
                                {parentItem?.image && (
                                  <img
                                    src={parentItem.image}
                                    alt={rev.productName}
                                    className="w-10 h-12 object-cover border border-stone-200 rounded-xs bg-stone-100 shrink-0"
                                  />
                                )}
                                <div>
                                  <h4 className="font-semibold text-stone-900 text-sm">{rev.productName}</h4>
                                  <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                                    {rev.orderId && (
                                      <>
                                        <span className="font-mono font-medium text-stone-700">Order #{rev.orderId}</span>
                                        <span>•</span>
                                      </>
                                    )}
                                    <span>Reviewed by {rev.firstName}</span>
                                    <span>•</span>
                                    <span>{new Date(rev.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <div className="flex items-center gap-1.5">
                                  <div className="flex items-center text-[#D97706]">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <Star
                                        key={star}
                                        className={`w-3.5 h-3.5 ${
                                          star <= rev.rating
                                            ? 'fill-[#C9AA72] text-[#C9AA72]'
                                            : 'text-stone-300'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="font-mono text-xs font-bold text-stone-900 ml-1">
                                    {rev.rating}.0
                                  </span>
                                </div>

                                {parentOrder && parentItem && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReviewModalState({
                                        isOpen: true,
                                        order: parentOrder,
                                        item: parentItem,
                                      })
                                    }
                                    className="px-2.5 py-1 text-xs font-medium text-stone-600 hover:text-[#B91C1C] border border-stone-200 hover:border-[#B91C1C] rounded-xs transition-colors cursor-pointer"
                                  >
                                    Edit Review
                                  </button>
                                )}
                              </div>
                            </div>

                            <p className="text-xs text-stone-700 leading-relaxed font-sans whitespace-pre-line">
                              &ldquo;{rev.reviewText}&rdquo;
                            </p>

                            <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px]">
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold rounded-xs">
                                ✓ Verified Delivered Purchase
                              </span>
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 font-semibold rounded-xs">
                                +25 Loyalty Points Credited
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-white border border-stone-200 rounded-xs">
                      <Star className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                      <h4 className="font-serif text-base font-semibold text-stone-900">
                        No Reviews Published Yet
                      </h4>
                      <p className="text-xs text-stone-500 max-w-md mx-auto mt-1 mb-4 leading-relaxed">
                        Once an order status transitions to Delivered, you will be able to leave ratings and detailed comments for each garment right here.
                      </p>
                      {itemsAwaitingReview.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const first = itemsAwaitingReview[0];
                            setReviewModalState({ isOpen: true, order: first.order, item: first.item });
                          }}
                          className="px-5 py-2 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold rounded-xs shadow-xs"
                        >
                          Write Your First Review (+25 pts)
                        </button>
                      )}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* Addresses Tab */}
            {activeTab === 'addresses' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl text-[#211C1D] font-medium">Saved Addresses</h2>
                  <button className="px-4 py-2 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold">
                    + Add New Address
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-6 bg-white border border-[#B91C1C] relative shadow-xs">
                    <span className="absolute top-4 right-4 text-[10px] uppercase font-bold text-[#B91C1C] bg-[#F5EFE6] px-2 py-0.5">
                      Default Delivery
                    </span>
                    <h3 className="font-serif text-base font-semibold text-[#211C1D] mb-1">
                      Sana Farhan (Home)
                    </h3>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      House 42-B, Sector F-7/2
                      <br />
                      Islamabad Capital Territory, 44000
                      <br />
                      Pakistan
                    </p>
                    <p className="text-xs font-mono text-stone-500 mt-2">+92 300 8472910</p>
                  </div>

                  <div className="p-6 bg-white border border-stone-200">
                    <h3 className="font-serif text-base font-semibold text-[#211C1D] mb-1">
                      Lahore Office (Work)
                    </h3>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      Suite 304, Mall One, Main Boulevard Gulberg
                      <br />
                      Lahore, Punjab, 54000
                      <br />
                      Pakistan
                    </p>
                    <p className="text-xs font-mono text-stone-500 mt-2">+92 321 4455667</p>
                  </div>
                </div>
              </div>
            )}

            {/* Wishlist Tab */}
            {activeTab === 'wishlist' && (
              <div className="space-y-6">
                <h2 className="font-serif text-2xl text-[#211C1D] font-medium">
                  Saved Garments ({wishlistProducts.length})
                </h2>

                {wishlistProducts.length === 0 ? (
                  <div className="p-8 text-center bg-white border border-stone-200">
                    <p className="text-sm text-stone-500 mb-4">Your wishlist is empty.</p>
                    <button
                      onClick={() => navigate('shop')}
                      className="px-6 py-2.5 bg-[#B91C1C] text-white text-xs uppercase tracking-wider"
                    >
                      Browse New Arrivals
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {wishlistProducts.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white border border-stone-200 p-4 flex flex-col justify-between"
                      >
                        <div
                          className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100 mb-3 cursor-pointer group"
                          onClick={() => navigate('product-detail', p.id)}
                        >
                          <img
                            src={p.images[0]}
                            alt={p.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist(p.id);
                            }}
                            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#B91C1C] flex items-center justify-center shadow-md transition-all active:scale-90 hover:scale-110 cursor-pointer"
                            title="Remove from Wishlist"
                            aria-label="Remove from Wishlist"
                          >
                            <Heart className="w-4 h-4 fill-[#B91C1C] text-[#B91C1C]" />
                          </button>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-400 uppercase tracking-wider">
                            {p.category}
                          </span>
                          <h4 className="text-xs font-semibold text-[#211C1D] truncate">{p.name}</h4>
                          <span className="font-mono text-xs font-bold text-[#B91C1C] mt-1 block">
                            PKR {(p.salePrice ?? p.price).toLocaleString()}
                          </span>
                        </div>
                        <button
                          onClick={() => navigate('product-detail', p.id)}
                          className="w-full mt-3 py-2 bg-[#211C1D] hover:bg-[#B91C1C] text-white text-[11px] uppercase tracking-wider font-semibold transition-colors"
                        >
                          View & Select Size
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="bg-white border border-stone-200 p-6 sm:p-8 space-y-6 max-w-xl">
                <h2 className="font-serif text-2xl text-[#211C1D] font-medium">Security & Password</h2>
                <div className="space-y-4 text-xs">
                  <div>
                    <label className="block text-stone-700 font-medium mb-1">Current Password</label>
                    <input
                      type="password"
                      defaultValue="••••••••••••"
                      className="w-full px-3 py-2 border border-stone-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-stone-700 font-medium mb-1">New Password</label>
                    <input
                      type="password"
                      placeholder="Enter minimum 8 characters"
                      className="w-full px-3 py-2 border border-stone-300 font-mono"
                    />
                  </div>
                  <button className="px-5 py-2.5 bg-[#B91C1C] text-white text-xs uppercase tracking-wider font-semibold">
                    Update Password
                  </button>
                </div>
              </div>
            )}

          </main>

        </div>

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
