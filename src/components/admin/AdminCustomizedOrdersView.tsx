import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  CustomizedMeasurementOrder,
  CustomizedOrderStatus,
} from '../../types';
import {
  Scissors,
  Phone,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  ExternalLink,
  Edit3,
  Trash2,
  Eye,
  X,
  MessageCircle,
  FileText,
  Save,
  Check,
  Tag,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';

export const AdminCustomizedOrdersView: React.FC = () => {
  const {
    customizedOrders,
    updateCustomizedOrderStatus,
    updateCustomizedOrderNotes,
    deleteCustomizedOrder,
    navigate,
    showToast,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CustomizedOrderStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'men' | 'women' | 'other'>('all');

  // Modal for viewing full measurements & high-res article
  const [selectedOrder, setSelectedOrder] = useState<CustomizedMeasurementOrder | null>(null);

  // Delete confirmation
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    orderId: string;
    customerName: string;
    productName: string;
  }>({
    isOpen: false,
    orderId: '',
    customerName: '',
    productName: '',
  });

  // Inline notes editing state: orderId -> notes string
  const [editingNotes, setEditingNotes] = useState<Record<string, string>>({});

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return customizedOrders.filter((order) => {
      const matchStatus =
        statusFilter === 'all' || order.status.toLowerCase() === statusFilter.toLowerCase();

      const matchCategory =
        categoryFilter === 'all'
          ? true
          : categoryFilter === 'men'
          ? order.productCategory === 'men' || (order.productSubcategory || '').toLowerCase().includes('men')
          : categoryFilter === 'women'
          ? order.productCategory === 'women' || (order.productSubcategory || '').toLowerCase().includes('women')
          : order.productCategory !== 'men' && order.productCategory !== 'women';

      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.productName.toLowerCase().includes(q) ||
        order.productSku.toLowerCase().includes(q) ||
        order.id.toLowerCase().includes(q);

      return matchStatus && matchCategory && matchSearch;
    });
  }, [customizedOrders, statusFilter, categoryFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = customizedOrders.length;
    const pending = customizedOrders.filter((o) => o.status === 'Pending').length;
    const confirmed = customizedOrders.filter((o) => o.status === 'Confirmed').length;
    const stitching = customizedOrders.filter((o) => o.status === 'In Stitching').length;
    const completed = customizedOrders.filter((o) => o.status === 'Completed').length;
    const menWearCount = customizedOrders.filter((o) => o.productCategory === 'men').length;

    return { total, pending, confirmed, stitching, completed, menWearCount };
  }, [customizedOrders]);

  // WhatsApp Contact Helper
  const handleContactWhatsApp = (order: CustomizedMeasurementOrder) => {
    // Format customer phone: clean non-numeric
    let cleaned = order.phone.replace(/[^0-9]/g, '');
    if (cleaned.startsWith('03')) {
      cleaned = '92' + cleaned.substring(1);
    } else if (cleaned.startsWith('3') && cleaned.length === 10) {
      cleaned = '92' + cleaned;
    }

    const message = [
      `Assalam-o-Alaikum ${order.customerName}!`,
      ``,
      `This is ROSHI’S Concierge & Master Tailor team regarding your custom tailoring request:`,
      `• *Article:* ${order.productName}`,
      `• *SKU / Article ID:* ${order.productSku}`,
      `• *Order Record:* ${order.id}`,
      ``,
      `We have received your custom measurements (${order.measurements.unit.toUpperCase()}):`,
      order.measurements.height ? `• Height: ${order.measurements.height}` : '',
      order.measurements.shoulder ? `• Shoulder: ${order.measurements.shoulder}` : '',
      order.measurements.bustChest ? `• Chest: ${order.measurements.bustChest}` : '',
      order.measurements.shirtKurtaLength ? `• Kurta Length: ${order.measurements.shirtKurtaLength}` : '',
      order.measurements.trouserLength ? `• Trouser Length: ${order.measurements.trouserLength}` : '',
      order.measurements.bottomAnkle ? `• Bottom / Paincha: ${order.measurements.bottomAnkle}` : '',
      ``,
      `We would like to confirm your measurement specifications and any special styling requests before our master artisans begin cutting the fabric.`,
      ``,
      `Please let us know if all details are correct. Thank you for choosing ROSHI’S!`,
    ]
      .filter(Boolean)
      .join('\n');

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    const waUrl = isMobile
      ? `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`
      : `https://web.whatsapp.com/send?phone=${cleaned}&text=${encodeURIComponent(message)}`;

    const link = document.createElement('a');
    link.href = waUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveNotes = (orderId: string) => {
    const notes = editingNotes[orderId];
    if (notes !== undefined) {
      updateCustomizedOrderNotes(orderId, notes);
      setEditingNotes((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  };

  const getStatusBadgeClass = (status: CustomizedOrderStatus) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Confirmed':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'In Stitching':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Completed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Cancelled':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-stone-100 text-stone-800 border-stone-300';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-xl bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center font-bold">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-stone-900 leading-tight">
                Customized Orders & Atelier Tailoring
              </h1>
              <p className="text-xs text-stone-500 font-sans">
                Permanent product linking: exact article photos, customer measurements, status workflow, and direct WhatsApp confirmation.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Men Wear badge */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
            Men Wear Articles: <strong>{stats.menWearCount}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            Pending Confirmation: <strong>{stats.pending}</strong>
          </span>
        </div>
      </div>

      {/* Stats Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] text-stone-500 font-medium uppercase tracking-wider block">Total Submissions</span>
          <span className="font-serif text-2xl font-bold text-stone-900 mt-1 block">{stats.total}</span>
          <span className="text-[11px] text-stone-400 mt-0.5 block">Across all categories</span>
        </div>

        <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 shadow-2xs">
          <span className="text-[11px] text-amber-700 font-bold uppercase tracking-wider block">Pending Review</span>
          <span className="font-serif text-2xl font-bold text-amber-900 mt-1 block">{stats.pending}</span>
          <span className="text-[11px] text-amber-700/80 mt-0.5 block">Requires WhatsApp call</span>
        </div>

        <div className="bg-purple-50/70 p-4 rounded-xl border border-purple-200 shadow-2xs">
          <span className="text-[11px] text-purple-700 font-bold uppercase tracking-wider block">In Stitching</span>
          <span className="font-serif text-2xl font-bold text-purple-900 mt-1 block">{stats.stitching}</span>
          <span className="text-[11px] text-purple-700/80 mt-0.5 block">With master tailors</span>
        </div>

        <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 shadow-2xs">
          <span className="text-[11px] text-emerald-700 font-bold uppercase tracking-wider block">Completed</span>
          <span className="font-serif text-2xl font-bold text-emerald-900 mt-1 block">{stats.completed}</span>
          <span className="text-[11px] text-emerald-700/80 mt-0.5 block">Ready or dispatched</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Status and Category Filter tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none text-xs">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap cursor-pointer transition-colors ${
              categoryFilter === 'all' ? 'bg-[#211C1D] text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            All Garments
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('men')}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              categoryFilter === 'men' ? 'bg-[#B91C1C] text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Men Wear ({stats.menWearCount})
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter('women')}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap cursor-pointer transition-colors ${
              categoryFilter === 'women' ? 'bg-[#B91C1C] text-white shadow-xs' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            Women Wear
          </button>

          <span className="w-px h-5 bg-stone-300 mx-1" />

          {/* Status selector */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium text-stone-700 cursor-pointer focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="In Stitching">In Stitching</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {/* Search */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer, phone, SKU, article..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Orders List / Cards */}
      <div className="space-y-4">
        {filteredOrders.map((order) => {
          const notesVal = editingNotes[order.id] !== undefined ? editingNotes[order.id] : order.adminNotes || '';
          const hasUnsavedNotes = editingNotes[order.id] !== undefined && editingNotes[order.id] !== (order.adminNotes || '');

          return (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-stone-200 shadow-2xs hover:shadow-md transition-shadow overflow-hidden p-5"
            >
              <div className="flex flex-col lg:flex-row items-start justify-between gap-5">
                {/* 1. ARTICLE SECTION (PROMINENT PRODUCT IMAGE & INFORMATION) */}
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {/* Exact Product Image */}
                  <div
                    className="relative w-24 h-32 sm:w-28 sm:h-36 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0 shadow-2xs group cursor-pointer"
                    onClick={() => setSelectedOrder(order)}
                    title="Click to view full measurements & high-res image"
                  >
                    <img
                      src={order.productImage}
                      alt={order.productName}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/65 text-white lg:inset-0 lg:bg-black/30 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Eye className="w-3.5 h-3.5 lg:w-5 lg:h-5 drop-shadow-md" />
                    </div>
                    <span className="absolute bottom-1 right-1 bg-[#211C1D]/80 text-white text-[9px] font-mono px-1.5 py-0.5 rounded">
                      Linked
                    </span>
                  </div>

                  {/* Article Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-[10px] font-mono font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
                        {order.id}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-[#B91C1C] border border-rose-200">
                        {order.productCategory.toUpperCase()} {order.productSubcategory ? `· ${order.productSubcategory}` : ''}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded">
                        SKU: {order.productSku}
                      </span>
                    </div>

                    <h3
                      className="font-serif text-base sm:text-lg font-bold text-stone-900 leading-tight truncate hover:text-[#B91C1C] cursor-pointer"
                      onClick={() => setSelectedOrder(order)}
                    >
                      {order.productName}
                    </h3>

                    <div className="flex items-center gap-3 mt-1.5 text-xs text-stone-600 flex-wrap">
                      <span>Article ID: <strong className="font-mono text-stone-900">{order.productId}</strong></span>
                      {order.selectedColor && (
                        <span>Color: <strong>{order.selectedColor}</strong></span>
                      )}
                      <span>Size: <strong className="text-[#B91C1C]">Customized (Atelier)</strong></span>
                      {order.productPrice > 0 && (
                        <span className="font-mono font-semibold text-stone-900">PKR {order.productPrice.toLocaleString()}</span>
                      )}
                    </div>

                    {/* Customer Information Block */}
                    <div className="mt-3 p-3 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="text-stone-500 text-[11px] block">Customer Information:</span>
                        <strong className="text-stone-900 font-serif text-sm block">
                          {order.customerName}
                        </strong>
                        <span className="font-mono text-stone-700 font-semibold text-xs">
                          {order.phone}
                        </span>
                      </div>

                      <div className="text-[11px] text-stone-500 sm:text-right">
                        <span>Submitted on:</span>
                        <strong className="text-stone-800 block">
                          {new Date(order.createdAt).toLocaleDateString('en-PK', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. STATUS & ACTIONS COLUMN */}
                <div className="w-full lg:w-72 shrink-0 flex flex-col gap-2.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-stone-100">
                  {/* Status Dropdown */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">Status:</span>
                    <select
                      value={order.status}
                      onChange={(e) => updateCustomizedOrderStatus(order.id, e.target.value as CustomizedOrderStatus)}
                      className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg border cursor-pointer focus:outline-none ${getStatusBadgeClass(
                        order.status
                      )}`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="In Stitching">In Stitching</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>

                  {/* Primary WhatsApp Contact Button */}
                  <button
                    type="button"
                    onClick={() => handleContactWhatsApp(order)}
                    className="w-full py-2.5 px-4 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                    title="Open WhatsApp chat with pre-filled measurements and article details"
                  >
                    <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
                    <span>Contact on WhatsApp</span>
                  </button>

                  {/* View Details Button */}
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="w-full py-2 px-4 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Complete Measurements</span>
                  </button>

                  {/* Delete button */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteModal({
                          isOpen: true,
                          orderId: order.id,
                          customerName: order.customerName,
                          productName: order.productName,
                        })
                      }
                      className="text-[11px] text-stone-400 hover:text-red-600 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove Record</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. MEASUREMENT HIGHLIGHTS & ADMIN NOTES */}
              <div className="mt-4 pt-3.5 border-t border-stone-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Measurement Highlights */}
                <div className="bg-[#FAF6F0] p-3 rounded-xl border border-[#C9AA72]/30">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-600 block mb-1.5">
                    Measurement Highlights ({order.measurements.unit.toUpperCase()}):
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 font-mono text-[11px] text-stone-800">
                    {order.measurements.shoulder && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Shoulder:</span><strong>{order.measurements.shoulder}</strong></div>
                    )}
                    {order.measurements.bustChest && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Chest:</span><strong>{order.measurements.bustChest}</strong></div>
                    )}
                    {order.measurements.shirtKurtaLength && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Kurta L:</span><strong>{order.measurements.shirtKurtaLength}</strong></div>
                    )}
                    {order.measurements.sleeveLength && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Sleeve:</span><strong>{order.measurements.sleeveLength}</strong></div>
                    )}
                    {order.measurements.trouserLength && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Trouser L:</span><strong>{order.measurements.trouserLength}</strong></div>
                    )}
                    {order.measurements.bottomAnkle && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Paincha:</span><strong>{order.measurements.bottomAnkle}</strong></div>
                    )}
                    {order.measurements.waist && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Waist:</span><strong>{order.measurements.waist}</strong></div>
                    )}
                    {order.measurements.height && (
                      <div><span className="text-stone-500 font-sans text-[10px] block">Height:</span><strong>{order.measurements.height}</strong></div>
                    )}
                  </div>
                  {order.specialInstructions && (
                    <p className="mt-2 text-[11px] text-stone-600 italic border-t border-[#C9AA72]/20 pt-1.5">
                      <strong>Notes:</strong> “{order.specialInstructions}”
                    </p>
                  )}
                </div>

                {/* Staff / Admin Notes */}
                <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-stone-600 block mb-1">
                      Staff / Tailor Internal Notes:
                    </span>
                    <input
                      type="text"
                      value={notesVal}
                      onChange={(e) =>
                        setEditingNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="Add notes e.g. Confirmed on call, +1 inch ease on collar, fabric dispatched..."
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>
                  {hasUnsavedNotes && (
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => handleSaveNotes(order.id)}
                        className="px-3 py-1 bg-[#211C1D] hover:bg-stone-900 text-white text-[11px] font-semibold rounded-lg flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3 h-3" />
                        <span>Save Notes</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="bg-white rounded-2xl border border-dashed border-stone-300 p-12 text-center">
            <Scissors className="w-12 h-12 text-stone-300 mx-auto mb-3" />
            <h3 className="font-serif text-lg font-bold text-stone-800">No customized orders match filter</h3>
            <p className="text-xs text-stone-500 mt-1">Try resetting the status filter or search query.</p>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* FULL MEASUREMENT DETAILS MODAL */}
      {/* ============================================================ */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/70 backdrop-blur-2xs">
          <div className="relative w-full max-w-2xl bg-[#FCFAF7] border border-[#211C1D]/20 shadow-2xl rounded-2xl p-4 sm:p-6 z-10 max-h-[92dvh] overflow-y-auto my-auto">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#211C1D]/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center shrink-0">
                  <Scissors className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-stone-900 truncate">
                    Customized Order #{selectedOrder.id}
                  </h3>
                  <span className="text-[11px] text-stone-500 uppercase tracking-wider block">
                    Bespoke Atelier Tailoring Sheet
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-stone-400 hover:text-stone-900 rounded-full hover:bg-stone-200/50 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Linked Article Banner with high-resolution image */}
            <div className="mt-4 bg-white p-3.5 sm:p-4 rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
              <img
                src={selectedOrder.productImage}
                alt={selectedOrder.productName}
                className="w-20 h-28 sm:w-24 sm:h-32 object-cover object-top rounded-lg border border-stone-200 shrink-0 shadow-2xs"
              />
              <div className="min-w-0 flex-1 text-xs">
                <span className="text-[10px] font-mono font-bold text-[#B91C1C] uppercase tracking-wider block mb-0.5">
                  Exact Customized Article
                </span>
                <h4 className="font-serif text-base font-bold text-stone-900 truncate">
                  {selectedOrder.productName}
                </h4>
                <div className="space-y-0.5 mt-1 text-stone-600">
                  <p>SKU: <strong className="font-mono text-stone-900">{selectedOrder.productSku}</strong></p>
                  <p>Product ID: <strong className="font-mono">{selectedOrder.productId}</strong></p>
                  <p>Category: <strong>{selectedOrder.productCategory}</strong> · {selectedOrder.productSubcategory || 'Custom'}</p>
                  {selectedOrder.selectedColor && <p>Color: <strong>{selectedOrder.selectedColor}</strong></p>}
                </div>
              </div>
            </div>

            {/* Customer Details */}
            <div className="mt-4 p-3.5 bg-stone-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-stone-500 text-[11px] block">Customer Name</span>
                <strong className="text-stone-900 font-serif text-sm">{selectedOrder.customerName}</strong>
              </div>
              <div className="sm:text-right">
                <span className="text-stone-500 text-[11px] block">WhatsApp / Phone</span>
                <strong className="font-mono text-stone-900">{selectedOrder.phone}</strong>
              </div>
            </div>

            {/* Full Measurement Matrix */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Full Measurement Specifications ({selectedOrder.measurements.unit.toUpperCase()}):
                </span>
                <span className="text-[11px] text-stone-500">Unit: {selectedOrder.measurements.unit}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {Object.entries({
                  'Height': selectedOrder.measurements.height,
                  'Shoulder (Tera)': selectedOrder.measurements.shoulder,
                  'Chest / Bust (Chhati)': selectedOrder.measurements.bustChest,
                  'Waist (Kamar)': selectedOrder.measurements.waist,
                  'Hip (Ghera/Kula)': selectedOrder.measurements.hip,
                  'Armhole (Mudha)': selectedOrder.measurements.armhole,
                  'Sleeve Length (Aasteen)': selectedOrder.measurements.sleeveLength,
                  'Upper Arm / Bicep': selectedOrder.measurements.upperArm,
                  'Wrist / Cuff': selectedOrder.measurements.wrist,
                  'Kurta / Shirt Length': selectedOrder.measurements.shirtKurtaLength,
                  'Trouser / Shalwar Length': selectedOrder.measurements.trouserLength,
                  'Thigh (Raan)': selectedOrder.measurements.thigh,
                  'Knee (Ghutna)': selectedOrder.measurements.knee,
                  'Bottom / Paincha Opening': selectedOrder.measurements.bottomAnkle,
                  'Other Measurements': selectedOrder.measurements.otherMeasurement,
                }).map(([label, val]) => (
                  <div key={label} className="bg-white p-2.5 rounded-lg border border-stone-200">
                    <span className="text-[10px] text-stone-500 block truncate">{label}</span>
                    <strong className="font-mono text-stone-900 text-xs">
                      {val ? `${val} ${selectedOrder.measurements.unit}` : 'Not Specified'}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            {selectedOrder.specialInstructions && (
              <div className="mt-4 p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs">
                <strong className="text-amber-900 block mb-0.5">Special Instructions / Notes from Customer:</strong>
                <p className="text-amber-800 italic">“{selectedOrder.specialInstructions}”</p>
              </div>
            )}

            {/* Modal Actions */}
            <div className="mt-6 pt-3 border-t border-stone-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => handleContactWhatsApp(selectedOrder)}
                className="w-full sm:w-auto px-4 py-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
                <span>Contact via WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-full sm:w-auto px-4 py-2.5 bg-[#211C1D] hover:bg-stone-900 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Close Sheet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-2xs">
          <div className="relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-stone-200 text-center">
            <h3 className="font-serif text-lg font-bold text-red-700 mb-1">
              Remove Customized Order?
            </h3>
            <p className="text-xs text-stone-600 mb-4">
              Are you sure you want to remove record <strong className="text-stone-900">#{deleteModal.orderId}</strong> for customer <strong className="text-stone-900">{deleteModal.customerName}</strong> ({deleteModal.productName})?
            </p>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ isOpen: false, orderId: '', customerName: '', productName: '' })}
                className="px-4 py-2 text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteCustomizedOrder(deleteModal.orderId);
                  setDeleteModal({ isOpen: false, orderId: '', customerName: '', productName: '' });
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
