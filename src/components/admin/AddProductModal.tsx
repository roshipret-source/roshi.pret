import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Image as ImageIcon,
  Film,
  Sparkles,
  Barcode,
  Bell,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { Product, ProductCategory, ProductSizeVariant } from '../../types';
import type { SaveApiResult } from '../../utils/mediaStorage';
import { generateProductSku } from '../../utils/skuGenerator';
import { DeviceMediaUploader } from './DeviceMediaUploader';
import { HairCareSizeVariationsEditor } from './HairCareSizeVariationsEditor';
import {
  computeTotalStockFromVariants,
  getEffectivePackagingType,
  getEffectiveProductSizeVariants,
  isHairCareCategory,
  sanitizeHairCareProductVariations,
} from '../../utils/hairCareSizes';
import { APPROVED_WOMEN_CATEGORY_NAMES, normalizeWomenCategoryName } from '../../data/womenCategories';
import { useStore } from '../../context/StoreContext';
import {
  SUBCATEGORY_REPRESENTATIVE_IMAGES,
  normalizeDepartmentKey,
  normalizeSubcategoryKey,
  resolveMainCategoryRepresentativeImage,
  resolveSubcategoryRepresentativeImage,
} from '../../data/categoryRepresentativeImages';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: any) => Promise<SaveApiResult<Product>> | SaveApiResult<Product> | void;
  editingProduct?: Product | null;
}

const COMMON_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'Standard', 'Free Size'];
const COMMON_COLORS = [
  { name: 'Black', hex: '#111827' },
  { name: 'White', hex: '#FFFFFF' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Burgundy / Maroon', hex: '#831843' },
  { name: 'Emerald Green', hex: '#065F46' },
  { name: 'Olive', hex: '#4D7C0F' },
  { name: 'Champagne / Cream', hex: '#FDF4DC' },
  { name: 'Dusty Pink', hex: '#F472B6' },
  { name: 'Charcoal Grey', hex: '#374151' },
];

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingProduct,
}) => {
  if (!isOpen) return null;

  return (
    <AddProductModalForm
      key={editingProduct?.id || 'new-product'}
      onClose={onClose}
      onSave={onSave}
      editingProduct={editingProduct}
    />
  );
};

interface AddProductModalFormProps {
  onClose: () => void;
  onSave: (productData: any) => Promise<SaveApiResult<Product>> | SaveApiResult<Product> | void;
  editingProduct?: Product | null;
}

