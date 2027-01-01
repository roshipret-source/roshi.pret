import React, { useMemo, useState } from 'react';
import { Trash2, Plus, AlertCircle, Package } from 'lucide-react';
import type { ProductSizeVariant } from '../../types';
import {
  HAIR_CARE_MEASUREMENT_UNITS,
  HAIR_CARE_PACKAGING_TYPES,
  MeasurementUnit,
  getHairCareCategoryDisplayName,
  getHairCareCategorySizeOptions,
  normalizeCustomHairCareSize,
  parseMeasurementSize,
  sortSizesByMeasurement,
} from '../../utils/hairCareSizes';

interface HairCareSizeVariationsEditorProps {
  subcategory: string;
  sizeVariants: ProductSizeVariant[];
  onSizeVariantsChange: (next: ProductSizeVariant[]) => void;
  packagingType: string;
  onPackagingTypeChange: (next: string) => void;
  basePrice?: number | '';
  baseSalePrice?: number | '';
  baseStock?: number | '';
  baseSku?: string;
}

export const HairCareSizeVariationsEditor: React.FC<HairCareSizeVariationsEditorProps> = ({
  subcategory,
  sizeVariants,
  onSizeVariantsChange,
  packagingType,
  onPackagingTypeChange,
  basePrice,
  baseSalePrice,
  baseStock,
  baseSku,
}) => {
  const [customValue, setCustomValue] = useState('');
  const [customUnit, setCustomUnit] = useState<MeasurementUnit>('ML');
  const [customError, setCustomError] = useState<string | null>(null);

  const categoryLabel = getHairCareCategoryDisplayName(subcategory);
  const categoryPresets = useMemo(
    () => getHairCareCategorySizeOptions(subcategory),
    [subcategory]
  );

  const selectedSizeKeys = useMemo(
    () => new Set(sizeVariants.map((v) => v.size.toUpperCase())),
    [sizeVariants]
  );

  // Only show presets for the selected Hair Care subcategory + any sizes already assigned to this product
  const displayOptions = useMemo(() => {
    const merged = new Map<string, string>();
    for (const preset of categoryPresets) {
      merged.set(preset.toUpperCase(), preset);
    }
    for (const v of sizeVariants) {
      const normalized = parseMeasurementSize(v.size)?.size || v.size.trim();
      if (normalized && !/\bspray\b/i.test(normalized)) {
        merged.set(normalized.toUpperCase(), normalized);
      }
    }
    return sortSizesByMeasurement(Array.from(merged.values()));
  }, [categoryPresets, sizeVariants]);

  const sortVariants = (list: ProductSizeVariant[]): ProductSizeVariant[] => {
    const order = sortSizesByMeasurement(list.map((v) => v.size));
    const byKey = new Map(list.map((v) => [v.size.toUpperCase(), v]));
    return order.map((sz) => byKey.get(sz.toUpperCase())!).filter(Boolean);
  };

  const toggleSize = (size: string) => {
    setCustomError(null);
    const key = size.toUpperCase();
    const exists = selectedSizeKeys.has(key);
    if (exists) {
      onSizeVariantsChange(sizeVariants.filter((v) => v.size.toUpperCase() !== key));
      return;
    }
    const nextSku =
      baseSku && baseSku.trim()
        ? `${baseSku.trim()}-${size.replace(/\s+/g, '')}`
        : undefined;
    const next: ProductSizeVariant = {
      size,
      ...(nextSku ? { sku: nextSku } : {}),
    };
    onSizeVariantsChange(sortVariants([...sizeVariants, next]));
  };

  const handleAddCustomSize = () => {
    setCustomError(null);
    const normalized = normalizeCustomHairCareSize(customValue, customUnit);
    if (!normalized.ok) {
      setCustomError(normalized.error);
      return;
    }
    const key = normalized.value.toUpperCase();
    if (selectedSizeKeys.has(key)) {
      setCustomError(`"${normalized.value}" is already added for this product.`);
      return;
    }
    const nextSku =
      baseSku && baseSku.trim()
        ? `${baseSku.trim()}-${normalized.value.replace(/\s+/g, '')}`
        : undefined;
    onSizeVariantsChange(
      sortVariants([
        ...sizeVariants,
        {
          size: normalized.value,
          ...(nextSku ? { sku: nextSku } : {}),
        },
      ])
    );
    setCustomValue('');
  };

  const updateVariantField = (
    size: string,
    field: keyof Omit<ProductSizeVariant, 'size'>,
    rawValue: string
  ) => {
    const key = size.toUpperCase();
    onSizeVariantsChange(
      sizeVariants.map((v) => {
        if (v.size.toUpperCase() !== key) return v;
        if (field === 'sku') {
          const cleanSku = rawValue.trim();
          const next = { ...v };
          if (cleanSku) {
            next.sku = cleanSku;
          } else {
            delete next.sku;
          }
          return next;
        }
        const trimmed = rawValue.trim();
        const next = { ...v };
        if (trimmed === '') {
          delete next[field];
          return next;
        }
        const num = field === 'stock' ? Math.floor(Number(trimmed)) : Number(trimmed);
        if (!Number.isFinite(num) || (field === 'stock' ? num < 0 : num <= 0)) {
          delete next[field];
          return next;
        }
        next[field] = num;
        return next;
      })
    );
  };

  const removeVariant = (size: string) => {
    const key = size.toUpperCase();
    onSizeVariantsChange(sizeVariants.filter((v) => v.size.toUpperCase() !== key));
  };

  return (
    <div className="space-y-4">
      {/* Packaging Type (kept strictly separate from size/volume measurement) */}
      <div className="p-3.5 bg-white border border-stone-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2">
          <Package className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
          <div>
            <label className="block text-xs font-bold text-stone-800">
              Packaging Type (Optional)
            </label>
            <p className="text-[11px] text-stone-500">
              Shown separately from size (e.g. Bottle, Spray, Dropper). Never replaces ML/G/KG measurement.
            </p>
          </div>
        </div>
        <select
          value={packagingType}
          onChange={(e) => onPackagingTypeChange(e.target.value)}
          className="px-3 py-2 bg-stone-50 border border-stone-300 rounded-lg text-xs font-semibold text-stone-800 focus:outline-none focus:border-[#B91C1C] sm:w-48 shrink-0"
        >
          <option value="">None / Not Specified</option>
          {HAIR_CARE_PACKAGING_TYPES.map((pkg) => (
            <option key={pkg} value={pkg}>
              {pkg}
            </option>
          ))}
        </select>
      </div>

      {/* Category-Specific Standard Sizes */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label className="block text-xs font-semibold text-stone-700">
            Available Sizes for <span className="text-[#B91C1C] font-bold">{categoryLabel}</span> (Click to select one or more) *
          </label>
          <span className="text-[11px] font-medium text-stone-500">
            {sizeVariants.length} selected
          </span>
        </div>

        {displayOptions.length === 0 ? (
          <p className="text-xs text-stone-500 italic py-2">
            No preset sizes for this subcategory yet. Add a custom ML, G, or KG size below.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {displayOptions.map((sz) => {
              const isSelected = selectedSizeKeys.has(sz.toUpperCase());
              const isCustom = !categoryPresets.some((p) => p.toUpperCase() === sz.toUpperCase());
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`py-1.5 px-3.5 rounded-lg text-xs font-bold font-mono border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#B91C1C] text-white border-[#B91C1C] shadow-2xs'
                      : 'bg-white text-stone-700 border-stone-300 hover:border-stone-500'
                  }`}
                >
                  <span>{sz}</span>
                  {isCustom && (
                    <span
                      className={`text-[9px] uppercase font-sans font-semibold px-1 py-0.2 rounded ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Custom
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Custom Size (ML / G / KG only) */}
      <div className="pt-3 border-t border-stone-200 space-y-2">
        <label className="block text-[11px] font-semibold text-stone-600 uppercase tracking-wider">
          Add Custom Size (ML, G, or KG)
        </label>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="text"
            inputMode="decimal"
            placeholder="e.g. 250 or 1.5"
            value={customValue}
            onChange={(e) => {
              setCustomValue(e.target.value);
              if (customError) setCustomError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomSize();
              }
            }}
            className="flex-1 min-w-[140px] px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#B91C1C]"
          />
          <select
            value={customUnit}
            onChange={(e) => setCustomUnit(e.target.value as MeasurementUnit)}
            className="px-3 py-1.5 bg-white border border-stone-300 rounded-lg text-xs font-bold text-stone-800 focus:outline-none focus:border-[#B91C1C]"
          >
            {HAIR_CARE_MEASUREMENT_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddCustomSize}
            className="py-1.5 px-3.5 bg-stone-800 hover:bg-black text-white text-xs font-semibold rounded-lg flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Size</span>
          </button>
        </div>
        {customError && (
          <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{customError}</span>
          </p>
        )}
      </div>

      {/* Per-Size Price, Sale Price, Stock & SKU Table */}
      {sizeVariants.length === 0 ? (
        <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Select at least one available size above (sizes are never auto-assigned to every product).</span>
        </div>
      ) : (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <h5 className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
              Variation Pricing, Stock & SKU
            </h5>
            <span className="text-[10px] text-stone-500">
              Leave blank to use base product price/stock
            </span>
          </div>

          <div className="space-y-2">
            {sizeVariants.map((variant) => {
              const priceInvalid =
                variant.salePrice !== undefined &&
                variant.price !== undefined &&
                variant.salePrice >= variant.price;

              return (
                <div
                  key={variant.size}
                  className="p-3 bg-white border border-stone-200 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#B91C1C] bg-red-50 border border-red-200 px-2.5 py-1 rounded-md">
                      {variant.size}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeVariant(variant.size)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-colors cursor-pointer"
                      title={`Remove ${variant.size}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        Price (PKR)
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder={basePrice ? String(basePrice) : 'Base price'}
                        value={variant.price ?? ''}
                        onChange={(e) => updateVariantField(variant.size, 'price', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#B91C1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        Sale Price (PKR)
                      </label>
                      <input
                        type="number"
                        min={1}
                        placeholder={baseSalePrice ? String(baseSalePrice) : 'Optional'}
                        value={variant.salePrice ?? ''}
                        onChange={(e) => updateVariantField(variant.size, 'salePrice', e.target.value)}
                        className={`w-full px-2.5 py-1.5 bg-stone-50 border rounded-lg text-xs font-mono focus:outline-none focus:border-[#B91C1C] ${
                          priceInvalid ? 'border-red-400' : 'border-stone-300'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        Stock Qty
                      </label>
                      <input
                        type="number"
                        min={0}
                        placeholder={baseStock !== '' && baseStock !== undefined ? String(baseStock) : 'Base stock'}
                        value={variant.stock ?? ''}
                        onChange={(e) => updateVariantField(variant.size, 'stock', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#B91C1C]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-stone-500 mb-0.5">
                        SKU
                      </label>
                      <input
                        type="text"
                        placeholder={baseSku ? `${baseSku}-${variant.size.replace(/\s+/g, '')}` : 'Optional'}
                        value={variant.sku ?? ''}
                        onChange={(e) => updateVariantField(variant.size, 'sku', e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-mono focus:outline-none focus:border-[#B91C1C]"
                      />
                    </div>
                  </div>
                  {priceInvalid && (
                    <p className="text-[10px] text-red-600 font-medium">
                      Sale price should be lower than regular price ({variant.price} PKR).
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
