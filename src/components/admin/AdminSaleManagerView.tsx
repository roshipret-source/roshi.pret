import React, { useState, useRef, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product, SalePageSettings } from '../../types';
import {
  uploadMediaPermanently,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import {
  Tag,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  CheckCircle2,
  Upload,
  Camera,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ExternalLink,
  Flame,
  Percent,
  Search,
  SlidersHorizontal,
  X,
  Maximize2,
  Sparkles,
  AlertCircle,
  HelpCircle,
  Layers,
} from 'lucide-react';

export const AdminSaleManagerView: React.FC = () => {
  const {
    products,
    salePageSettings,
    batchUpdateProducts,
    updateSalePageSettings,
    showToast,
    navigate,
  } = useStore();

  // Local working copy of all products
  const [localProducts, setLocalProducts] = useState<Product[]>(() => {
    return products ? [...products] : [];
  });

  // Local copy of page settings
  const [settings, setSettings] = useState<SalePageSettings>(() => {
    return (
      salePageSettings || {
        pageTitle: "ROSHI'S SALE",
        pageSubtitle: "All available sale products across every collection, presented together in one unified shopping edit.",
        topAnnouncement: "LIMITED TIME: Flat 30% to 50% Off across Select Pret, Luxury Silks & Western Wear!",
        announcementEnabled: true,
        showSaleProducts: true,
        saleProductsTitle: "ALL SALE PRODUCTS",
        saleDiscountFilter: 'all',
      }
    );
  });

  // Active admin manager tab
  const [activeTab, setActiveTab] = useState<'sale-products' | 'add-products' | 'settings'>('sale-products');

  // Search & Filter in active sale list
  const [saleSearch, setSaleSearch] = useState('');
  const [saleCategoryFilter, setSaleCategoryFilter] = useState<string>('all');

  // Search & Filter in "Add Products" catalog
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<string>('all');

  // Saving & Image upload state
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activePreviewImage, setActivePreviewImage] = useState<string | null>(null);
  const [uploadingProductId, setUploadingProductId] = useState<string | null>(null);

  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const cameraInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  // Helper: check if a product is currently on sale
  const isProductOnSale = (p: Product): boolean => {
    if (p.isArchived) return false;
    if (p.isOnSale === false) return false; // explicitly removed
    if (p.isOnSale === true) return true; // explicitly added
    // Fallback for pre-existing catalog items with sale price or badge
    return Boolean(
      (typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price) ||
      p.badge === 'SALE'
    );
  };

  // Products currently marked ON SALE
  const activeSaleProducts = useMemo(() => {
    let list = localProducts.filter((p) => isProductOnSale(p));

    if (saleSearch.trim()) {
      const q = saleSearch.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.subcategory && p.subcategory.toLowerCase().includes(q))
      );
    }

    if (saleCategoryFilter !== 'all') {
      list = list.filter((p) => p.category === saleCategoryFilter);
    }

    // Sort by saleOrder if set, else maintain catalog sequence
    return list.sort((a, b) => {
      const orderA = a.saleOrder ?? 9999;
      const orderB = b.saleOrder ?? 9999;
      return orderA - orderB;
    });
  }, [localProducts, saleSearch, saleCategoryFilter]);

  // Products available in catalog to be added to sale
  const availableCatalogProducts = useMemo(() => {
    let list = localProducts.filter((p) => !p.isArchived && !isProductOnSale(p));

    if (catalogSearch.trim()) {
      const q = catalogSearch.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.subcategory && p.subcategory.toLowerCase().includes(q))
      );
    }

    if (catalogCategoryFilter !== 'all') {
      list = list.filter((p) => p.category === catalogCategoryFilter);
    }

    return list;
  }, [localProducts, catalogSearch, catalogCategoryFilter]);

  // Statistics
  const totalOnSaleCount = useMemo(() => {
    return localProducts.filter((p) => isProductOnSale(p)).length;
  }, [localProducts]);

  const publishedOnSaleCount = useMemo(() => {
    return localProducts.filter((p) => isProductOnSale(p) && p.salePublished !== false).length;
  }, [localProducts]);

  // Toggle ON SALE status
  const handleToggleOnSale = (productId: string, markOnSale: boolean, customDiscountPct?: number) => {
    setLocalProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;

        if (markOnSale) {
          const discountPct = customDiscountPct || 30;
          const discountedPrice = Math.max(1, Math.round(p.price * (1 - discountPct / 100)));
          return {
            ...p,
            isOnSale: true,
            salePublished: true,
            salePrice: p.salePrice && p.salePrice < p.price ? p.salePrice : discountedPrice,
            badge: 'SALE' as const,
            saleOrder: p.saleOrder || totalOnSaleCount + 1,
          };
        } else {
          // Remove from sale without deleting from original category
          return {
            ...p,
            isOnSale: false,
            salePublished: false,
            badge: p.badge === 'SALE' ? undefined : p.badge,
          };
        }
      })
    );

    if (markOnSale) {
      showToast('Product added to SALE page with 30% discount. Click "Save Changes" to save permanently.', 'success');
    } else {
      showToast('Product removed from SALE page. Product remains active in its original category.', 'info');
    }
  };

  // Toggle Publish / Unpublish on SALE page
  const handleTogglePublished = (productId: string) => {
    setLocalProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const currentPub = p.salePublished !== false;
        return {
          ...p,
          salePublished: !currentPub,
        };
      })
    );
  };

  // Update sale price or original price
  const handleUpdatePrice = (productId: string, field: 'price' | 'salePrice', val: number) => {
    if (isNaN(val) || val < 0) return;
    setLocalProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        return {
          ...p,
          [field]: val,
        };
      })
    );
  };

  // Apply percentage discount preset
  const handleApplyPresetDiscount = (productId: string, pct: number) => {
    setLocalProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const newSalePrice = Math.max(1, Math.round(p.price * (1 - pct / 100)));
        return {
          ...p,
          salePrice: newSalePrice,
          isOnSale: true,
          salePublished: p.salePublished !== false,
          badge: 'SALE' as const,
        };
      })
    );
    showToast(`Applied ${pct}% discount to product.`, 'info');
  };

  // Reorder sale product
  const handleMoveSaleOrder = (productId: string, direction: 'up' | 'down') => {
    const currentIndex = activeSaleProducts.findIndex((p) => p.id === productId);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= activeSaleProducts.length) return;

    const targetProduct = activeSaleProducts[targetIndex];

    setLocalProducts((prev) => {
      const copy = [...prev];
      const p1 = copy.find((p) => p.id === productId);
      const p2 = copy.find((p) => p.id === targetProduct.id);
      if (p1 && p2) {
        const order1 = p1.saleOrder || currentIndex + 1;
        const order2 = p2.saleOrder || targetIndex + 1;
        p1.saleOrder = order2;
        p2.saleOrder = order1;
      }
      return copy;
    });
  };

  // Upload / Replace Product Image
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file (JPG, PNG, WEBP, or HEIC).', 'error');
      e.target.value = '';
      return;
    }

    setUploadingProductId(productId);
    try {
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'product',
        entityId: productId,
        profile: 'product',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);

      setLocalProducts((prev) =>
        prev.map((p) => {
          if (p.id !== productId) return p;
          const currentImages = Array.isArray(p.images) ? [...p.images] : [];
          if (currentImages.length > 0) {
            currentImages[0] = permanentUrl;
          } else {
            currentImages.push(permanentUrl);
          }
          return {
            ...p,
            images: currentImages,
          };
        })
      );
      showToast(
        optSummary
          ? `Image saved! ${formatOptimizationNotice(optSummary)} · Click "Save Changes" to save all edits.`
          : 'Image uploaded permanently to cloud storage! Click "Save Changes" to save all edits.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to upload image.', 'error');
    } finally {
      setUploadingProductId(null);
      e.target.value = '';
    }
  };

  // Save All Changes Permanently
  const handleSaveAll = async () => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      // 1. Save all product updates (sale status, prices, order, images) to server database
      const productsOk = await batchUpdateProducts(localProducts);
      if (!productsOk) {
        // batchUpdateProducts already shows the exact error toast; do not fake success.
        return;
      }

      // 2. Save page settings (title, subtitle, announcement)
      updateSalePageSettings(settings);
      setSaveSuccess(true);
      showToast('All SALE products and settings saved permanently to cloud database!', 'success');
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error('Failed to save SALE settings:', err);
      showToast(err?.message || 'Failed to save changes to the server database. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const CATEGORY_OPTIONS = [
    { id: 'all', label: 'All Categories' },
    { id: 'women', label: 'Women' },
    { id: 'western-wear', label: 'Western Wear' },
    { id: 'men', label: 'Men' },
    { id: 'kids', label: 'Kids' },
    { id: 'herbal-oil', label: 'Hair Care' },
    { id: 'accessories', label: 'Other Accessories' },
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* 1. Header Banner with Primary Actions */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 border border-[#B91C1C]/20">
              <Percent className="w-3 h-3 text-[#B91C1C]" />
              SALE Section
            </span>
            <span className="text-xs text-stone-500 font-mono">
              Unified Storefront Management
            </span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
            SALE Products & Display Management
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans mt-1 max-w-2xl">
            Control which products are featured on the unified customer SALE page. Only products marked as ON SALE will appear. Removing a product from SALE keeps it completely safe and active in its original category.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => navigate('sale')}
            className="py-2.5 px-3.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer border border-stone-200"
            title="Preview Customer SALE Page"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>View Live SALE Page</span>
          </button>

          <button
            onClick={handleSaveAll}
            disabled={isSaving}
            className="py-2.5 px-5 bg-gradient-to-r from-[#B91C1C] to-[#881313] hover:from-[#d32222] hover:to-[#991515] text-white rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving to Cloud...</span>
              </>
            ) : saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>Saved Permanently!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-sans uppercase tracking-wider text-stone-500 font-medium">
            Total on Sale
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-mono text-2xl font-bold text-stone-900">{totalOnSaleCount}</span>
            <span className="text-xs text-stone-500">Products</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-sans uppercase tracking-wider text-stone-500 font-medium">
            Published on Store
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-mono text-2xl font-bold text-emerald-700">{publishedOnSaleCount}</span>
            <span className="text-xs text-stone-500">Live</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-sans uppercase tracking-wider text-stone-500 font-medium">
            Hidden / Unpublished
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-mono text-2xl font-bold text-amber-700">
              {totalOnSaleCount - publishedOnSaleCount}
            </span>
            <span className="text-xs text-stone-500">Draft</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs">
          <span className="text-[11px] font-sans uppercase tracking-wider text-stone-500 font-medium">
            Eligible Catalog
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-mono text-2xl font-bold text-stone-900">
              {availableCatalogProducts.length}
            </span>
            <span className="text-xs text-stone-500">Available</span>
          </div>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('sale-products')}
          className={`py-2 px-3.5 sm:px-4 rounded-xl text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'sale-products'
              ? 'bg-[#B91C1C] text-white shadow-2xs'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          <Percent className="w-3.5 h-3.5" />
          <span>Active Sale Products ({totalOnSaleCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('add-products')}
          className={`py-2 px-3.5 sm:px-4 rounded-xl text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'add-products'
              ? 'bg-[#B91C1C] text-white shadow-2xs'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Products to Sale ({availableCatalogProducts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`py-2 px-3.5 sm:px-4 rounded-xl text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'settings'
              ? 'bg-[#B91C1C] text-white shadow-2xs'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Page Settings</span>
        </button>
      </div>

      {/* 4. Tab Content 1: Active Sale Products */}
      {activeTab === 'sale-products' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search sale products by name or SKU..."
                value={saleSearch}
                onChange={(e) => setSaleSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-hidden focus:border-[#B91C1C]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-stone-500 whitespace-nowrap">Filter Category:</span>
              <select
                value={saleCategoryFilter}
                onChange={(e) => setSaleCategoryFilter(e.target.value)}
                className="bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-2 text-xs text-stone-800 focus:outline-hidden focus:border-[#B91C1C] cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Sale Products List */}
          {activeSaleProducts.length > 0 ? (
            <div className="space-y-3">
              {activeSaleProducts.map((product, index) => {
                const isPublished = product.salePublished !== false;
                const hasSalePrice = typeof product.salePrice === 'number' && product.salePrice < product.price;
                const discountPct = hasSalePrice
                  ? Math.round(((product.price - product.salePrice!) / product.price) * 100)
                  : 0;

                const isItemUploading = uploadingProductId === product.id;

                return (
                  <div
                    key={product.id}
                    className={`bg-white rounded-2xl border p-4 sm:p-5 transition-all shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                      isPublished ? 'border-stone-200' : 'border-dashed border-stone-300 opacity-80'
                    }`}
                  >
                    {/* Left: Product Thumbnail & Image Upload */}
                    <div className="flex items-start gap-3.5 min-w-0 w-full md:w-auto">
                      <div className="relative w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0 group">
                        <img
                          src={product.images[0] || 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80'}
                          alt={product.name}
                          className="w-full h-full object-cover object-top"
                        />
                        {/* Preview button (always accessible on touch, full overlay on hover desktop) */}
                        <button
                          type="button"
                          onClick={() => setActivePreviewImage(product.images[0])}
                          className="absolute bottom-1 right-1 p-1.5 rounded-md bg-black/70 text-white lg:inset-0 lg:rounded-none lg:bg-black/40 flex items-center justify-center lg:opacity-0 lg:group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Preview full size"
                        >
                          <Maximize2 className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
                        </button>
                      </div>

                      {/* Info & Badges */}
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 text-[10px] font-mono uppercase font-semibold">
                            {product.category}
                          </span>
                          {product.subcategory && (
                            <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-600 text-[10px] font-sans">
                              {product.subcategory}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isPublished
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-stone-100 text-stone-500 border border-stone-200'
                            }`}
                          >
                            {isPublished ? 'Published on Sale' : 'Hidden from Sale'}
                          </span>
                        </div>

                        <h4 className="font-serif text-base font-bold text-stone-900 leading-tight break-words">
                          {product.name}
                        </h4>
                        <p className="text-[11px] text-stone-400 font-mono">
                          SKU: {product.sku}
                        </p>

                        {/* Image replace buttons (Gallery + Camera) */}
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <input
                            ref={(el) => {
                              fileInputRefs.current[product.id] = el;
                            }}
                            type="file"
                            accept="image/*,.heic,.heif"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, product.id)}
                          />
                          <input
                            ref={(el) => {
                              cameraInputRefs.current[product.id] = el;
                            }}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, product.id)}
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRefs.current[product.id]?.click()}
                            disabled={isItemUploading}
                            className="text-[11px] text-[#B91C1C] hover:text-[#881313] font-medium flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Upload className="w-3 h-3" />
                            <span>{isItemUploading ? 'Uploading Image...' : 'Replace Image'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => cameraInputRefs.current[product.id]?.click()}
                            disabled={isItemUploading}
                            className="text-[11px] text-stone-700 hover:text-stone-900 font-medium flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Camera className="w-3 h-3" />
                            <span>Take Photo</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Pricing Controls & Preset Discounts */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full md:w-auto bg-stone-50/70 p-3 rounded-xl border border-stone-100">
                      {/* Original Price */}
                      <div className="w-full sm:w-auto">
                        <label className="block text-[10px] uppercase tracking-wider text-stone-500 font-medium mb-1">
                          Original Price (PKR)
                        </label>
                        <input
                          type="number"
                          value={product.price}
                          onChange={(e) => handleUpdatePrice(product.id, 'price', Number(e.target.value))}
                          className="w-full sm:w-28 px-2.5 py-1.5 bg-white border border-stone-200 rounded-lg text-xs font-mono font-semibold text-stone-800 focus:outline-hidden focus:border-[#B91C1C]"
                        />
                      </div>

                      {/* Discounted Sale Price */}
                      <div className="w-full sm:w-auto">
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <label className="block text-[10px] uppercase tracking-wider text-[#B91C1C] font-bold">
                            Sale Price (PKR)
                          </label>
                          {discountPct > 0 && (
                            <span className="text-[10px] font-mono font-bold bg-[#B91C1C] text-white px-1.5 py-0.2 rounded">
                              -{discountPct}%
                            </span>
                          )}
                        </div>
                        <input
                          type="number"
                          value={product.salePrice || Math.round(product.price * 0.75)}
                          onChange={(e) => handleUpdatePrice(product.id, 'salePrice', Number(e.target.value))}
                          className="w-full sm:w-28 px-2.5 py-1.5 bg-white border border-[#B91C1C]/40 rounded-lg text-xs font-mono font-bold text-[#B91C1C] focus:outline-hidden focus:border-[#B91C1C]"
                        />
                      </div>

                      {/* Quick Presets */}
                      <div className="flex flex-col gap-1">
                        <span className="text-[9px] uppercase tracking-wider text-stone-400 font-medium">
                          Quick Presets:
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {[20, 30, 40, 50].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => handleApplyPresetDiscount(product.id, pct)}
                              className="px-1.5 py-1 rounded bg-white hover:bg-[#B91C1C] hover:text-white border border-stone-200 text-stone-700 text-[10px] font-mono font-bold transition-colors cursor-pointer"
                              title={`Apply ${pct}% off`}
                            >
                              -{pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right: Publish, Reorder & Remove Actions */}
                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-stone-200">
                      {/* Publish / Unpublish Toggle */}
                      <button
                        type="button"
                        onClick={() => handleTogglePublished(product.id)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isPublished
                            ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-stone-100 hover:bg-stone-200 text-stone-600 border border-stone-200'
                        }`}
                        title={isPublished ? 'Click to unpublish/hide from SALE page' : 'Click to publish on SALE page'}
                      >
                        {isPublished ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Published</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-stone-400" />
                            <span>Hidden</span>
                          </>
                        )}
                      </button>

                      {/* Reorder Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveSaleOrder(product.id, 'up')}
                          disabled={index === 0}
                          className="p-2 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-30 disabled:hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
                          title="Move up in display order"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveSaleOrder(product.id, 'down')}
                          disabled={index === activeSaleProducts.length - 1}
                          className="p-2 rounded-lg bg-stone-100 hover:bg-stone-200 disabled:opacity-30 disabled:hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer"
                          title="Move down in display order"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Remove from Sale Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleOnSale(product.id, false)}
                        className="py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-red-200"
                        title="Remove from SALE page without deleting from original category"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Remove from Sale</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-stone-200">
              <Tag className="w-10 h-10 text-stone-300 mx-auto mb-3" />
              <h4 className="font-serif text-lg font-bold text-stone-800">
                No products currently marked on sale
              </h4>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto mb-4">
                Click the "Add Products to Sale" tab to select items from your store catalog and launch your promotional discounts.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('add-products')}
                className="py-2 px-4 bg-[#B91C1C] text-white rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Browse Catalog & Add Products
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. Tab Content 2: Add Products from Catalog */}
      {activeTab === 'add-products' && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search catalog by name, category or SKU..."
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-hidden focus:border-[#B91C1C]"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-stone-500 whitespace-nowrap">Category:</span>
              <select
                value={catalogCategoryFilter}
                onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                className="bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-2 text-xs text-stone-800 focus:outline-hidden focus:border-[#B91C1C] cursor-pointer"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Catalog Products Grid */}
          {availableCatalogProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableCatalogProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-2xs flex flex-col justify-between gap-3 hover:border-[#C9AA72] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={product.images[0] || 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=300&q=80'}
                      alt={product.name}
                      className="w-16 h-20 rounded-lg object-cover object-top bg-stone-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        <span className="text-[9px] font-mono uppercase bg-stone-100 text-stone-700 px-1.5 py-0.5 rounded font-semibold">
                          {product.category}
                        </span>
                        {product.subcategory && (
                          <span className="text-[9px] text-stone-500 font-sans">
                            {product.subcategory}
                          </span>
                        )}
                      </div>
                      <h4 className="font-serif text-sm font-bold text-stone-900 line-clamp-2 leading-tight">
                        {product.name}
                      </h4>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-mono text-xs font-semibold text-stone-800">
                          PKR {product.price.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Add with Discount Buttons */}
                  <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] uppercase text-stone-400 font-medium">Add at:</span>
                      {[25, 35, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => handleToggleOnSale(product.id, true, pct)}
                          className="px-1.5 py-1 bg-stone-100 hover:bg-[#B91C1C] hover:text-white rounded text-[10px] font-mono font-bold text-stone-700 transition-colors cursor-pointer"
                          title={`Add to sale with ${pct}% off`}
                        >
                          -{pct}%
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleOnSale(product.id, true, 30)}
                      className="py-1.5 px-3 bg-[#B91C1C] hover:bg-[#881313] text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Sale</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-white rounded-2xl border border-stone-200">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              <h4 className="font-serif text-lg font-bold text-stone-800">
                All eligible products are already on sale or no matches found
              </h4>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                Try searching for another product or switch category filters.
              </p>
            </div>
          )}
        </div>
      )}

      {/* 6. Tab Content 3: Page Settings */}
      {activeTab === 'settings' && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-6 max-w-3xl">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="font-serif text-lg font-bold text-stone-900">
              Customer SALE Page Presentation
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Configure the headline and top announcement ribbon displayed to customers on the SALE page.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1">
                SALE Page Title
              </label>
              <input
                type="text"
                value={settings.pageTitle}
                onChange={(e) => setSettings({ ...settings, pageTitle: e.target.value })}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-sm text-stone-900 font-serif font-bold focus:outline-hidden focus:border-[#B91C1C]"
                placeholder="e.g. ROSHI'S SALE"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-stone-700 font-semibold mb-1">
                SALE Page Subtitle
              </label>
              <textarea
                value={settings.pageSubtitle}
                onChange={(e) => setSettings({ ...settings, pageSubtitle: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-800 font-sans focus:outline-hidden focus:border-[#B91C1C]"
                placeholder="Brief description appearing below the title..."
              />
            </div>

            <div className="pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs uppercase tracking-wider text-stone-700 font-semibold">
                  Top Announcement Ribbon
                </label>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.announcementEnabled}
                    onChange={(e) => setSettings({ ...settings, announcementEnabled: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-stone-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#B91C1C]" />
                  <span className="ml-2 text-xs font-medium text-stone-700">
                    {settings.announcementEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </label>
              </div>

              <input
                type="text"
                value={settings.topAnnouncement}
                onChange={(e) => setSettings({ ...settings, topAnnouncement: e.target.value })}
                disabled={!settings.announcementEnabled}
                className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs text-stone-800 focus:outline-hidden focus:border-[#B91C1C] disabled:opacity-50"
                placeholder="e.g. LIMITED TIME: Flat 30% to 50% Off across Select Pret, Luxury Silks & Western Wear!"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-end">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving}
              className="py-2 px-5 bg-[#B91C1C] hover:bg-[#881313] text-white rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Presentation Settings</span>
            </button>
          </div>
        </div>
      )}

      {/* 7. Image Full-Resolution Preview Modal */}
      {activePreviewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActivePreviewImage(null)}
        >
          <div
            className="relative max-w-3xl max-h-[90vh] bg-white rounded-2xl overflow-hidden shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActivePreviewImage(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 hover:bg-black text-white transition-colors cursor-pointer"
              title="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activePreviewImage}
              alt="Sale Product Full Preview"
              className="w-full h-auto max-h-[85vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
