import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Package,
  Layers,
  Sparkles,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { Product, ProductCategory } from '../../types';
import { ExportProductsModal } from './ExportProductsModal';
import { useStore } from '../../context/StoreContext';
import { normalizeWomenCategoryName } from '../../data/womenCategories';
import { resolveSubcategoryRepresentativeImage } from '../../data/categoryRepresentativeImages';

interface AdminProductsViewProps {
  products: Product[];
  onAddNewProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => void;
}

export const AdminProductsView: React.FC<AdminProductsViewProps> = ({
  products,
  onAddNewProduct,
  onEditProduct,
  onDeleteProduct,
}) => {
  const {
    showToast,
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  } = useStore();
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const resolverSources = {
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.isArchived) return false;
      const matchesDept = selectedDept === 'all' || p.category === selectedDept;
      const matchesSearch =
        search === '' ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.subcategory.toLowerCase().includes(search.toLowerCase()) ||
        (p.category === 'women' && normalizeWomenCategoryName(p.subcategory).toLowerCase().includes(search.toLowerCase())) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      return matchesDept && matchesSearch;
    });
  }, [products, selectedDept, search]);

  const departments = [
    { id: 'all', label: 'All Items' },
    { id: 'women', label: 'Women' },
    { id: 'western-wear', label: 'Western Wear' },
    { id: 'men', label: 'Men' },
    { id: 'kids', label: 'Kids' },
    { id: 'herbal-oil', label: 'Hair Care' },
    { id: 'accessories', label: 'Accessories' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Store Products
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            Showing {filteredProducts.length} of {products.length} products
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
          {/* Export Products Button - Clearly Visible & Responsive on All Devices */}
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            className="flex-1 sm:flex-initial py-3 px-4 sm:px-5 bg-white hover:bg-[#211C1D] active:bg-[#B91C1C] text-stone-900 hover:text-white border border-[#C9AA72]/60 hover:border-[#C9AA72] rounded-xl text-xs sm:text-sm font-bold shadow-2xs hover:shadow-md transition-all flex items-center justify-center gap-2 group cursor-pointer"
            title="Export products catalog as CSV or Excel spreadsheet"
            aria-label="Export Products"
          >
            <Download className="w-4 h-4 text-[#B91C1C] group-hover:text-[#C9AA72] group-hover:-translate-y-0.5 transition-transform shrink-0" />
            <span className="tracking-wide">Export Products</span>
            <span className="text-[10px] font-mono font-bold bg-[#C9AA72]/20 text-[#211C1D] group-hover:bg-[#C9AA72] group-hover:text-[#211C1D] px-1.5 py-0.5 rounded border border-[#C9AA72]/40">
              CSV / XLS
            </span>
          </button>

          {/* Prominent + Add Product Button */}
          <button
            type="button"
            onClick={onAddNewProduct}
            className="flex-1 sm:flex-initial py-3 px-5 sm:px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <Plus className="w-5 h-5 shrink-0" />
            <span>+ Add Product</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-stone-200">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product name, category, or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-[#B91C1C]"
          />
        </div>

        {/* Department Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {departments.map((d) => {
            const isActive = selectedDept === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setSelectedDept(d.id)}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#B91C1C] text-white shadow-2xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Visual Grid of Products */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center">
          <Package className="w-12 h-12 text-stone-300 mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-stone-700 mb-1">
            No products found
          </h3>
          <p className="text-xs text-stone-500 mb-4">
            Try adjusting your search keywords or category filters.
          </p>
          <button
            onClick={onAddNewProduct}
            className="py-2.5 px-5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-emerald-700 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Product</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filteredProducts.map((p) => {
            const isOutOfStock = p.stock <= 0;
            const isLowStock = p.stock > 0 && p.stock <= 3;
            const repSubImg = resolveSubcategoryRepresentativeImage(p.category, p.subcategory, resolverSources);

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col group"
              >
                {/* Product Image Frame */}
                <div className="relative aspect-[3/4] w-full bg-stone-100 overflow-hidden">
                  <img
                    src={p.images[0] || repSubImg}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />

                  {/* Stock Status Tag */}
                  <div className="absolute top-2.5 left-2.5">
                    {isOutOfStock ? (
                      <span className="text-[10px] font-bold px-2.5 py-1 bg-red-600 text-white rounded-full shadow-xs">
                        Out of Stock
                      </span>
                    ) : isLowStock ? (
                      <span className="text-[10px] font-bold px-2.5 py-1 bg-amber-500 text-white rounded-full shadow-xs">
                        Low: {p.stock} left
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-600 text-white rounded-full shadow-xs">
                        {p.stock} in stock
                      </span>
                    )}
                  </div>

                  {/* Category Pill */}
                  <div className="absolute top-2.5 right-2.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 bg-black/60 text-white rounded-full uppercase tracking-wider backdrop-blur-xs">
                      {p.category}
                    </span>
                  </div>
                </div>

                {/* Card Details */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-stone-500 uppercase tracking-wider truncate min-w-0">
                        <img
                          src={repSubImg}
                          alt={p.subcategory || p.category}
                          className="w-4 h-4 rounded-full object-cover object-top border border-stone-200 shrink-0"
                        />
                        <span className="truncate">
                          {p.category === 'women'
                            ? normalizeWomenCategoryName(p.subcategory)
                            : p.subcategory || p.collection}
                        </span>
                      </span>
                      {p.sku && (
                        <span className="font-mono text-[10px] font-medium text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded border border-stone-200 shrink-0">
                          {p.sku}
                        </span>
                      )}
                    </div>

                    <h3 className="font-serif font-bold text-stone-900 text-base line-clamp-1 mb-2">
                      {p.name}
                    </h3>

                    {/* Price */}
                    <div className="flex items-baseline gap-2 mb-4">
                      {p.salePrice ? (
                        <>
                          <span className="text-base font-bold text-[#B91C1C] font-mono">
                            PKR {p.salePrice.toLocaleString()}
                          </span>
                          <span className="text-xs text-stone-400 line-through font-mono">
                            PKR {p.price.toLocaleString()}
                          </span>
                        </>
                      ) : (
                        <span className="text-base font-bold text-stone-900 font-mono">
                          PKR {p.price.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons: Edit & Delete */}
                  <div className="flex items-center gap-2 pt-3 border-t border-stone-100">
                    <button
                      onClick={() => onEditProduct(p)}
                      className="flex-1 py-2 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => onDeleteProduct(p)}
                      className="py-2 px-3 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1"
                      title="Delete Product"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Export Products Modal */}
      <ExportProductsModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        products={products}
        filteredProducts={filteredProducts}
        filterDescription={
          selectedDept !== 'all'
            ? departments.find((d) => d.id === selectedDept)?.label
            : search.trim()
            ? `keyword "${search}"`
            : undefined
        }
      />
    </div>
  );
};
