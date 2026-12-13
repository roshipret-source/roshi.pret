import React, { useState } from 'react';
import { BarChart3, TrendingUp, ShoppingBag, DollarSign, Award, MapPin, Download } from 'lucide-react';
import { Order, Product } from '../../types';
import { SalesTrendsChart } from './SalesTrendsChart';
import { ExportProductsModal } from './ExportProductsModal';

interface AdminReportsViewProps {
  orders: Order[];
  products: Product[];
}

export const AdminReportsView: React.FC<AdminReportsViewProps> = ({
  orders,
  products,
}) => {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = orders.length;
  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  // Calculate top items
  const productSalesMap = new Map<string, { name: string; count: number; revenue: number; image?: string }>();

  orders.forEach((o) => {
    o.items.forEach((it) => {
      const existing = productSalesMap.get(it.name);
      if (existing) {
        existing.count += it.quantity;
        existing.revenue += it.price * it.quantity;
      } else {
        productSalesMap.set(it.name, {
          name: it.name,
          count: it.quantity,
          revenue: it.price * it.quantity,
          image: it.image,
        });
      }
    });
  });

  const topProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Group by City
  const cityMap = new Map<string, number>();
  orders.forEach((o) => {
    const city = o.customer.city || 'Other';
    cityMap.set(city, (cityMap.get(city) || 0) + 1);
  });

  const cityList = Array.from(cityMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Sales & Reports
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            Simple overview of your store's sales and popular products
          </p>
        </div>

        {/* Export Products Button */}
        <button
          type="button"
          onClick={() => setIsExportModalOpen(true)}
          className="py-2.5 px-4 bg-white hover:bg-[#211C1D] text-stone-900 hover:text-white border border-[#C9AA72]/60 hover:border-[#C9AA72] rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shrink-0 shadow-2xs hover:shadow-md group cursor-pointer"
          title="Export products catalog as CSV or Excel"
          aria-label="Export Products"
        >
          <Download className="w-4 h-4 text-[#B91C1C] group-hover:text-[#C9AA72] group-hover:-translate-y-0.5 transition-transform shrink-0" />
          <span>Export Products</span>
          <span className="text-[10px] font-mono font-bold bg-[#C9AA72]/20 text-[#211C1D] group-hover:bg-[#C9AA72] group-hover:text-[#211C1D] px-1.5 py-0.5 rounded border border-[#C9AA72]/40">
            CSV / XLS
          </span>
        </button>
      </div>

      {/* Visual Sales Trends Chart (Recharts) */}
      <SalesTrendsChart orders={orders} products={products} />

      {/* 3 Large Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
            <DollarSign className="w-5 h-5" />
          </div>
          <span className="text-xs text-stone-500 uppercase tracking-wider font-semibold block mb-1">
            Total Revenue
          </span>
          <span className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 font-mono">
            PKR {totalRevenue.toLocaleString()}
          </span>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-3">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <span className="text-xs text-stone-500 uppercase tracking-wider font-semibold block mb-1">
            Total Orders Completed
          </span>
          <span className="text-2xl sm:text-3xl font-serif font-bold text-stone-900">
            {totalOrders}
          </span>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center mb-3">
            <TrendingUp className="w-5 h-5" />
          </div>
          <span className="text-xs text-stone-500 uppercase tracking-wider font-semibold block mb-1">
            Average Order Value
          </span>
          <span className="text-2xl sm:text-3xl font-serif font-bold text-stone-900 font-mono">
            PKR {avgOrderValue.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            <h3 className="font-serif font-bold text-lg text-stone-900">
              Best Selling Products
            </h3>
          </div>

          <div className="divide-y divide-stone-100">
            {topProducts.length === 0 ? (
              <p className="text-xs text-stone-500 py-4">No sales data yet.</p>
            ) : (
              topProducts.map((p, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-700 flex items-center justify-center text-xs font-bold shrink-0">
                      {idx + 1}
                    </span>
                    {p.image && (
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-10 h-12 rounded-lg object-cover bg-stone-100 shrink-0"
                      />
                    )}
                    <span className="font-serif font-bold text-sm text-stone-900 truncate">
                      {p.name}
                    </span>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-bold text-emerald-700 block">
                      {p.count} sold
                    </span>
                    <span className="text-[11px] text-stone-500 font-mono">
                      PKR {p.revenue.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Cities */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#B91C1C]" />
            <h3 className="font-serif font-bold text-lg text-stone-900">
              Orders by City
            </h3>
          </div>

          <div className="space-y-3">
            {cityList.length === 0 ? (
              <p className="text-xs text-stone-500 py-4">No location data yet.</p>
            ) : (
              cityList.map(([city, count], idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-stone-800">{city}</span>
                    <span className="text-stone-500">{count} orders</span>
                  </div>
                  <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B91C1C] rounded-full"
                      style={{
                        width: `${Math.round((count / totalOrders) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Export Products Modal */}
      <ExportProductsModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        products={products}
      />
    </div>
  );
};
