import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { X, Ruler, Sparkles, Check, ArrowRight } from 'lucide-react';
import { CategorySizeChart } from '../../types';
import { CustomizedMeasurementModal } from './CustomizedMeasurementModal';

export const SizeGuideModal: React.FC = () => {
  const { sizeGuideModalOpen, closeSizeGuide, sizeGuideCategory, sizeCharts, getSizeChartForCategory } = useStore();

  // Filter only published charts for storefront
  const publishedCharts = useMemo(() => {
    const list = sizeCharts.filter((c) => c.isPublished);
    return list.length > 0 ? list : sizeCharts;
  }, [sizeCharts]);

  // Selected chart ID
  const [selectedChartId, setSelectedChartId] = useState<string>(() => {
    if (sizeGuideCategory) {
      const match = getSizeChartForCategory(sizeGuideCategory);
      if (match) return match.id;
    }
    return publishedCharts[0]?.id || '';
  });

  const [unit, setUnit] = useState<'inches' | 'cm'>('inches');
  const [selectedStandardSize, setSelectedStandardSize] = useState<string>('Small');
  const [customFormOpen, setCustomFormOpen] = useState(false);

  // Sync when sizeGuideCategory opens
  useEffect(() => {
    if (sizeGuideCategory) {
      const match = getSizeChartForCategory(sizeGuideCategory);
      if (match) {
        setSelectedChartId(match.id);
        setUnit(match.defaultUnit || 'inches');
      }
    } else if (publishedCharts[0]) {
      setSelectedChartId(publishedCharts[0].id);
    }
  }, [sizeGuideCategory, publishedCharts, getSizeChartForCategory]);

  // Active chart object
  const activeChart: CategorySizeChart | undefined = useMemo(() => {
    return publishedCharts.find((c) => c.id === selectedChartId) || publishedCharts[0];
  }, [publishedCharts, selectedChartId]);

  if (!sizeGuideModalOpen || !activeChart) return null;

  // Available size options for active chart
  const sizeOptions = activeChart.rows.map((r) => r.sizeName);

  const handleSelectOption = (sizeName: string, isCustom = false) => {
    setSelectedStandardSize(sizeName);
    if (isCustom || sizeName.toLowerCase().includes('custom')) {
      setCustomFormOpen(true);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
          onClick={closeSizeGuide}
        />

        {/* Modal Dialog */}
        <div className="relative w-full max-w-3xl bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl p-5 sm:p-8 z-10 max-h-[92vh] overflow-y-auto my-auto">
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[#211C1D]/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#B91C1C]/10 flex items-center justify-center text-[#B91C1C]">
                <Ruler className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl sm:text-2xl text-[#211C1D] font-medium leading-tight">
                  ROSHI’S Size Chart & Customization
                </h2>
                <span className="text-[11px] text-stone-500 uppercase tracking-wider block">
                  Select a standard size or personalize with custom measurements
                </span>
              </div>
            </div>
            <button
              onClick={closeSizeGuide}
              className="p-1.5 text-stone-400 hover:text-stone-900 rounded-full hover:bg-stone-200/50 transition-colors cursor-pointer"
              aria-label="Close size guide"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* DYNAMIC CATEGORY TABS (Women Eastern, Western Wear, Men, Kids, Trousers, Three-Piece, etc.) */}
          {publishedCharts.length > 1 && (
            <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-stone-200 text-xs scrollbar-none">
              {publishedCharts.map((chart) => {
                const isActive = chart.id === activeChart.id;
                return (
                  <button
                    key={chart.id}
                    type="button"
                    onClick={() => {
                      setSelectedChartId(chart.id);
                      if (chart.rows[0]) {
                        setSelectedStandardSize(chart.rows[0].sizeName);
                      }
                    }}
                    className={`px-3 py-1.5 font-medium whitespace-nowrap transition-colors rounded-md cursor-pointer ${
                      isActive
                        ? 'bg-[#B91C1C] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                    }`}
                  >
                    {chart.categoryLabel || chart.title}
                  </button>
                );
              })}
            </div>
          )}

          {/* FOUR (OR DYNAMIC) SIZE OPTIONS PILL/CARDS: Small, Medium, Large, Customized */}
          <div className="mt-4 mb-5 p-4 bg-[#F5EFE6]/70 border border-[#211C1D]/10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#211C1D]">
                Size Options:
              </span>
              <span className="text-[11px] text-stone-500">
                Active Selection: <strong className="text-[#B91C1C]">{selectedStandardSize}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {activeChart.rows.map((row) => {
                const isSelected = selectedStandardSize === row.sizeName;
                const isCustom = row.isCustom || row.sizeName.toLowerCase().includes('custom');

                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => handleSelectOption(row.sizeName, isCustom)}
                    className={`relative p-3 text-center border transition-all cursor-pointer flex flex-col items-center justify-center ${
                      isSelected
                        ? isCustom
                          ? 'bg-[#211C1D] border-[#211C1D] text-white shadow-md'
                          : 'bg-[#B91C1C] border-[#B91C1C] text-white shadow-md'
                        : isCustom
                        ? 'bg-amber-50/80 border-[#C9AA72] text-[#211C1D] hover:bg-amber-100/60'
                        : 'bg-white border-stone-300 text-[#211C1D] hover:border-stone-500 hover:bg-stone-50'
                    }`}
                  >
                    {isCustom ? (
                      <div className="flex items-center gap-1 mb-0.5">
                        <Sparkles className={`w-3 h-3 ${isSelected ? 'text-[#C9AA72]' : 'text-[#B91C1C]'}`} />
                        <span className="text-[10px] uppercase font-bold tracking-wider">Atelier</span>
                      </div>
                    ) : (
                      <span className="text-[10px] uppercase font-mono tracking-wider opacity-75 mb-0.5">
                        Standard
                      </span>
                    )}

                    <span className="font-serif text-sm font-semibold tracking-wide">
                      {row.sizeName}
                    </span>

                    {isCustom && (
                      <span className={`text-[9px] mt-1 font-sans ${isSelected ? 'text-amber-200' : 'text-stone-500'}`}>
                        Click to open form
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Prompt for Customized */}
            <div className="mt-3 pt-3 border-t border-[#211C1D]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <span className="text-stone-600">
                Need a silhouette tailored to your exact height, bust, waist, or length measurements?
              </span>
              <button
                type="button"
                onClick={() => setCustomFormOpen(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C] hover:text-[#7F1D1D] underline cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open Customized Measurement Form</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Units Switcher & Title */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-serif text-base font-bold text-stone-900">
                {activeChart.title}
              </h3>
              {activeChart.description && (
                <p className="text-xs text-stone-500">{activeChart.description}</p>
              )}
            </div>

            {/* Unit Toggle */}
            <div className="flex items-center gap-1 text-xs shrink-0 self-end sm:self-auto">
              <span className="text-stone-500 mr-1 font-medium">Units:</span>
              <button
                type="button"
                onClick={() => setUnit('inches')}
                className={`px-2.5 py-1 text-xs font-mono font-medium cursor-pointer ${
                  unit === 'inches' ? 'bg-[#211C1D] text-white' : 'bg-stone-200 text-stone-700'
                }`}
              >
                Inches
              </button>
              <button
                type="button"
                onClick={() => setUnit('cm')}
                className={`px-2.5 py-1 text-xs font-mono font-medium cursor-pointer ${
                  unit === 'cm' ? 'bg-[#211C1D] text-white' : 'bg-stone-200 text-stone-700'
                }`}
              >
                CM
              </button>
            </div>
          </div>

          {/* DYNAMIC MEASUREMENT MATRIX TABLE */}
          <div className="overflow-x-auto border border-stone-200 rounded-lg">
            <table className="w-full text-xs text-left font-sans">
              <thead className="bg-[#F5EFE6] text-[#211C1D] uppercase tracking-wider text-[11px] font-semibold border-b border-[#211C1D]/15">
                <tr>
                  <th className="py-3 px-4 sticky left-0 bg-[#F5EFE6] z-10 min-w-[120px]">Size Option</th>
                  {activeChart.columns.map((col) => (
                    <th key={col.id} className="py-3 px-4 min-w-[110px] whitespace-nowrap">
                      {col.name} ({unit})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 tabular-nums">
                {activeChart.rows.map((row) => {
                  const isSelected = selectedStandardSize === row.sizeName;
                  const isCustom = row.isCustom || row.sizeName.toLowerCase().includes('custom');

                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleSelectOption(row.sizeName, isCustom)}
                      className={`transition-colors cursor-pointer ${
                        isCustom
                          ? isSelected
                            ? 'bg-amber-100/70 font-semibold'
                            : 'bg-amber-50/60 hover:bg-amber-100/50'
                          : isSelected
                          ? 'bg-[#B91C1C]/10 font-semibold'
                          : 'hover:bg-stone-50'
                      }`}
                    >
                      <td className="py-3 px-4 sticky left-0 bg-inherit z-10">
                        <div className="flex items-center gap-1.5">
                          {isCustom && <Sparkles className="w-3.5 h-3.5 text-amber-600" />}
                          <span className="font-semibold text-stone-900">{row.sizeName}</span>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C] ml-1" />
                          )}
                        </div>
                      </td>

                      {activeChart.columns.map((col) => {
                        const cellVal =
                          unit === 'inches'
                            ? row.values[col.id] || '-'
                            : row.valuesCm?.[col.id] || row.values[col.id] || '-';

                        return (
                          <td
                            key={col.id}
                            className={`py-3 px-4 ${
                              isCustom ? 'text-amber-900 font-medium' : 'text-stone-700'
                            }`}
                          >
                            {cellVal}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tailoring & Customization Notes */}
          <div className="mt-5 pt-4 border-t border-stone-200 text-xs text-stone-500 leading-relaxed space-y-1.5 font-sans">
            {activeChart.notes ? (
              <p>• {activeChart.notes}</p>
            ) : (
              <>
                <p>
                  • <strong>Standard Sizes:</strong> Designed with comfortable ease allowances suited to daily elegance and formal luxury.
                </p>
                <p>
                  • <strong>Customized Atelier:</strong> Stitched to your exact body measurements by ROSHI’S master artisans with zero fit compromise.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Customized Measurement Form Modal */}
      <CustomizedMeasurementModal
        isOpen={customFormOpen}
        onClose={() => setCustomFormOpen(false)}
      />
    </>
  );
};
