import React, { useState, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import {
  CategorySizeChart,
  SizeChartColumn,
  SizeChartRow,
} from '../../types';
import {
  AVAILABLE_MEASUREMENT_SUGGESTIONS,
  STANDARD_CATEGORY_TARGETS,
} from '../../data/defaultSizeCharts';
import {
  Ruler,
  Plus,
  Trash2,
  Copy,
  Edit,
  Eye,
  Check,
  X,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Globe,
  Sparkles,
  HelpCircle,
  RotateCcw,
  Search,
  Filter,
  Save,
  CheckCircle2,
  Sliders,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { CustomizedMeasurementModal } from '../common/CustomizedMeasurementModal';

export const AdminSizeChartsView: React.FC = () => {
  const {
    sizeCharts,
    addSizeChart,
    updateSizeChart,
    deleteSizeChart,
    duplicateSizeChart,
    publishSizeChart,
    resetSizeCharts,
    showToast,
  } = useStore();

  const [selectedChartId, setSelectedChartId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Draft state for editing or creating a chart
  const [draftChart, setDraftChart] = useState<CategorySizeChart | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);

  // Preview Modal state
  const [previewChart, setPreviewChart] = useState<CategorySizeChart | null>(null);
  const [previewUnit, setPreviewUnit] = useState<'inches' | 'cm'>('inches');
  const [previewSelectedSize, setPreviewSelectedSize] = useState<string>('Small');
  const [previewCustomFormOpen, setPreviewCustomFormOpen] = useState<boolean>(false);

  // Duplicate prompt modal state
  const [duplicateModal, setDuplicateModal] = useState<{
    isOpen: boolean;
    sourceChart: CategorySizeChart | null;
    newTitle: string;
    newCategory: string;
  }>({
    isOpen: false,
    sourceChart: null,
    newTitle: '',
    newCategory: '',
  });

  // Delete confirm modal
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    chartId: string;
    title: string;
  }>({
    isOpen: false,
    chartId: '',
    title: '',
  });

  // Editor sub-tabs: 'table' | 'columns' | 'sizes' | 'preview'
  const [editorSubTab, setEditorSubTab] = useState<'table' | 'columns' | 'sizes' | 'preview'>('table');
  const [editingUnit, setEditingUnit] = useState<'inches' | 'cm'>('inches');

  // Filtered charts list
  const filteredCharts = useMemo(() => {
    return sizeCharts.filter((sc) => {
      const matchCat =
        filterCategory === 'all' ||
        sc.targetCategory.toLowerCase() === filterCategory.toLowerCase();
      const matchSearch =
        !searchQuery.trim() ||
        sc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sc.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sc.targetCategory.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [sizeCharts, filterCategory, searchQuery]);

  // Start creating a new size chart
  const handleStartCreate = () => {
    const newId = `sc-${Date.now()}`;
    const newDraft: CategorySizeChart = {
      id: newId,
      title: 'New Category Size Chart',
      targetCategory: 'women',
      categoryLabel: 'Women',
      description: 'Standard and customized sizing guide for this collection.',
      notes: 'Measurements in inches with standard garment ease.',
      defaultUnit: 'inches',
      isPublished: true,
      updatedAt: new Date().toISOString(),
      columns: [
        { id: 'shoulder', name: 'Shoulder' },
        { id: 'chest', name: 'Chest / Bust' },
        { id: 'waist', name: 'Waist' },
        { id: 'hip', name: 'Hip' },
        { id: 'length', name: 'Shirt / Kurta Length' },
      ],
      rows: [
        {
          id: 'row-s',
          sizeName: 'Small',
          isCustom: false,
          values: { shoulder: '14.5', chest: '38', waist: '36', hip: '41', length: '39' },
          valuesCm: { shoulder: '36.8', chest: '96.5', waist: '91.4', hip: '104.1', length: '99.1' },
        },
        {
          id: 'row-m',
          sizeName: 'Medium',
          isCustom: false,
          values: { shoulder: '15', chest: '40', waist: '38', hip: '43', length: '40' },
          valuesCm: { shoulder: '38.1', chest: '101.6', waist: '96.5', hip: '109.2', length: '101.6' },
        },
        {
          id: 'row-l',
          sizeName: 'Large',
          isCustom: false,
          values: { shoulder: '15.5', chest: '43', waist: '41', hip: '46', length: '41' },
          valuesCm: { shoulder: '39.4', chest: '109.2', waist: '104.1', hip: '116.8', length: '104.1' },
        },
        {
          id: 'row-custom',
          sizeName: 'Customized',
          isCustom: true,
          values: { shoulder: 'Your Preference', chest: 'Tailored to Fit', waist: 'Tailored to Fit', hip: 'Tailored to Fit', length: 'Your Preference' },
          valuesCm: { shoulder: 'Custom Atelier', chest: 'Custom Atelier', waist: 'Custom Atelier', hip: 'Custom Atelier', length: 'Custom Atelier' },
        },
      ],
    };
    setDraftChart(newDraft);
    setIsCreatingNew(true);
    setIsEditing(true);
    setEditorSubTab('table');
  };

  // Start editing existing chart
  const handleStartEdit = (chart: CategorySizeChart) => {
    setDraftChart(JSON.parse(JSON.stringify(chart)));
    setIsCreatingNew(false);
    setIsEditing(true);
    setEditorSubTab('table');
  };

  // Open Preview Modal
  const handleOpenPreview = (chart: CategorySizeChart) => {
    setPreviewChart(chart);
    setPreviewUnit(chart.defaultUnit || 'inches');
    setPreviewSelectedSize(chart.rows[0]?.sizeName || 'Small');
  };

  // Prompt Duplicate
  const handleOpenDuplicate = (chart: CategorySizeChart) => {
    setDuplicateModal({
      isOpen: true,
      sourceChart: chart,
      newTitle: `${chart.title} (Duplicate)`,
      newCategory: `${chart.targetCategory}-custom`,
    });
  };

  const handleConfirmDuplicate = () => {
    if (!duplicateModal.sourceChart) return;
    const created = duplicateSizeChart(
      duplicateModal.sourceChart.id,
      duplicateModal.newTitle.trim(),
      duplicateModal.newCategory.trim()
    );
    setDuplicateModal({ isOpen: false, sourceChart: null, newTitle: '', newCategory: '' });
    handleStartEdit(created);
  };

  // Prompt Delete
  const handleOpenDelete = (chart: CategorySizeChart) => {
    setDeleteModal({
      isOpen: true,
      chartId: chart.id,
      title: chart.title,
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteModal.chartId) return;
    deleteSizeChart(deleteModal.chartId);
    if (draftChart?.id === deleteModal.chartId) {
      setIsEditing(false);
      setDraftChart(null);
    }
    setDeleteModal({ isOpen: false, chartId: '', title: '' });
  };

  // --- DRAFT MUTATIONS ---

  // Cell Value Change
  const handleCellValueChange = (
    rowId: string,
    colId: string,
    value: string,
    unit: 'inches' | 'cm'
  ) => {
    if (!draftChart) return;
    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        rows: prev.rows.map((row) => {
          if (row.id !== rowId) return row;
          if (unit === 'inches') {
            const nextValues = { ...row.values, [colId]: value };
            // auto calculate cm if numeric and not customized
            let nextValuesCm = { ...(row.valuesCm || {}) };
            const num = parseFloat(value);
            if (!isNaN(num) && !row.isCustom) {
              nextValuesCm[colId] = (num * 2.54).toFixed(1);
            }
            return { ...row, values: nextValues, valuesCm: nextValuesCm };
          } else {
            const nextValuesCm = { ...(row.valuesCm || {}), [colId]: value };
            return { ...row, valuesCm: nextValuesCm };
          }
        }),
      };
    });
  };

  // Add Column / Measurement Field
  const handleAddColumn = (nameToAdd?: string) => {
    if (!draftChart) return;
    const name = nameToAdd || 'New Measurement';
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '_') + '_' + Math.random().toString(36).substr(2, 4);
    const newCol: SizeChartColumn = { id, name };

    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        columns: [...prev.columns, newCol],
        rows: prev.rows.map((r) => ({
          ...r,
          values: { ...r.values, [id]: r.isCustom ? 'Tailored' : '-' },
          valuesCm: { ...(r.valuesCm || {}), [id]: r.isCustom ? 'Tailored' : '-' },
        })),
      };
    });
    showToast(`Added measurement field "${name}".`, 'success');
  };

  // Rename Column
  const handleRenameColumn = (colId: string, newName: string) => {
    if (!draftChart) return;
    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        columns: prev.columns.map((c) => (c.id === colId ? { ...c, name: newName } : c)),
      };
    });
  };

  // Reorder Column (left / right)
  const handleReorderColumn = (index: number, direction: 'left' | 'right') => {
    if (!draftChart) return;
    const cols = [...draftChart.columns];
    const targetIdx = direction === 'left' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= cols.length) return;

    const temp = cols[index];
    cols[index] = cols[targetIdx];
    cols[targetIdx] = temp;

    setDraftChart((prev) => (prev ? { ...prev, columns: cols } : null));
  };

  // Remove Column
  const handleRemoveColumn = (colId: string) => {
    if (!draftChart) return;
    if (draftChart.columns.length <= 1) {
      showToast('A size chart must have at least one measurement field.', 'error');
      return;
    }
    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        columns: prev.columns.filter((c) => c.id !== colId),
      };
    });
  };

  // Add Size Option / Row
  const handleAddRow = (sizeNameToAdd?: string, isCustom = false) => {
    if (!draftChart) return;
    const name = sizeNameToAdd || (isCustom ? 'Customized' : 'New Size');
    const rowId = 'row-' + Math.random().toString(36).substr(2, 6);

    const initialValues: Record<string, string> = {};
    const initialValuesCm: Record<string, string> = {};
    draftChart.columns.forEach((col) => {
      initialValues[col.id] = isCustom ? 'Tailored to Fit' : '-';
      initialValuesCm[col.id] = isCustom ? 'Custom Atelier' : '-';
    });

    const newRow: SizeChartRow = {
      id: rowId,
      sizeName: name,
      isCustom,
      values: initialValues,
      valuesCm: initialValuesCm,
    };

    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        rows: [...prev.rows, newRow],
      };
    });
    showToast(`Added size option "${name}".`, 'success');
  };

  // Rename Row / Size
  const handleRenameRow = (rowId: string, newName: string) => {
    if (!draftChart) return;
    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        rows: prev.rows.map((r) => (r.id === rowId ? { ...r, sizeName: newName } : r)),
      };
    });
  };

  // Toggle IsCustom for Row
  const handleToggleRowCustom = (rowId: string) => {
    if (!draftChart) return;
    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        rows: prev.rows.map((r) => {
          if (r.id !== rowId) return r;
          const nextCustom = !r.isCustom;
          return {
            ...r,
            isCustom: nextCustom,
            sizeName: nextCustom && r.sizeName !== 'Customized' ? 'Customized' : r.sizeName,
          };
        }),
      };
    });
  };

  // Reorder Row (up / down)
  const handleReorderRow = (index: number, direction: 'up' | 'down') => {
    if (!draftChart) return;
    const rows = [...draftChart.rows];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= rows.length) return;

    const temp = rows[index];
    rows[index] = rows[targetIdx];
    rows[targetIdx] = temp;

    setDraftChart((prev) => (prev ? { ...prev, rows } : null));
  };

  // Remove Row
  const handleRemoveRow = (rowId: string) => {
    if (!draftChart) return;
    if (draftChart.rows.length <= 1) {
      showToast('A size chart must have at least one size option.', 'error');
      return;
    }
    setDraftChart((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        rows: prev.rows.filter((r) => r.id !== rowId),
      };
    });
  };

  // Save Changes (Draft Save)
  const handleSaveChanges = (publishNow = false) => {
    if (!draftChart) return;
    if (!draftChart.title.trim()) {
      showToast('Please provide a title for the size chart.', 'error');
      return;
    }

    const payload = {
      ...draftChart,
      isPublished: publishNow ? true : draftChart.isPublished,
      updatedAt: new Date().toISOString(),
    };

    if (isCreatingNew) {
      addSizeChart(payload);
    } else {
      updateSizeChart(draftChart.id, payload);
      showToast(
        publishNow
          ? `Size chart "${payload.title}" saved and published successfully.`
          : `Size chart "${payload.title}" changes saved.`,
        'success'
      );
    }

    setIsEditing(false);
    setDraftChart(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Intro */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-stone-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-9 h-9 rounded-xl bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center font-bold">
              <Ruler className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-bold text-stone-900 leading-tight">
                Size Chart & Atelier Customization
              </h1>
              <p className="text-xs text-stone-500 font-sans">
                Full administrative control: create, edit, duplicate, and publish category-wise charts with custom measurement fields.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={resetSizeCharts}
            className="px-3 py-2 text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            title="Reset to store default charts"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleStartCreate}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white bg-[#B91C1C] hover:bg-[#991b1b] rounded-lg transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Size Chart</span>
          </button>
        </div>
      </div>

      {/* Main View: List or Editor */}
      {!isEditing ? (
        <div className="space-y-4">
          {/* Filters & Category Tabs */}
          <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Category pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none text-xs">
              <button
                type="button"
                onClick={() => setFilterCategory('all')}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  filterCategory === 'all'
                    ? 'bg-[#211C1D] text-white shadow-xs'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                All Categories ({sizeCharts.length})
              </button>
              {STANDARD_CATEGORY_TARGETS.map((cat) => {
                const count = sizeCharts.filter(
                  (sc) => sc.targetCategory.toLowerCase() === cat.id.toLowerCase()
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFilterCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      filterCategory === cat.id
                        ? 'bg-[#B91C1C] text-white shadow-xs'
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    {cat.label} {count > 0 && <span className="opacity-75">({count})</span>}
                  </button>
                );
              })}
            </div>

            {/* Search */}
            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search size charts..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCharts.map((chart) => {
              const hasCustom = chart.rows.some((r) => r.isCustom);
              const sizesSummary = chart.rows.map((r) => r.sizeName).join(', ');

              return (
                <div
                  key={chart.id}
                  className="bg-white rounded-xl border border-stone-200 p-5 shadow-2xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div>
                    {/* Top Status & Category Badge */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-stone-100 text-stone-700 border border-stone-200">
                        {chart.categoryLabel || chart.targetCategory}
                      </span>

                      <button
                        type="button"
                        onClick={() => publishSizeChart(chart.id, !chart.isPublished)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider cursor-pointer transition-colors ${
                          chart.isPublished
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                        }`}
                        title="Click to toggle publish status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            chart.isPublished ? 'bg-emerald-600' : 'bg-amber-500'
                          }`}
                        />
                        <span>{chart.isPublished ? 'Published' : 'Draft'}</span>
                      </button>
                    </div>

                    <h3 className="font-serif text-lg font-bold text-stone-900 leading-tight mb-1">
                      {chart.title}
                    </h3>
                    <p className="text-xs text-stone-500 line-clamp-2 mb-3">
                      {chart.description || 'No description provided.'}
                    </p>

                    {/* Metadata chips */}
                    <div className="space-y-1.5 mb-4 text-xs">
                      <div className="flex items-center justify-between text-stone-600 bg-stone-50 px-2.5 py-1.5 rounded-md">
                        <span className="text-[11px] font-medium text-stone-500">Size Options:</span>
                        <span className="font-medium text-stone-900 font-mono text-[11px] truncate max-w-[180px]">
                          {sizesSummary}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-stone-600 bg-stone-50 px-2.5 py-1.5 rounded-md">
                        <span className="text-[11px] font-medium text-stone-500">Measurements:</span>
                        <span className="font-medium text-stone-900">
                          {chart.columns.length} Fields ({chart.columns.map((c) => c.name).slice(0, 2).join(', ')}...)
                        </span>
                      </div>

                      {hasCustom && (
                        <div className="flex items-center gap-1.5 text-amber-800 bg-amber-50/70 border border-amber-200/60 px-2.5 py-1 rounded-md text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>Customized Atelier Measurement Form connected</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(chart)}
                      className="px-2.5 py-1.5 text-xs text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                      title="Preview how customers view this size chart"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenDuplicate(chart)}
                        className="p-1.5 text-stone-500 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors cursor-pointer"
                        title="Duplicate for another category"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenDelete(chart)}
                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        title="Delete size chart"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(chart)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#211C1D] hover:bg-[#B91C1C] rounded-md transition-colors flex items-center gap-1 cursor-pointer ml-1"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit Chart</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredCharts.length === 0 && (
              <div className="col-span-full p-12 text-center bg-white rounded-xl border border-dashed border-stone-300">
                <Ruler className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                <h3 className="text-base font-semibold text-stone-800">No size charts match criteria</h3>
                <p className="text-xs text-stone-500 mb-4">Try adjusting your category filter or search query.</p>
                <button
                  type="button"
                  onClick={handleStartCreate}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg cursor-pointer"
                >
                  Create New Size Chart
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ================== EDITOR VIEW ================== */
        draftChart && (
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            {/* Editor Header */}
            <div className="p-5 border-b border-stone-200 bg-stone-50/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setDraftChart(null);
                  }}
                  className="p-2 text-stone-500 hover:text-stone-900 bg-white border border-stone-200 rounded-lg cursor-pointer transition-colors shadow-2xs"
                  title="Back to size charts list"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#B91C1C]/10 text-[#B91C1C]">
                      {isCreatingNew ? 'Creating New Size Chart' : 'Editing Size Chart'}
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        draftChart.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {draftChart.isPublished ? 'Published' : 'Draft Mode'}
                    </span>
                  </div>
                  <h2 className="font-serif text-xl font-bold text-stone-900 mt-0.5">
                    {draftChart.title || 'Untitled Size Chart'}
                  </h2>
                </div>
              </div>

              {/* Action Buttons: Save Changes, Save & Publish */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setDraftChart(null);
                  }}
                  className="px-3 py-2 text-xs font-medium text-stone-600 bg-white border border-stone-200 hover:bg-stone-50 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveChanges(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-800 bg-stone-100 hover:bg-stone-200 border border-stone-300 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveChanges(true)}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#B91C1C] hover:bg-[#991b1b] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Save & Publish</span>
                </button>
              </div>
            </div>

            {/* Basic Info Bar (Title, Category, Notes, Published toggle) */}
            <div className="p-5 border-b border-stone-200 bg-white grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Size Chart Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={draftChart.title}
                  onChange={(e) => setDraftChart({ ...draftChart, title: e.target.value })}
                  placeholder="e.g. Women's Eastern Pret & Kurtas"
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Assigned Category / Subcategory
                </label>
                <select
                  value={draftChart.targetCategory}
                  onChange={(e) => {
                    const selected = STANDARD_CATEGORY_TARGETS.find((c) => c.id === e.target.value);
                    setDraftChart({
                      ...draftChart,
                      targetCategory: e.target.value,
                      categoryLabel: selected?.label || e.target.value,
                    });
                  }}
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white cursor-pointer"
                >
                  {STANDARD_CATEGORY_TARGETS.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} ({cat.id})
                    </option>
                  ))}
                  <option value="custom">Custom Category / Subcategory</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Publish to Storefront
                </label>
                <div className="flex items-center gap-3 mt-1.5">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftChart.isPublished}
                      onChange={(e) => setDraftChart({ ...draftChart, isPublished: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                  <span className="text-xs text-stone-600 font-medium">
                    {draftChart.isPublished ? 'Visible to customers' : 'Draft (hidden from store)'}
                  </span>
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description & Customer Notes
                </label>
                <input
                  type="text"
                  value={draftChart.notes || ''}
                  onChange={(e) => setDraftChart({ ...draftChart, notes: e.target.value })}
                  placeholder="e.g. Loose fit ease of +2 to +3 inches added to finished garment. Atelier tailored for custom size."
                  className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white"
                />
              </div>
            </div>

            {/* Sub-tabs: Table Matrix, Manage Columns, Manage Sizes, Live Customer Preview */}
            <div className="px-3 sm:px-5 pt-3 border-b border-stone-200 bg-stone-50/40 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setEditorSubTab('table')}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    editorSubTab === 'table'
                      ? 'border-[#B91C1C] text-[#B91C1C]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Editable Measurement Matrix
                </button>
                <button
                  type="button"
                  onClick={() => setEditorSubTab('columns')}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    editorSubTab === 'columns'
                      ? 'border-[#B91C1C] text-[#B91C1C]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Measurement Fields ({draftChart.columns.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEditorSubTab('sizes')}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    editorSubTab === 'sizes'
                      ? 'border-[#B91C1C] text-[#B91C1C]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Size Options ({draftChart.rows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setEditorSubTab('preview')}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    editorSubTab === 'preview'
                      ? 'border-[#B91C1C] text-[#B91C1C]'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Customer Preview</span>
                </button>
              </div>

              {/* Unit Toggle inside Editor */}
              {editorSubTab === 'table' && (
                <div className="flex items-center gap-1.5 text-xs pb-2">
                  <span className="text-stone-500 font-medium">Display Unit:</span>
                  <div className="inline-flex rounded-lg border border-stone-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setEditingUnit('inches')}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                        editingUnit === 'inches' ? 'bg-[#211C1D] text-white shadow-xs' : 'text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      Inches
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingUnit('cm')}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                        editingUnit === 'cm' ? 'bg-[#211C1D] text-white shadow-xs' : 'text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      CM
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* TAB 1: EDITABLE MEASUREMENT MATRIX */}
            {editorSubTab === 'table' && (
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="text-xs text-stone-500">
                    Click any cell to edit the value. Numbers typed in Inches automatically calculate CM values.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddRow('Custom Size')}
                      className="px-2.5 py-1.5 text-xs font-medium bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Size Row</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddColumn()}
                      className="px-2.5 py-1.5 text-xs font-medium bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Measurement Column</span>
                    </button>
                  </div>
                </div>

                {/* The Responsive Table Grid */}
                <div className="overflow-x-auto border border-stone-200 rounded-xl shadow-2xs">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-[#F5EFE6] text-[#211C1D] border-b border-stone-200">
                      <tr>
                        <th className="py-3 px-4 font-bold uppercase tracking-wider text-[11px] sticky left-0 bg-[#F5EFE6] z-10 min-w-[140px] border-r border-stone-200">
                          Size Option
                        </th>
                        {draftChart.columns.map((col, idx) => (
                          <th
                            key={col.id}
                            className="py-3 px-3 font-semibold text-[11px] min-w-[130px] border-r border-stone-200/60 last:border-r-0"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="truncate">{col.name}</span>
                              <span className="font-mono text-[10px] text-stone-500 lowercase">({editingUnit})</span>
                            </div>
                          </th>
                        ))}
                        <th className="py-3 px-3 text-center w-16">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {draftChart.rows.map((row, rIdx) => {
                        const isCustom = row.isCustom;

                        return (
                          <tr
                            key={row.id}
                            className={`transition-colors ${
                              isCustom ? 'bg-amber-50/50 hover:bg-amber-100/40' : 'hover:bg-stone-50'
                            }`}
                          >
                            {/* Row Header (Size Name + Custom Indicator) */}
                            <td className="py-2.5 px-4 sticky left-0 bg-white border-r border-stone-200 z-10">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {isCustom && (
                                    <span title="Custom Atelier"><Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" /></span>
                                  )}
                                  <input
                                    type="text"
                                    value={row.sizeName}
                                    onChange={(e) => handleRenameRow(row.id, e.target.value)}
                                    className="font-serif font-bold text-stone-900 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-[#B91C1C] focus:outline-none px-1 py-0.5 text-xs w-full"
                                  />
                                </div>
                              </div>
                            </td>

                            {/* Cells for Columns */}
                            {draftChart.columns.map((col) => {
                              const cellVal =
                                editingUnit === 'inches'
                                  ? row.values[col.id] || ''
                                  : row.valuesCm?.[col.id] || row.values[col.id] || '';

                              return (
                                <td
                                  key={col.id}
                                  className="py-2 px-2 border-r border-stone-100 last:border-r-0"
                                >
                                  <input
                                    type="text"
                                    value={cellVal}
                                    onChange={(e) =>
                                      handleCellValueChange(row.id, col.id, e.target.value, editingUnit)
                                    }
                                    placeholder={isCustom ? 'Tailored' : '0.0'}
                                    className={`w-full px-2.5 py-1.5 rounded text-xs font-mono transition-colors focus:outline-none focus:ring-1 focus:ring-[#B91C1C] ${
                                      isCustom
                                        ? 'bg-amber-100/40 text-amber-950 border border-amber-200/60'
                                        : 'bg-stone-50 border border-stone-200 focus:bg-white text-stone-900'
                                    }`}
                                  />
                                </td>
                              );
                            })}

                            {/* Row Actions */}
                            <td className="py-2 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRow(row.id)}
                                  className="p-1 text-stone-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                                  title="Remove this size option"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: MEASUREMENT FIELDS / COLUMNS MANAGEMENT */}
            {editorSubTab === 'columns' && (
              <div className="p-5 space-y-6">
                <div>
                  <h3 className="font-serif text-base font-bold text-stone-900 mb-1">
                    Manage Measurement Columns
                  </h3>
                  <p className="text-xs text-stone-500">
                    Add, rename, reorder, or delete measurement points for this size chart (e.g. Shoulder, Bust, Waist, Hip, Armhole, Trouser Length, Thigh, etc.).
                  </p>
                </div>

                {/* Quick Add from Standard Couture Suggestions */}
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700 block mb-2">
                    Quick-Add Standard Measurement Fields:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABLE_MEASUREMENT_SUGGESTIONS.map((sug) => {
                      const alreadyAdded = draftChart.columns.some(
                        (c) => c.name.toLowerCase() === sug.toLowerCase()
                      );
                      return (
                        <button
                          key={sug}
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => handleAddColumn(sug)}
                          className={`px-2.5 py-1 text-xs rounded-md transition-colors flex items-center gap-1 cursor-pointer ${
                            alreadyAdded
                              ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                              : 'bg-white border border-stone-200 text-stone-700 hover:border-[#B91C1C] hover:text-[#B91C1C]'
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>{sug}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Existing Columns List with Reordering */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-500 px-3">
                    <span>Field Order & Name</span>
                    <span>Reorder & Delete</span>
                  </div>

                  {draftChart.columns.map((col, idx) => (
                    <div
                      key={col.id}
                      className="flex items-center justify-between gap-3 p-3 bg-white border border-stone-200 rounded-lg hover:border-stone-300 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 font-mono text-xs flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={col.name}
                          onChange={(e) => handleRenameColumn(col.id, e.target.value)}
                          className="font-medium text-stone-900 border border-stone-200 rounded px-2.5 py-1 text-xs w-full max-w-sm focus:outline-none focus:ring-1 focus:ring-[#B91C1C]"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleReorderColumn(idx, 'left')}
                          className={`p-1.5 rounded transition-colors ${
                            idx === 0 ? 'text-stone-300' : 'text-stone-600 hover:bg-stone-100 cursor-pointer'
                          }`}
                          title="Move Left / Earlier"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          disabled={idx === draftChart.columns.length - 1}
                          onClick={() => handleReorderColumn(idx, 'right')}
                          className={`p-1.5 rounded transition-colors ${
                            idx === draftChart.columns.length - 1
                              ? 'text-stone-300'
                              : 'text-stone-600 hover:bg-stone-100 cursor-pointer'
                          }`}
                          title="Move Right / Later"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveColumn(col.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer ml-2"
                          title="Remove Field"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: SIZE OPTIONS MANAGEMENT */}
            {editorSubTab === 'sizes' && (
              <div className="p-5 space-y-6">
                <div>
                  <h3 className="font-serif text-base font-bold text-stone-900 mb-1">
                    Manage Size Options
                  </h3>
                  <p className="text-xs text-stone-500">
                    Define sizes like Small, Medium, Large, Customized, or additional sizes like XS, XL, XXL. Mark any size as "Customized" to connect it directly to the customer measurement modal.
                  </p>
                </div>

                {/* Quick Add Presets */}
                <div className="flex items-center gap-2 flex-wrap p-4 bg-stone-50 rounded-xl border border-stone-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700 mr-2">
                    Add Common Sizes:
                  </span>
                  {['XS', 'Small', 'Medium', 'Large', 'XL', 'XXL', 'Customized'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleAddRow(s, s === 'Customized')}
                      className="px-3 py-1 text-xs font-semibold bg-white border border-stone-200 text-stone-800 hover:border-[#B91C1C] hover:text-[#B91C1C] rounded-md transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{s}</span>
                    </button>
                  ))}
                </div>

                {/* Existing Sizes List */}
                <div className="space-y-2">
                  {draftChart.rows.map((row, idx) => (
                    <div
                      key={row.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 border rounded-lg transition-colors ${
                        row.isCustom ? 'bg-amber-50/50 border-amber-200' : 'bg-white border-stone-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 font-mono text-xs flex items-center justify-center font-bold shrink-0">
                          {idx + 1}
                        </span>

                        <input
                          type="text"
                          value={row.sizeName}
                          onChange={(e) => handleRenameRow(row.id, e.target.value)}
                          className="font-serif font-bold text-stone-900 border border-stone-200 rounded px-2.5 py-1 text-xs w-full sm:w-48 focus:outline-none focus:ring-1 focus:ring-[#B91C1C]"
                        />

                        {/* Customized Atelier Toggle */}
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer sm:ml-2">
                          <input
                            type="checkbox"
                            checked={row.isCustom || false}
                            onChange={() => handleToggleRowCustom(row.id)}
                            className="rounded text-[#B91C1C] focus:ring-[#B91C1C] shrink-0"
                          />
                          <span className={row.isCustom ? 'text-amber-800 font-bold flex items-center gap-1' : 'text-stone-500'}>
                            <Sparkles className="w-3 h-3 text-amber-600 shrink-0 inline mr-1" />
                            Custom Atelier Tailoring (Opens Measurement Form)
                          </span>
                        </label>
                      </div>

                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleReorderRow(idx, 'up')}
                          className={`p-1.5 rounded transition-colors ${
                            idx === 0 ? 'text-stone-300' : 'text-stone-600 hover:bg-stone-100 cursor-pointer'
                          }`}
                          title="Move Up"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          disabled={idx === draftChart.rows.length - 1}
                          onClick={() => handleReorderRow(idx, 'down')}
                          className={`p-1.5 rounded transition-colors ${
                            idx === draftChart.rows.length - 1
                              ? 'text-stone-300'
                              : 'text-stone-600 hover:bg-stone-100 cursor-pointer'
                          }`}
                          title="Move Down"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer ml-2"
                          title="Delete Size"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: CUSTOMER PREVIEW INLINE */}
            {editorSubTab === 'preview' && (
              <div className="p-6 bg-[#FCFAF7] border-t border-stone-200">
                <div className="max-w-2xl mx-auto bg-white border border-[#211C1D]/15 p-6 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-[#211C1D]/10 mb-4">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center">
                        <Ruler className="w-3.5 h-3.5" />
                      </div>
                      <h3 className="font-serif text-lg font-bold text-stone-900">{draftChart.title}</h3>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Live Customer View
                    </span>
                  </div>

                  {/* Size Option Cards */}
                  <div className="mb-4">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-700 block mb-2">
                      Size Options:
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {draftChart.rows.map((row) => {
                        const isCustom = row.isCustom;
                        return (
                          <div
                            key={row.id}
                            className={`p-3 text-center border text-xs ${
                              isCustom
                                ? 'bg-amber-50 border-[#C9AA72] text-[#211C1D]'
                                : 'bg-white border-stone-200 text-stone-900'
                            }`}
                          >
                            {isCustom ? (
                              <div className="flex items-center justify-center gap-1 text-[10px] text-amber-700 font-bold mb-0.5">
                                <Sparkles className="w-3 h-3" />
                                <span>Atelier</span>
                              </div>
                            ) : (
                              <span className="text-[10px] uppercase font-mono tracking-wider opacity-60 block mb-0.5">
                                Standard
                              </span>
                            )}
                            <strong className="block font-serif">{row.sizeName}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Measurement Matrix */}
                  <div className="overflow-x-auto border border-stone-200">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F5EFE6] text-[#211C1D]">
                        <tr>
                          <th className="py-2.5 px-3">Size</th>
                          {draftChart.columns.map((c) => (
                            <th key={c.id} className="py-2.5 px-3">
                              {c.name} ({editingUnit})
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-200">
                        {draftChart.rows.map((r) => (
                          <tr key={r.id} className={r.isCustom ? 'bg-amber-50/50' : ''}>
                            <td className="py-2 px-3 font-semibold">{r.sizeName}</td>
                            {draftChart.columns.map((c) => (
                              <td key={c.id} className="py-2 px-3 font-mono">
                                {editingUnit === 'inches'
                                  ? r.values[c.id] || '-'
                                  : r.valuesCm?.[c.id] || r.values[c.id] || '-'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {draftChart.notes && (
                    <p className="mt-3 text-xs text-stone-500 italic">• {draftChart.notes}</p>
                  )}
                </div>
              </div>
            )}

            {/* Editor Bottom Actions Bar */}
            <div className="p-4 border-t border-stone-200 bg-stone-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-stone-500">
                Last modified: {new Date(draftChart.updatedAt || Date.now()).toLocaleTimeString()}
              </span>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveChanges(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-800 bg-white hover:bg-stone-100 border border-stone-300 rounded-lg transition-colors cursor-pointer"
                >
                  Save Draft
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveChanges(true)}
                  className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-white bg-[#B91C1C] hover:bg-[#991b1b] rounded-lg transition-colors cursor-pointer shadow-xs"
                >
                  Save & Publish
                </button>
              </div>
            </div>
          </div>
        )
      )}

      {/* ================== PREVIEW MODAL ================== */}
      {previewChart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/60 backdrop-blur-2xs">
          <div className="relative w-full max-w-2xl bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl p-4 sm:p-6 z-10 max-h-[92dvh] overflow-y-auto rounded-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#211C1D]/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center">
                  <Ruler className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-bold text-[#211C1D]">
                    {previewChart.title}
                  </h3>
                  <span className="text-[11px] text-stone-500 uppercase tracking-wider block">
                    Interactive Customer Preview
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewChart(null)}
                className="p-1.5 text-stone-400 hover:text-stone-900 rounded-full hover:bg-stone-200/50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Size Options Buttons (Small, Medium, Large, Customized) */}
            <div className="mt-4 mb-5 p-3.5 bg-[#F5EFE6]/70 border border-[#211C1D]/10">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-[#211C1D]">
                  Select Size:
                </span>
                <span className="text-[11px] text-stone-500">
                  Active: <strong className="text-[#B91C1C]">{previewSelectedSize}</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {previewChart.rows.map((row) => {
                  const isSelected = previewSelectedSize === row.sizeName;
                  const isCustom = row.isCustom;

                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => {
                        setPreviewSelectedSize(row.sizeName);
                        if (isCustom) {
                          setPreviewCustomFormOpen(true);
                        }
                      }}
                      className={`p-2.5 text-center border transition-all cursor-pointer flex flex-col items-center justify-center ${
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
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span className="text-[10px] uppercase font-bold tracking-wider">Atelier</span>
                        </div>
                      ) : (
                        <span className="text-[10px] uppercase font-mono tracking-wider opacity-75 mb-0.5">
                          Standard
                        </span>
                      )}
                      <span className="font-serif text-sm font-semibold">{row.sizeName}</span>
                      {isCustom && (
                        <span className="text-[9px] mt-0.5 opacity-80">Click opens form</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Units Toggle */}
            <div className="flex items-center justify-between mb-3 text-xs">
              <span className="text-stone-600 font-medium">{previewChart.categoryLabel} Dimensions</span>
              <div className="flex items-center gap-1">
                <span className="text-stone-500 mr-1">Units:</span>
                <button
                  type="button"
                  onClick={() => setPreviewUnit('inches')}
                  className={`px-2 py-0.5 font-mono cursor-pointer ${
                    previewUnit === 'inches' ? 'bg-[#211C1D] text-white' : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  Inches
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewUnit('cm')}
                  className={`px-2 py-0.5 font-mono cursor-pointer ${
                    previewUnit === 'cm' ? 'bg-[#211C1D] text-white' : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  CM
                </button>
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto border border-stone-200 mb-4">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F5EFE6] text-[#211C1D] uppercase text-[11px] font-semibold border-b border-stone-200">
                  <tr>
                    <th className="py-2.5 px-3">Size</th>
                    {previewChart.columns.map((col) => (
                      <th key={col.id} className="py-2.5 px-3">
                        {col.name} ({previewUnit})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {previewChart.rows.map((row) => {
                    const isSelected = previewSelectedSize === row.sizeName;
                    return (
                      <tr
                        key={row.id}
                        onClick={() => {
                          setPreviewSelectedSize(row.sizeName);
                          if (row.isCustom) setPreviewCustomFormOpen(true);
                        }}
                        className={`cursor-pointer transition-colors ${
                          row.isCustom
                            ? isSelected
                              ? 'bg-amber-100 font-semibold'
                              : 'bg-amber-50/50 hover:bg-amber-100/40'
                            : isSelected
                            ? 'bg-[#B91C1C]/10 font-semibold'
                            : 'hover:bg-stone-50'
                        }`}
                      >
                        <td className="py-2 px-3 font-semibold">{row.sizeName}</td>
                        {previewChart.columns.map((col) => (
                          <td key={col.id} className="py-2 px-3 font-mono">
                            {previewUnit === 'inches'
                              ? row.values[col.id] || '-'
                              : row.valuesCm?.[col.id] || row.values[col.id] || '-'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {previewChart.notes && (
              <p className="text-xs text-stone-500 mb-4">• {previewChart.notes}</p>
            )}

            <div className="pt-3 border-t border-stone-200 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewChart(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#211C1D] hover:bg-stone-800 rounded-md cursor-pointer"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================== DUPLICATE MODAL ================== */}
      {duplicateModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="relative w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-stone-200">
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-1">
              Duplicate Size Chart
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Duplicate "{duplicateModal.sourceChart?.title}" to use as a baseline for another category or garment type.
            </p>

            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  New Title
                </label>
                <input
                  type="text"
                  value={duplicateModal.newTitle}
                  onChange={(e) =>
                    setDuplicateModal((prev) => ({ ...prev, newTitle: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Target Category
                </label>
                <select
                  value={duplicateModal.newCategory}
                  onChange={(e) =>
                    setDuplicateModal((prev) => ({ ...prev, newCategory: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#B91C1C] focus:bg-white cursor-pointer"
                >
                  {STANDARD_CATEGORY_TARGETS.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} ({cat.id})
                    </option>
                  ))}
                  <option value="custom">Custom Category</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() =>
                  setDuplicateModal({ isOpen: false, sourceChart: null, newTitle: '', newCategory: '' })
                }
                className="px-3.5 py-2 text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDuplicate}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991b1b] rounded-lg cursor-pointer flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Create Duplicate</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================== DELETE MODAL ================== */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="relative w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl border border-stone-200">
            <h3 className="font-serif text-lg font-bold text-red-700 mb-1">
              Delete Size Chart?
            </h3>
            <p className="text-xs text-stone-600 mb-4">
              Are you sure you want to delete <strong className="text-stone-900">"{deleteModal.title}"</strong>? This will remove it from the storefront and customer size charts.
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ isOpen: false, chartId: '', title: '' })}
                className="px-3.5 py-2 text-xs font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Chart</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Customized Measurement Modal */}
      <CustomizedMeasurementModal
        isOpen={previewCustomFormOpen}
        onClose={() => setPreviewCustomFormOpen(false)}
      />
    </div>
  );
};
