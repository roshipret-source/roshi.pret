import React, { useState } from 'react';
import { Tag, Plus, Trash2, Check, X, Percent, Calendar } from 'lucide-react';
import { Coupon } from '../../types';

interface AdminOffersViewProps {
  coupons: Coupon[];
  onAddCoupon: (coupon: Coupon) => void;
  onToggleActive: (code: string) => void;
  onDeleteCoupon: (coupon: Coupon) => void;
}

export const AdminOffersView: React.FC<AdminOffersViewProps> = ({
  coupons,
  onAddCoupon,
  onToggleActive,
  onDeleteCoupon,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number | ''>(15);
  const [minimumSpend, setMinimumSpend] = useState<number | ''>(3000);
  const [expiryDate, setExpiryDate] = useState('2026-12-31');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !discountValue) return;

    onAddCoupon({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minimumSpend: Number(minimumSpend) || 0,
      active: true,
      expiryDate,
      usedCount: 0,
    });

    setCode('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Offers & Coupons
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            Create discount promo codes that customers can enter during checkout
          </p>
        </div>

        <button
          onClick={() => setIsAdding(true)}
          className="py-3 px-5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          <span>+ Create New Coupon</span>
        </button>
      </div>

      {/* Add Coupon Form */}
      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl border-2 border-emerald-500 shadow-md space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-lg text-stone-900">
              Create New Discount Voucher
            </h3>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="p-1 text-stone-400 hover:text-stone-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Coupon Code *
              </label>
              <input
                type="text"
                placeholder="e.g. SUMMER20"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-mono uppercase"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (PKR)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Discount Value *
              </label>
              <input
                type="number"
                placeholder="e.g. 20"
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Min. Spend (PKR)
              </label>
              <input
                type="number"
                placeholder="e.g. 3000"
                value={minimumSpend}
                onChange={(e) => setMinimumSpend(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="py-2.5 px-4 text-xs font-semibold text-stone-600 hover:bg-stone-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="py-2.5 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs"
            >
              Save Coupon
            </button>
          </div>
        </form>
      )}

      {/* Coupons List Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {coupons.map((c) => (
          <div
            key={c.code}
            className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
              c.active
                ? 'bg-white border-stone-200 shadow-2xs hover:shadow-md'
                : 'bg-stone-50 border-stone-200 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-base font-mono font-bold tracking-wider px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-lg">
                  {c.code}
                </span>

                <button
                  onClick={() => onToggleActive(c.code)}
                  className={`text-xs font-bold px-2.5 py-1 rounded-full transition-colors ${
                    c.active
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {c.active ? 'Active' : 'Turned Off'}
                </button>
              </div>

              <div className="space-y-1 text-xs text-stone-600 font-sans mb-4">
                <p className="font-semibold text-stone-900 text-sm">
                  {c.discountType === 'percentage'
                    ? `${c.discountValue}% OFF`
                    : `PKR ${c.discountValue} OFF`}
                </p>
                <p>Minimum Order: PKR {c.minimumSpend.toLocaleString()}</p>
                <p className="text-[11px] text-stone-400">Used {c.usedCount} times</p>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
              <button
                onClick={() => onToggleActive(c.code)}
                className="text-xs font-semibold text-stone-700 hover:text-[#B91C1C]"
              >
                {c.active ? 'Click to Deactivate' : 'Click to Activate'}
              </button>

              <button
                onClick={() => onDeleteCoupon(c)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                title="Delete Coupon"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
