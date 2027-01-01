import React, { useState } from 'react';
import {
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle,
  XCircle,
  Phone,
  MapPin,
  CreditCard,
  Banknote,
  Building,
} from 'lucide-react';
import { Order, OrderStatus } from '../../types';

interface AdminOrdersViewProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
}

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({
  orders,
  onUpdateStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'new') return o.status === 'Pending' || o.status === 'Confirmed';
    if (statusFilter === 'processing') return o.status === 'Processing' || o.status === 'Packed';
    if (statusFilter === 'shipped') return o.status === 'Shipped';
    if (statusFilter === 'delivered') return o.status === 'Delivered';
    if (statusFilter === 'cancelled') return o.status === 'Cancelled' || o.status === 'Returned';
    return true;
  });

  const filterTabs = [
    { id: 'all', label: 'All Orders', count: orders.length },
    {
      id: 'new',
      label: 'New Orders',
      count: orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed').length,
    },
    {
      id: 'processing',
      label: 'Processing',
      count: orders.filter((o) => o.status === 'Processing' || o.status === 'Packed').length,
    },
    {
      id: 'shipped',
      label: 'Shipped',
      count: orders.filter((o) => o.status === 'Shipped').length,
    },
    {
      id: 'delivered',
      label: 'Delivered',
      count: orders.filter((o) => o.status === 'Delivered').length,
    },
    {
      id: 'cancelled',
      label: 'Cancelled',
      count: orders.filter((o) => o.status === 'Cancelled' || o.status === 'Returned').length,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="font-serif text-2xl font-bold text-stone-900">
          Customer Orders
        </h2>
        <p className="text-xs sm:text-sm text-stone-500 font-sans">
          Click the simple buttons below to update delivery status
        </p>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mt-4 overflow-x-auto pb-1">
          {filterTabs.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#B91C1C] text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <ShoppingBag className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-stone-700">
            No orders in this category
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            New customer orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-2xs hover:shadow-md transition-all space-y-4"
              >
                {/* Top Row: Order ID, Date, Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-stone-100">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-mono font-bold text-stone-900 bg-stone-100 px-3 py-1 rounded-lg">
                      {order.id}
                    </span>
                    <span className="text-xs text-stone-500">
                      {new Date(order.createdAt).toLocaleDateString('en-PK', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                        order.status === 'Delivered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : order.status === 'Shipped'
                          ? 'bg-blue-100 text-blue-800'
                          : order.status === 'Processing'
                          ? 'bg-purple-100 text-purple-800'
                          : order.status === 'Cancelled'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* Middle Row: Customer Info & Items */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Customer & Address */}
                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-200/80 space-y-2 text-xs">
                    <h4 className="font-bold text-stone-800 text-sm">
                      {order.customer.fullName}
                    </h4>
                    <div className="flex items-center gap-1.5 text-stone-600 font-mono">
                      <Phone className="w-3.5 h-3.5 text-stone-400" />
                      <span>{order.customer.phone}</span>
                    </div>
                    <div className="flex items-start gap-1.5 text-stone-600">
                      <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                      <span>
                        {order.customer.addressLine1}, {order.customer.city}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-stone-200">
                      <span className="font-semibold text-stone-700">Payment:</span>
                      <span className="capitalize font-mono font-medium text-stone-800">
                        {order.paymentMethod === 'cod'
                          ? 'Cash on Delivery'
                          : order.paymentMethod === 'bank_transfer'
                          ? 'Bank Transfer'
                          : 'Online Card'}
                      </span>
                    </div>
                  </div>

                  {/* Items Ordered */}
                  <div className="bg-stone-50 p-4 rounded-xl border border-stone-200/80 space-y-2">
                    <h4 className="font-bold text-stone-800 text-xs uppercase tracking-wider mb-2">
                      Items Ordered ({order.items.length})
                    </h4>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {order.items.map((it, idx) => (
                        <div key={idx} className="flex items-center gap-2.5 text-xs">
                          <img
                            src={it.image}
                            alt={it.name}
                            className="w-10 h-10 rounded-lg object-cover bg-stone-200 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-stone-900 truncate">
                              {it.name}
                            </p>
                            <p className="text-[11px] text-stone-500">
                              Qty: {it.quantity} {it.size ? `· Size: ${it.size}` : ''}
                              {it.packagingType ? ` · Packaging: ${it.packagingType}` : ''}
                              {it.sku ? ` · SKU: ${it.sku}` : ''}
                            </p>
                            {it.customizedMeasurements && (
                              <details className="mt-1 text-[10px] bg-amber-50 p-1.5 border border-amber-200 rounded">
                                <summary className="cursor-pointer font-semibold text-[#B91C1C]">
                                  View Custom Measurements ({it.customizedMeasurements.unit})
                                </summary>
                                <div className="mt-1 text-stone-600 grid grid-cols-2 gap-1 font-mono">
                                  {it.customizedMeasurements.fullName && <span>Client: {it.customizedMeasurements.fullName}</span>}
                                  {it.customizedMeasurements.phone && <span>WhatsApp: {it.customizedMeasurements.phone}</span>}
                                  {it.customizedMeasurements.height && <span>Height: {it.customizedMeasurements.height}</span>}
                                  {it.customizedMeasurements.shoulder && <span>Shoulder: {it.customizedMeasurements.shoulder}</span>}
                                  {it.customizedMeasurements.bustChest && <span>Chest: {it.customizedMeasurements.bustChest}</span>}
                                  {it.customizedMeasurements.waist && <span>Waist: {it.customizedMeasurements.waist}</span>}
                                  {it.customizedMeasurements.hip && <span>Hip: {it.customizedMeasurements.hip}</span>}
                                  {it.customizedMeasurements.shirtKurtaLength && <span>Length: {it.customizedMeasurements.shirtKurtaLength}</span>}
                                  {it.customizedMeasurements.trouserLength && <span>Trouser: {it.customizedMeasurements.trouserLength}</span>}
                                  {it.customizedMeasurements.specialInstructions && (
                                    <span className="col-span-2 text-stone-700 font-sans italic">
                                      Notes: {it.customizedMeasurements.specialInstructions}
                                    </span>
                                  )}
                                </div>
                              </details>
                            )}
                          </div>
                          <span className="font-mono font-bold text-stone-800 shrink-0">
                            PKR {(it.price * it.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-sm font-bold">
                      <span className="text-stone-700">Total Bill:</span>
                      <span className="text-[#B91C1C] font-mono text-base">
                        PKR {order.total.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Quick Status Change Buttons */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-stone-500 font-medium">
                    Change order status:
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onUpdateStatus(order.id, 'Processing')}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        order.status === 'Processing'
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:border-purple-400 hover:bg-purple-50'
                      }`}
                    >
                      Processing
                    </button>

                    <button
                      onClick={() => onUpdateStatus(order.id, 'Shipped')}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        order.status === 'Shipped'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:border-blue-400 hover:bg-blue-50'
                      }`}
                    >
                      Shipped
                    </button>

                    <button
                      onClick={() => onUpdateStatus(order.id, 'Delivered')}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        order.status === 'Delivered'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:border-emerald-400 hover:bg-emerald-50'
                      }`}
                    >
                      Delivered
                    </button>

                    <button
                      onClick={() => onUpdateStatus(order.id, 'Cancelled')}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                        order.status === 'Cancelled'
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:border-red-400 hover:bg-red-50'
                      }`}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