const AddProductModalForm: React.FC<AddProductModalFormProps> = ({
  onClose,
  onSave,
  editingProduct,
}) => {
  const {
    mainCategoryImages,
    storeSettings,
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  } = useStore();

  const resolverSources = {
    subcategoryImages,
    categories,
    womenCategoryVisuals,
    menCategoryVisuals,
    hairCareSubcategories,
    accessorySubcategories,
  };

  const initialCategory: ProductCategory = editingProduct?.category || 'women';
  const initialDeptKey = normalizeDepartmentKey(initialCategory);
  const initialCanonicalSub = editingProduct?.subcategory
    ? normalizeSubcategoryKey(initialCategory, editingProduct.subcategory)
    : Object.keys(SUBCATEGORY_REPRESENTATIVE_IMAGES[initialDeptKey] || {})[0] || 'kurtas-and-kurtis';
  const initialMatchedSubName =
    SUBCATEGORY_REPRESENTATIVE_IMAGES[initialDeptKey]?.[initialCanonicalSub]?.name ||
    (initialCategory === 'women' && editingProduct?.subcategory
      ? normalizeWomenCategoryName(editingProduct.subcategory)
      : editingProduct?.subcategory) ||
    'Kurta & Kurtis';

  // Form states
  const [name, setName] = useState(editingProduct?.name || '');
  const [sku, setSku] = useState(editingProduct?.sku || '');
  const [skuFeedback, setSkuFeedback] = useState(false);
  const [category, setCategory] = useState<ProductCategory>(initialCategory);
  const [subcategory, setSubcategory] = useState<string>(
    editingProduct?.subcategory &&
      !SUBCATEGORY_REPRESENTATIVE_IMAGES[initialDeptKey]?.[initialCanonicalSub]
      ? editingProduct.subcategory
      : initialMatchedSubName
  );
  const [collection, setCollection] = useState(
    editingProduct?.collection || 'New Season'
  );
  const [price, setPrice] = useState<number | ''>(
    editingProduct?.price || ''
  );
  const [salePrice, setSalePrice] = useState<number | ''>(
    editingProduct?.salePrice || ''
  );
  const [stock, setStock] = useState<number | ''>(
    editingProduct?.stock ?? 10
  );
  const [inventoryAlertEnabled, setInventoryAlertEnabled] = useState<boolean>(
    editingProduct ? (editingProduct.inventoryAlertEnabled !== false) : true
  );
  const [lowStockThreshold, setLowStockThreshold] = useState<number | ''>(
    editingProduct?.lowStockThreshold ?? 3
  );
  const [description, setDescription] = useState(
    editingProduct?.description || ''
  );

  // Photos & Videos
  const [images, setImages] = useState<string[]>(() =>
    editingProduct?.images && editingProduct.images.length > 0
      ? editingProduct.images
      : [resolveSubcategoryRepresentativeImage(initialCategory, initialMatchedSubName, resolverSources)]
  );
  const [newImageUrl, setNewImageUrl] = useState('');

  const [videos, setVideos] = useState<string[]>(
    editingProduct?.videos || []
  );
  const [newVideoUrl, setNewVideoUrl] = useState('');

  // Sizes & Colors
  const [selectedSizes, setSelectedSizes] = useState<string[]>(
    editingProduct && !isHairCareCategory(editingProduct.category)
      ? editingProduct.sizes || ['S', 'M', 'L']
      : editingProduct
      ? getEffectiveProductSizeVariants(editingProduct).map((v) => v.size)
      : initialCategory === 'herbal-oil'
      ? []
      : ['S', 'M', 'L']
  );
  const [sizeVariants, setSizeVariants] = useState<ProductSizeVariant[]>(() =>
    editingProduct && isHairCareCategory(editingProduct.category)
      ? getEffectiveProductSizeVariants(editingProduct)
      : []
  );
  const [packagingType, setPackagingType] = useState<string>(() =>
    editingProduct && isHairCareCategory(editingProduct.category)
      ? getEffectivePackagingType(editingProduct) || ''
      : ''
  );
  const [selectedColors, setSelectedColors] = useState<{ name: string; hex: string }[]>(
    editingProduct?.colors || [{ name: 'Burgundy / Maroon', hex: '#831843' }]
  );

  const [customColorName, setCustomColorName] = useState('');
  const [customColorHex, setCustomColorHex] = useState('#B91C1C');
  const [customSizeName, setCustomSizeName] = useState('');

  // Error validation
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleAddImage = (url: string) => {
    if (!url.trim()) return;
    setImages((prev) => [...prev, url.trim()]);
    setNewImageUrl('');
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddVideo = (url: string) => {
    if (!url.trim()) return;
    if (videos.length >= 2) {
      setError('You can upload up to 2 videos per product.');
      return;
    }
    setVideos((prev) => [...prev, url.trim()]);
    setNewVideoUrl('');
  };

  const handleRemoveVideo = (index: number) => {
    setVideos((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const toggleColor = (color: { name: string; hex: string }) => {
    setSelectedColors((prev) => {
      const exists = prev.some((c) => c.name === color.name);
      if (exists) {
        return prev.filter((c) => c.name !== color.name);
      } else {
        return [...prev, color];
      }
    });
  };

  const handleAddCustomColor = () => {
    if (!customColorName.trim()) return;
    setSelectedColors((prev) => [
      ...prev,
      { name: customColorName.trim(), hex: customColorHex },
    ]);
    setCustomColorName('');
  };

  const handleAddCustomSize = () => {
    const clean = customSizeName.trim();
    if (!clean) return;
    setSelectedSizes((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setCustomSizeName('');
  };

  // Auto-generate SKU based on product name, category and subcategory
  const handleAutoGenerateSku = () => {
    const generated = generateProductSku(name, category, subcategory);
    setSku(generated);
    setSkuFeedback(true);
    setTimeout(() => setSkuFeedback(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setError(null);
    if (!name.trim()) {
      setError('Please enter a product name.');
      return;
    }
    if (!price || Number(price) <= 0) {
      setError('Please enter a valid price in PKR.');
      return;
    }
    if (images.length === 0) {
      setError('Please add at least one product photo.');
      return;
    }
    const isHairCare = isHairCareCategory(category);
    if (isHairCare && sizeVariants.length === 0) {
      setError('Please select at least one valid size (ML, G, or KG) for this Hair Care product.');
      return;
    }

    const numericPrice = Number(price);
    const numericSale = salePrice ? Number(salePrice) : undefined;
    const baseNumericStock = Number(stock) || 0;
    const numericStock = isHairCare
      ? computeTotalStockFromVariants(sizeVariants, baseNumericStock)
      : baseNumericStock;

    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const finalSku =
      sku.trim() ||
      editingProduct?.sku ||
      generateProductSku(name, category, subcategory);

    const rawPayload = {
      ...(editingProduct?.id ? { id: editingProduct.id } : {}),
      name: name.trim(),
      slug,
      sku: finalSku,
      category,
      subcategory,
      collection,
      price: numericPrice,
      salePrice: numericSale && numericSale > 0 && numericSale < numericPrice ? numericSale : undefined,
      stock: numericStock,
      lowStockThreshold: inventoryAlertEnabled ? Math.max(1, Number(lowStockThreshold) || 3) : 3,
      inventoryAlertEnabled,
      availability: numericStock > 0 ? (numericStock <= (inventoryAlertEnabled ? Math.max(1, Number(lowStockThreshold) || 3) : 3) ? 'low_stock' : 'in_stock') : 'out_of_stock',
      description: description.trim() || `Premium ${name} tailored by ROSHI'S with luxurious craftsmanship.`,
      shortDescription: description.trim() || `${name} - contemporary style by ROSHI'S.`,
      images,
      videos,
      sizes: isHairCare ? sizeVariants.map((v) => v.size) : selectedSizes.length > 0 ? selectedSizes : ['Standard'],
      ...(isHairCare ? { sizeVariants, packagingType: packagingType.trim() || undefined } : {}),
      colors: selectedColors.length > 0 ? selectedColors : [{ name: 'Default', hex: '#111827' }],
      fabric:
        editingProduct?.fabric ||
        (category === 'herbal-oil'
          ? '100% Pure Cold-Pressed Botanical Oils & Extracts'
          : 'Combed Cotton / Raw Silk Blend'),
      care:
        editingProduct?.care ||
        (category === 'herbal-oil'
          ? 'Store in a cool, dry place away from direct sunlight.'
          : 'Dry clean or gentle hand wash cold.'),
      rating: editingProduct?.rating || 5,
      reviewCount: editingProduct?.reviewCount || 1,
      badge: numericSale ? 'SALE' : 'NEW',
      tags: [category, subcategory, collection].filter(Boolean),
      featured: editingProduct?.featured || false,
      newArrival: true,
      createdAt: editingProduct?.createdAt || new Date().toISOString(),
    };
    const productPayload = isHairCare ? sanitizeHairCareProductVariations(rawPayload) : rawPayload;

    setIsSaving(true);
    try {
      const res = await onSave(productPayload);
      if (res && res.ok === false) {
        setError(res.error || 'Failed to save product to the server database. Please try again.');
        return;
      }
    } catch (err: any) {
      setError(err?.message || 'Unexpected error while saving product. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full p-4 sm:p-8 shadow-2xl border border-stone-200 my-auto max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-stone-200">
          <div>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500">
              Fill in the simple fields below. Click "Save Product" when done.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-5 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-xl text-sm flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Name & Category */}
          <div className="bg-stone-50 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center text-[10px]">1</span>
              <span>Product Name & Category</span>
            </h3>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Raw Silk Embroidered 2-Piece Pret"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
                required
              />
            </div>

            {/* Product SKU with Auto-Generate Button */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                  <Barcode className="w-3.5 h-3.5 text-stone-500" />
                  <span>Product SKU (Stock Keeping Unit)</span>
                  <span className="text-[10px] text-stone-400 font-normal">(Editable)</span>
                </label>
                {skuFeedback && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200 animate-in fade-in">
                    <Check className="w-3 h-3 text-emerald-600" />
                    Auto-generated from Name & Category!
                  </span>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="e.g. RSH-WMN-RAW-3819"
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value);
                      setSkuFeedback(false);
                    }}
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-mono text-stone-900 focus:outline-none focus:border-[#B91C1C]"
                  />
                  {sku && (
                    <button
                      type="button"
                      onClick={() => setSku('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-600 rounded"
                      title="Clear SKU"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleAutoGenerateSku}
                  className="py-2.5 px-4 bg-gradient-to-r from-amber-600 to-[#B91C1C] hover:from-amber-700 hover:to-[#991B1B] text-white rounded-xl text-xs font-bold transition-all shadow-xs hover:shadow flex items-center justify-center gap-1.5 shrink-0"
                  title="Auto-generate a unique SKU based on current product name and category"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>Auto-Generate SKU</span>
                </button>
              </div>
              <p className="text-[11px] text-stone-500 font-sans mt-1">
                Creates a unique SKU based on product name and category. You can manually edit or customize it if needed.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Main Department *
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const newCat = e.target.value as ProductCategory;
                    const newDeptKey = normalizeDepartmentKey(newCat);
                    const subList = Object.values(SUBCATEGORY_REPRESENTATIVE_IMAGES[newDeptKey] || {});
                    const nextSubName =
                      newCat === 'women'
                        ? normalizeWomenCategoryName(subList[0]?.name || 'Kurta & Kurtis')
                        : subList[0]?.name || '';
                    setCategory(newCat);
                    if (nextSubName) {
                      setSubcategory(nextSubName);
                    }
                    if (!editingProduct && newCat === 'herbal-oil') {
                      setSelectedSizes([]);
                      setSizeVariants([]);
                      setPackagingType('');
                      setSelectedColors([{ name: 'Amber Botanical Extract', hex: '#C9AA72' }]);
                    } else if (!editingProduct && category === 'herbal-oil') {
                      setSelectedSizes(['S', 'M', 'L']);
                      setSizeVariants([]);
                      setPackagingType('');
                      setSelectedColors([{ name: 'Burgundy / Maroon', hex: '#831843' }]);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
                >
                  <option value="women">Women</option>
                  <option value="western-wear">Western Wear</option>
                  <option value="men">Men</option>
                  <option value="kids">Kids</option>
                  <option value="herbal-oil">Hair Care</option>
                  <option value="accessories">Accessories</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Subcategory *
                </label>
                {(() => {
                  const deptSubcats = Object.values(
                    SUBCATEGORY_REPRESENTATIVE_IMAGES[normalizeDepartmentKey(category)] || {}
                  );
                  const optionNames =
                    category === 'women'
                      ? APPROVED_WOMEN_CATEGORY_NAMES
                      : deptSubcats.map((s) => s.name);
                  const hasCustomLegacyValue =
                    subcategory &&
                    !optionNames.some((n) => n.toLowerCase() === subcategory.toLowerCase());

                  return (
                    <select
                      value={subcategory}
                      onChange={(e) => setSubcategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-medium focus:outline-none focus:border-[#B91C1C]"
                    >
                      {hasCustomLegacyValue && (
                        <option value={subcategory}>{subcategory}</option>
                      )}
                      {optionNames.map((optName) => (
                        <option key={optName} value={optName}>
                          {optName}
                        </option>
                      ))}
                    </select>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Collection
                </label>
                <input
                  type="text"
                  placeholder="e.g. New Season, Festive"
                  value={collection}
                  onChange={(e) => setCollection(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
                />
              </div>
            </div>

            {/* Live Representative Images Preview */}
            {(() => {
              const deptPreviewImg = resolveMainCategoryRepresentativeImage(
                category,
                mainCategoryImages,
                storeSettings?.categoryVisuals
              );
              const subPreviewImg = resolveSubcategoryRepresentativeImage(
                category,
                subcategory,
                resolverSources
              );

              return (
                <div className="flex flex-wrap items-center gap-3 p-3 bg-white rounded-xl border border-stone-200">
                  <div className="flex items-center gap-2.5 pr-3 border-r border-stone-200">
                    <img
                      src={deptPreviewImg}
                      alt={category}
                      className="w-9 h-9 rounded-lg object-cover object-top border border-stone-200 shrink-0"
                    />
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 font-bold block">
                        Department Visual
                      </span>
                      <span className="text-xs font-semibold text-stone-800 capitalize">
                        {category === 'herbal-oil' ? 'Hair Care' : category.replace('-', ' ')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <img
                      src={subPreviewImg}
                      alt={subcategory}
                      className="w-9 h-9 rounded-lg object-cover object-top border border-stone-200 shrink-0"
                    />
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-stone-400 font-bold block">
                        Subcategory Visual
                      </span>
                      <span className="text-xs font-semibold text-[#B91C1C]">
                        {subcategory || 'Default'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* 2. Price & Stock */}
          <div className="bg-stone-50 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center text-[10px]">2</span>
              <span>Price & Stock Quantity</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Regular Price (PKR) *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 6500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Sale Discount Price (Optional)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 4999 (leave empty if no sale)"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Stock Units Available *
                </label>
                <input
                  type="number"
                  placeholder="e.g. 15"
                  value={stock}
                  onChange={(e) => setStock(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
                  required
                />
              </div>
            </div>

            {/* Inventory Alert & Threshold Section */}
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="modal-inventory-alert-checkbox"
                    checked={inventoryAlertEnabled}
                    onChange={(e) => setInventoryAlertEnabled(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300 text-[#B91C1C] focus:ring-[#B91C1C] cursor-pointer"
                  />
                  <div>
                    <label
                      htmlFor="modal-inventory-alert-checkbox"
                      className="text-xs font-bold text-stone-900 cursor-pointer flex items-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5 text-amber-600" />
                      <span>Enable Inventory Alert</span>
                    </label>
                    <p className="text-[11px] text-stone-500 font-sans mt-0.5">
                      Triggers a notification alert if available stock falls to or below the set threshold quantity.
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    inventoryAlertEnabled
                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                      : 'bg-stone-100 text-stone-500 border border-stone-200'
                  }`}
                >
                  {inventoryAlertEnabled ? 'Alert Active' : 'Alert Disabled'}
                </span>
              </div>

              {/* Threshold Quantity Input */}
              <div
                className={`pt-3 border-t border-amber-200/70 transition-opacity ${
                  inventoryAlertEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-800 mb-0.5">
                      Low Stock Alert Threshold *
                    </label>
                    <span className="text-[11px] text-stone-500">
                      Quantity at or below which low-stock notifications are dispatched.
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-stone-500">Alert when stock ≤</span>
                    <input
                      type="number"
                      min={1}
                      max={9999}
                      placeholder="e.g. 3"
                      value={lowStockThreshold}
                      onChange={(e) =>
                        setLowStockThreshold(
                          e.target.value === '' ? '' : Math.max(1, Number(e.target.value))
                        )
                      }
                      disabled={!inventoryAlertEnabled}
                      className="w-24 px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-sm font-mono text-center focus:outline-none focus:border-[#B91C1C] disabled:bg-stone-100"
                    />
                    <span className="text-xs font-semibold text-stone-600">units</span>
                  </div>
                </div>

                {/* Real-time status preview */}
                {inventoryAlertEnabled && typeof stock === 'number' && (
                  <div className="mt-2.5 text-[11px] flex items-center gap-1.5 font-medium">
                    {Number(stock) <= 0 ? (
                      <span className="text-red-700 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                        Current stock is 0 (Out of stock). Low-stock alert will trigger immediately upon saving.
                      </span>
                    ) : Number(stock) <= Number(lowStockThreshold || 3) ? (
                      <span className="text-amber-700 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        Current stock ({stock}) is already at or below threshold ({lowStockThreshold || 3}). Alert notification will trigger upon saving.
                      </span>
                    ) : (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        Healthy stock ({stock} units). Alert triggers automatically if sales reduce inventory to {lowStockThreshold || 3} units or fewer.
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Photos & Videos (Device Upload & Permanent Storage) */}
          <div className="bg-stone-50 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center text-[10px]">3</span>
              <span>Product Photos & Videos (Device Memory & Permanent Storage)</span>
            </h3>

            <DeviceMediaUploader
              images={images}
              onImagesChange={setImages}
              videos={videos}
              onVideosChange={setVideos}
              maxImages={20}
              maxVideos={5}
            />
          </div>

          {/* 4. Sizes & Colors */}
          <div className="bg-stone-50 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center text-[10px]">4</span>
              <span>Available Sizes & Colors</span>
            </h3>

            {/* Sizes selector */}
            {isHairCareCategory(category) ? (
              <HairCareSizeVariationsEditor
                subcategory={subcategory}
                sizeVariants={sizeVariants}
                onSizeVariantsChange={(next) => {
                  setSizeVariants(next);
                  setSelectedSizes(next.map((v) => v.size));
                }}
                packagingType={packagingType}
                onPackagingTypeChange={setPackagingType}
                basePrice={price}
                baseSalePrice={salePrice}
                baseStock={stock}
                baseSku={sku}
              />
            ) : (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-2">
                  Select Available Sizes (Click to toggle)
                </label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...COMMON_SIZES, ...selectedSizes])).map((sz) => {
                    const isSelected = selectedSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleSize(sz)}
                        className={`py-1.5 px-3.5 rounded-lg text-xs font-semibold border transition-all ${
                          isSelected
                            ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                            : 'bg-white text-stone-700 border-stone-300 hover:border-stone-400'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 pt-2.5 mt-2.5 border-t border-stone-200">
                  <input
                    type="text"
                    placeholder="Custom size (e.g. XXL)"
                    value={customSizeName}
                    onChange={(e) => setCustomSizeName(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSize}
                    className="py-1.5 px-3 bg-stone-700 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 shrink-0"
                  >
                    Add Variation
                  </button>
                </div>
              </div>
            )}

            {/* Colors selector */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-2">
                Select Colors
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {COMMON_COLORS.map((col) => {
                  const isSelected = selectedColors.some((c) => c.name === col.name);
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => toggleColor(col)}
                      className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-medium border transition-all ${
                        isSelected
                          ? 'border-[#B91C1C] bg-white ring-2 ring-[#B91C1C]/20 shadow-xs'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-stone-300 shrink-0"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.name}</span>
                      {isSelected && <Check className="w-3 h-3 text-[#B91C1C]" />}
                    </button>
                  );
                })}
              </div>

              {/* Custom Color input */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 pt-2 border-t border-stone-200">
                <input
                  type="color"
                  value={customColorHex}
                  onChange={(e) => setCustomColorHex(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer border border-stone-300 p-0.5 shrink-0"
                />
                <input
                  type="text"
                  placeholder="Custom color name (e.g. Rose Gold)"
                  value={customColorName}
                  onChange={(e) => setCustomColorName(e.target.value)}
                  className="flex-1 min-w-[140px] px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomColor}
                  className="py-1.5 px-3 bg-stone-700 text-white text-xs font-semibold rounded-lg hover:bg-stone-800 shrink-0"
                >
                  Add Custom
                </button>
              </div>
            </div>
          </div>

          {/* 5. Description */}
          <div className="bg-stone-50 p-4 sm:p-5 rounded-xl border border-stone-200 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#B91C1C] text-white flex items-center justify-center text-[10px]">5</span>
              <span>Product Description</span>
            </h3>

            <textarea
              rows={3}
              placeholder="Describe this product (fabric, stitching details, styling tips, etc.)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm focus:outline-none focus:border-[#B91C1C]"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="w-full sm:w-auto py-3 px-5 border border-stone-300 rounded-xl text-sm font-semibold text-stone-700 hover:bg-stone-100 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`w-full sm:w-auto py-3 px-7 text-white rounded-xl text-sm font-bold tracking-wide transition-all shadow-md flex items-center justify-center gap-2 ${
                isSaving ? 'bg-emerald-500/80 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer'
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{editingProduct ? 'Save Changes' : 'Save Product'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
