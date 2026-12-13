import React, { useState } from 'react';
import {
  Boxes,
  Search,
  Plus,
  Minus,
  Check,
  AlertTriangle,
  Package,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { Product } from '../../types';
import { ExportProductsModal } from './ExportProductsModal';
import { normalizeWomenCategoryName } from '../../data/womenCategories';
import { useStore } from '../../context/StoreContext';
import { resolveSubcategoryRepresentativeImage } from '../../data/categoryRepresentativeImages';

interface AdminInventoryViewProps {
  products: Product[];
  onUpdateStock: (productId: string, newStock: number) => void;
}

export const AdminInventoryView: React.FC<AdminInventoryViewProps> = ({
  products,
  onUpdateStock,
}) => {
  const {
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  } = useStore();
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [search, setSearch] = useState('');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const resolverSources = {
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  };

  const filtered = products.filter((p) => {
    if (p.isArchived) return false;
    if (filter === 'out' && p.stock > 0) return false;
    if (filter === 'low' && (p.stock <= 0 || p.stock > (p.lowStockThreshold ?? 3))) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const lowCount = products.filter((p) => !p.isArchived && p.stock > 0 && p.stock <= (p.lowStockThreshold ?? 3)).length;
  const outCount = products.filter((p) => !p.isArchived && p.stock <= 0).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-stone-900">
              Inventory Stock Control
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 font-sans">
              Quickly check and update product quantities with the <strong className="text-stone-700">[+]</strong> and <strong className="text-stone-700">[-]</strong> buttons.
            </p>
          </div>

          {/* Export Products Button */}
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="py-2.5 px-4 bg-white hover:bg-[#211C1D] text-stone-900 hover:text-white border border-[#C9AA72]/60 hover:border-[#C9AA72] rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shrink-0 shadow-2xs hover:shadow-md group cursor-pointer"
            title="Download inventory report as CSV or Excel"
            aria-label="Export Products"
          >
            <Download className="w-4 h-4 text-[#B91C1C] group-hover:text-[#C9AA72] group-hover:-translate-y-0.5 transition-transform shrink-0" />
            <span>Export Products</span>
            <span className="text-[10px] font-mono font-bold bg-[#C9AA72]/20 text-[#211C1D] group-hover:bg-[#C9AA72] group-hover:text-[#211C1D] px-1.5 py-0.5 rounded border border-[#C9AA72]/40">
              CSV / XLS
            </span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <button
            onClick={() => setFilter('all')}
            className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all ${
              filter === 'all'
                ? 'bg-[#B91C1C] text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            All Products ({products.length})
          </button>

          <button
            onClick={() => setFilter('low')}
            className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              filter === 'low'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Low Stock ({lowCount})</span>
          </button>

          <button
            onClick={() => setFilter('out')}
            className={`py-2 px-3.5 rounded-xl text-xs font-bold transition-all ${
              filter === 'out'
                ? 'bg-red-600 text-white shadow-xs'
                : 'bg-red-50 text-red-800 hover:bg-red-100'
            }`}
          >
            Out of Stock ({outCount})
          </button>
        </div>
      </div>

      {/* Search Input */}
      <div className="bg-white p-3.5 rounded-xl border border-stone-200">
        <input
          type="text"
          placeholder="Search products to adjust stock..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-3.5 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-[#B91C1C]"
        />
      </div>

      {/* Inventory List */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs divide-y divide-stone-100">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-stone-500">
            <Boxes className="w-12 h-12 text-stone-300 mx-auto mb-2" />
            <p className="text-sm font-medium">No inventory items match your filter.</p>
          </div>
        ) : (
          filtered.map((product) => {
            const isOut = product.stock <= 0;
            const threshold = product.lowStockThreshold ?? 3;
            const isLow = product.stock > 0 && product.stock <= threshold;
            const repSubImg = resolveSubcategoryRepresentativeImage(
              product.category,
              product.subcategory,
              resolverSources
            );

            return (
              <div
                key={product.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-stone-50/80 transition-colors"
              >
                {/* Product Info */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <img
                    src={product.images[0] || repSubImg}
                    alt={product.name}
                    className="w-14 h-18 rounded-xl object-cover bg-stone-100 border border-stone-200 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold text-stone-400 mb-0.5 max-w-full">
                      <img
                        src={repSubImg}
                        alt={product.subcategory || product.category}
                        className="w-4 h-4 rounded-full object-cover object-top border border-stone-200 shrink-0"
                      />
                      <span className="truncate">
                        {product.category} · {product.category === 'women' ? normalizeWomenCategoryName(product.subcategory) : product.subcategory}
                      </span>
                    </span>
                    <h4 className="font-serif font-bold text-stone-900 text-sm sm:text-base truncate">
                      {product.name}
                    </h4>
                    <p className="text-xs text-stone-500 font-mono mt-0.5">
                      PKR {product.price.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Stock Controls */}
                <div className="flex items-center gap-4 shrink-0">
                  {/* Stock Status Badge */}
                  <div>
                    {isOut ? (
                      <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full">
                        Out of Stock
                      </span>
                    ) : isLow ? (
                      <span className="text-xs font-bold px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>Low Stock (≤{threshold})</span>
                      </span>
                    ) : (
                      <span className="text-xs font-bold px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full">
                        In Stock
                      </span>
                    )}
                  </div>

                  {/* 1-Click Plus / Minus Stepper */}
                  <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-xl border border-stone-200">
                    <button
                      onClick={() => onUpdateStock(product.id, Math.max(0, product.stock - 1))}
                      disabled={product.stock <= 0}
                      className="w-8 h-8 rounded-lg bg-white hover:bg-stone-200 text-stone-700 flex items-center justify-center font-bold text-sm shadow-xs transition-colors disabled:opacity-40"
                      title="Decrease Stock by 1"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <span className="w-10 text-center font-mono font-bold text-sm text-stone-900">
                      {product.stock}
                    </span>

                    <button
                      onClick={() => onUpdateStock(product.id, product.stock + 1)}
                      className="w-8 h-8 rounded-lg bg-white hover:bg-stone-200 text-stone-700 flex items-center justify-center font-bold text-sm shadow-xs transition-colors"
                      title="Increase Stock by 1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Export Inventory Products Modal */}
      <ExportProductsModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        products={products}
        filteredProducts={filtered}
        filterDescription={
          filter === 'low'
            ? 'Low stock products'
            : filter === 'out'
            ? 'Out of stock products'
            : search.trim()
            ? `Search keyword "${search}"`
            : undefined
        }
      />
    </div>
  );
};
