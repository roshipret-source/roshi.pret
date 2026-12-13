import React, { useState, useEffect, useRef } from 'react';
import {
  FileSpreadsheet,
  Download,
  X,
  Check,
  AlertTriangle,
  Layers,
  PackageCheck,
  FileCheck2,
  FileText,
  Loader2,
  AlertCircle,
  Copy,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { Product } from '../../types';
import {
  downloadProductsFile,
  copyProductsToClipboard,
  ExportFormat,
} from '../../utils/exportProductsCsv';
import { useStore } from '../../context/StoreContext';

interface ExportProductsModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  filteredProducts?: Product[];
  filterDescription?: string;
}

export const ExportProductsModal: React.FC<ExportProductsModalProps> = ({
  isOpen,
  onClose,
  products = [],
  filteredProducts,
  filterDescription,
}) => {
  const { showToast } = useStore();
  const [selectedScope, setSelectedScope] = useState<'all' | 'filtered' | 'lowStock'>('all');
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('csv');
  const [isExporting, setIsExporting] = useState(false);
  const [hasExported, setHasExported] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const isExportingRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up any pending timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Keyboard shortcut: Escape key closes modal safely
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSafeClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const lowStockProducts = (products || []).filter(
    (p) => !p.isArchived && (p.stock <= (p.lowStockThreshold ?? 3) || p.stock <= 0)
  );

  const activeFilteredList = filteredProducts || products || [];
  const isFilterActive = filteredProducts && filteredProducts.length !== products.length;

  const getTargetProducts = (): { items: Product[]; label: string } => {
    if (selectedScope === 'filtered' && isFilterActive) {
      return {
        items: activeFilteredList,
        label: filterDescription ? `filtered_${filterDescription}` : 'filtered_view',
      };
    }
    if (selectedScope === 'lowStock') {
      return {
        items: lowStockProducts,
        label: 'low_stock_restock',
      };
    }
    return {
      items: products || [],
      label: 'full_inventory',
    };
  };

  const target = getTargetProducts();
  const targetCount = target.items.length;

  const handleSafeClose = () => {
    isExportingRef.current = false;
    setIsExporting(false);
    setHasExported(false);
    setExportError(null);
    onClose();
  };

  const handleDownload = async () => {
    // Prevent duplicate triggers while generation is in progress
    if (isExportingRef.current || isExporting) {
      return;
    }

    setExportError(null);

    // Guard against empty inventory or empty selection
    if (targetCount === 0) {
      const emptyMsg =
        products.length === 0
          ? 'Database is currently empty. No products are saved in your store inventory to export.'
          : `No products match the '${selectedScope}' scope (${targetCount} items). Please select 'All Store Products' (${products.length} available) to export.`;
      setExportError(emptyMsg);
      showToast(emptyMsg, 'warning');
      return;
    }

    isExportingRef.current = true;
    setIsExporting(true);

    try {
      // Micro delay for responsive visual click feedback
      await new Promise((resolve) => setTimeout(resolve, 200));

      const result = downloadProductsFile(target.items, selectedFormat, {
        scopeLabel: target.label,
      });

      if (result.success) {
        setHasExported(true);
        showToast(
          `Successfully exported ${result.count} products as ${result.filename}!`,
          'success'
        );

        timerRef.current = setTimeout(() => {
          isExportingRef.current = false;
          setIsExporting(false);
          setHasExported(false);
          onClose();
        }, 1500);
      } else {
        throw new Error(result.error || 'Browser download could not be initiated.');
      }
    } catch (err: any) {
      console.error('Failed to export products:', err);
      const errorMsg =
        err?.message ||
        'Failed to generate product export file. Please check your network or try another format.';
      setExportError(errorMsg);
      showToast(errorMsg, 'error');
      isExportingRef.current = false;
      setIsExporting(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (targetCount === 0) {
      setExportError('Cannot copy: No products in current selection.');
      showToast('No products in current selection to copy.', 'warning');
      return;
    }

    const success = await copyProductsToClipboard(target.items, selectedFormat);
    if (success) {
      setHasCopied(true);
      showToast(
        `Copied ${targetCount} products data to clipboard! You can paste directly into Excel or Google Sheets.`,
        'success'
      );
      setTimeout(() => setHasCopied(false), 2500);
    } else {
      showToast('Could not copy to clipboard. Please use the Export button instead.', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExporting) {
          handleSafeClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-[#FCFAF7] rounded-2xl max-w-xl w-full border border-[#C9AA72]/40 shadow-2xl overflow-hidden max-h-[94vh] flex flex-col animate-in zoom-in-95 duration-150">
        {/* Luxury ROSHI'S Atelier Header */}
        <div className="p-4 sm:p-5 bg-[#211C1D] text-white flex items-center justify-between border-b border-[#C9AA72]/30 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#B91C1C]/25 text-[#C9AA72] flex items-center justify-center border border-[#C9AA72]/40 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3
                  id="export-modal-title"
                  className="font-serif text-base sm:text-lg font-bold tracking-wide text-white"
                >
                  Export Products
                </h3>
                <span className="px-2 py-0.5 bg-[#C9AA72] text-[#211C1D] text-[10px] font-bold uppercase rounded tracking-wider">
                  Live Catalog
                </span>
              </div>
              <p className="text-xs text-stone-300 font-light">
                Generate real CSV or Excel spreadsheet using live inventory database
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSafeClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Close modal (Esc)"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 text-[#211C1D]">
          {/* Error / Alert Message Banner */}
          {exportError && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-start gap-2.5 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <div className="flex-1">
                <span className="font-semibold block mb-0.5">Export Notice:</span>
                <span>{exportError}</span>
              </div>
              <button
                type="button"
                onClick={() => setExportError(null)}
                className="text-red-500 hover:text-red-700 p-0.5"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 1. PRODUCT SELECTION */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#211C1D] text-white text-[10px] flex items-center justify-center font-mono">
                  1
                </span>
                <span>Select Products to Export</span>
              </label>
              <span className="text-[11px] text-[#C9AA72] font-semibold font-serif">
                {targetCount} {targetCount === 1 ? 'item' : 'items'} selected
              </span>
            </div>

            <div className="space-y-2">
              {/* Option 1: All Store Products */}
              <label
                onClick={() => {
                  setSelectedScope('all');
                  setExportError(null);
                }}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selectedScope === 'all'
                    ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                    : 'border-stone-200 hover:border-stone-400 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  checked={selectedScope === 'all'}
                  onChange={() => {
                    setSelectedScope('all');
                    setExportError(null);
                  }}
                  className="mt-1 accent-[#B91C1C] cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-bold text-stone-900">
                      All Store Products
                    </span>
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-stone-100 text-stone-800 border border-stone-200">
                      {products.length} products
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                    Full catalog across Women, Western Wear, Men, Kids, Hair Care, and Accessories.
                  </p>
                </div>
              </label>

              {/* Option 2: Current Filtered Selection */}
              {isFilterActive && (
                <label
                  onClick={() => {
                    setSelectedScope('filtered');
                    setExportError(null);
                  }}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedScope === 'filtered'
                      ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                      : 'border-stone-200 hover:border-stone-400 bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="exportScope"
                    checked={selectedScope === 'filtered'}
                    onChange={() => {
                      setSelectedScope('filtered');
                      setExportError(null);
                    }}
                    className="mt-1 accent-[#B91C1C] cursor-pointer"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm font-bold text-stone-900">
                        Current Filtered Selection
                      </span>
                      <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                        {activeFilteredList.length} products
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                      Filtered by {filterDescription || 'current search keywords and category selection'}.
                    </p>
                  </div>
                </label>
              )}

              {/* Option 3: Low Stock List */}
              <label
                onClick={() => {
                  setSelectedScope('lowStock');
                  setExportError(null);
                }}
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selectedScope === 'lowStock'
                    ? 'border-amber-600 bg-amber-50 ring-1 ring-amber-600'
                    : 'border-stone-200 hover:border-stone-400 bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="exportScope"
                  checked={selectedScope === 'lowStock'}
                  onChange={() => {
                    setSelectedScope('lowStock');
                    setExportError(null);
                  }}
                  className="mt-1 accent-amber-600 cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span className="text-xs sm:text-sm font-bold text-stone-900">
                        Low Stock & Restock Alert List
                      </span>
                    </div>
                    <span className="text-xs font-bold font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                      {lowStockProducts.length} products
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                    Items at or below stock threshold or sold out. Ideal for purchase orders & restocking.
                  </p>
                </div>
              </label>
            </div>

            {/* Empty selection warning if active scope has 0 items */}
            {targetCount === 0 && (
              <div className="mt-2.5 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  No items match this scope. Switch to <strong>All Store Products ({products.length})</strong> to export.
                </span>
              </div>
            )}
          </div>

          {/* 2. FORMAT OPTIONS */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-[#211C1D] text-white text-[10px] flex items-center justify-center font-mono">
                  2
                </span>
                <span>Select Export Format</span>
              </label>
              <span className="text-[11px] text-stone-500 font-mono">Real File Generation</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Format Option 1: CSV */}
              <button
                type="button"
                onClick={() => {
                  setSelectedFormat('csv');
                  setExportError(null);
                }}
                className={`p-3.5 text-left rounded-xl border transition-all cursor-pointer ${
                  selectedFormat === 'csv'
                    ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                    : 'border-stone-200 hover:border-stone-400 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#B91C1C]" />
                    <span className="font-bold text-xs sm:text-sm text-stone-900">
                      CSV Spreadsheet
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200">
                    .csv
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 leading-snug">
                  Universal RFC 4180 format with UTF-8 BOM. Best for Google Sheets, inventory databases & POS sync.
                </p>
              </button>

              {/* Format Option 2: Microsoft Excel */}
              <button
                type="button"
                onClick={() => {
                  setSelectedFormat('excel');
                  setExportError(null);
                }}
                className={`p-3.5 text-left rounded-xl border transition-all cursor-pointer ${
                  selectedFormat === 'excel'
                    ? 'border-[#B91C1C] bg-[#B91C1C]/5 ring-1 ring-[#B91C1C]'
                    : 'border-stone-200 hover:border-stone-400 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span className="font-bold text-xs sm:text-sm text-stone-900">
                      Microsoft Excel
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    .xls
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 leading-snug">
                  Native XML spreadsheet workbook with styled table headers, formatted numbers, and auto column widths.
                </p>
              </button>
            </div>
          </div>

          {/* 3. CLEARLY VISIBLE EXPORT PRODUCTS BUTTON (DIRECTLY BELOW PRODUCT SELECTION & FORMAT OPTIONS) */}
          <div className="pt-2 space-y-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={isExporting}
              className={`w-full py-4 px-6 rounded-xl text-sm sm:text-base font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer relative overflow-hidden group ${
                hasExported
                  ? 'bg-emerald-600 hover:bg-emerald-700 ring-2 ring-emerald-400'
                  : targetCount === 0
                  ? 'bg-stone-400 hover:bg-stone-500 cursor-not-allowed opacity-90'
                  : 'bg-[#211C1D] hover:bg-[#B91C1C] active:scale-[0.99] border border-[#C9AA72]/50 hover:border-[#C9AA72]'
              }`}
              aria-label="Export Products"
              title={
                targetCount === 0
                  ? 'No products match the selected criteria'
                  : `Export ${targetCount} products as ${selectedFormat.toUpperCase()}`
              }
            >
              {hasExported ? (
                <>
                  <Check className="w-5 h-5 text-emerald-200 animate-in zoom-in" />
                  <span>Export Complete! File Downloaded</span>
                </>
              ) : isExporting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[#C9AA72]" />
                  <span>Generating {selectedFormat.toUpperCase()} File... Please wait</span>
                </>
              ) : targetCount === 0 ? (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-200" />
                  <span>No Products Selected (0 Items)</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 text-[#C9AA72] group-hover:-translate-y-0.5 transition-transform" />
                  <span>
                    Export Products ({targetCount} {targetCount === 1 ? 'Product' : 'Products'} ·{' '}
                    {selectedFormat.toUpperCase()})
                  </span>
                </>
              )}
            </button>

            {/* Quick Utility Actions Row below primary export button */}
            <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
              {/* Copy to Clipboard quick action */}
              <button
                type="button"
                onClick={handleCopyToClipboard}
                disabled={isExporting || targetCount === 0}
                className="py-1.5 px-3 rounded-lg text-xs font-semibold text-stone-700 bg-white hover:bg-stone-100 border border-stone-200 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Copy entire product list to clipboard to paste into Google Sheets or Excel"
              >
                {hasCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-stone-500" />
                    <span>Copy to Clipboard</span>
                  </>
                )}
              </button>

              {/* Direct Server Download Fallback link */}
              <a
                href={`/api/export-products?download=1&format=${selectedFormat}&scope=${selectedScope}`}
                download={`roshis_products_${selectedScope}.${selectedFormat === 'excel' ? 'xls' : 'csv'}`}
                className="py-1.5 px-3 rounded-lg text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 transition-colors inline-flex items-center gap-1.5"
                title="Direct link download via backend server if browser popup is blocked"
              >
                <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
                <span>Direct Server Download</span>
              </a>
            </div>
          </div>

          {/* Export File Details Specification Box */}
          <div className="p-3.5 bg-stone-100/90 rounded-xl border border-stone-200 text-xs space-y-2">
            <div className="flex items-center justify-between text-stone-700">
              <span className="font-semibold flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                <span>Selected Output:</span>
              </span>
              <span className="font-mono bg-white px-2 py-0.5 rounded border border-stone-200">
                {selectedFormat === 'excel'
                  ? 'Microsoft Excel XML Workbook (.xls)'
                  : 'RFC 4180 CSV (UTF-8 BOM)'}
              </span>
            </div>
            <div className="flex items-center justify-between text-stone-700">
              <span className="font-semibold flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-stone-600" />
                <span>Software Compatibility:</span>
              </span>
              <span className="text-stone-600 text-right">
                Excel, Google Sheets, LibreOffice, Apple Numbers
              </span>
            </div>
            <div className="flex items-center justify-between text-stone-700">
              <span className="font-semibold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#C9AA72]" />
                <span>30 Exported Columns:</span>
              </span>
              <span className="text-stone-500 text-right truncate max-w-[220px]">
                ID, SKU, Name, Category, Stock, Price, Sizes, Colors, Fabric...
              </span>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="p-3.5 sm:p-4 bg-stone-100 border-t border-stone-200 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleSafeClose}
            className="py-2.5 px-4 rounded-xl text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-200 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isExporting}
            className={`py-2.5 px-5 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-2 cursor-pointer ${
              hasExported
                ? 'bg-emerald-600'
                : targetCount === 0
                ? 'bg-stone-400 cursor-not-allowed'
                : 'bg-[#211C1D] hover:bg-[#B91C1C]'
            }`}
          >
            {isExporting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C9AA72]" />
                <span>Generating...</span>
              </>
            ) : hasExported ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-200" />
                <span>Done</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-[#C9AA72]" />
                <span>Export Products</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
