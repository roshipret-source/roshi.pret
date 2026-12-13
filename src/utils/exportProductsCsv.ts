import { Product } from '../types';

/**
 * Escapes a cell value for CSV (RFC 4180 standard)
 * Ensures CSV formula injection prevention and proper quote escaping.
 */
function escapeCsvValue(val: any): string {
  if (val === null || val === undefined) {
    return '';
  }
  let str = String(val);
  // Neutralize formula injection in spreadsheet apps (=, +, -, @)
  if (/^[\=\+\-\@]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Escapes XML entities for Microsoft Excel XML SpreadsheetML format
 * Strips invalid XML 1.0 control characters to avoid corrupt workbook warnings.
 */
function escapeXmlValue(val: any): string {
  if (val === null || val === undefined) {
    return '';
  }
  return String(val)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export type ExportFormat = 'csv' | 'excel';

export interface ExportProductsOptions {
  filename?: string;
  scopeLabel?: string;
  format?: ExportFormat;
}

export const EXPORT_HEADERS = [
  'Product ID',
  'SKU',
  'Product Name',
  'Department / Category',
  'Subcategory',
  'Collection',
  'Gender',
  'Regular Price (PKR)',
  'Sale Price (PKR)',
  'Cost Price (PKR)',
  'Current Stock',
  'Low Stock Threshold',
  'Inventory Alert Enabled',
  'Stock Status',
  'Available Sizes',
  'Colors',
  'Fabric / Material',
  'Care Instructions',
  'Badge',
  'Tags',
  'Featured',
  'Bestseller',
  'New Arrival',
  'Slot Number',
  'Primary Image URL',
  'Total Images Count',
  'Total Videos Count',
  'Short Description',
  'Full Description',
  'Date Added',
];

export function extractProductRow(p: Product): { values: any[]; isNumeric: boolean[] } {
  const threshold = p.lowStockThreshold ?? 3;
  let stockStatus = 'In Stock';
  if (p.stock <= 0) {
    stockStatus = 'Out of Stock';
  } else if (p.stock <= threshold) {
    stockStatus = `Low Stock (${p.stock} left)`;
  }

  const sizesStr = Array.isArray(p.sizes) ? p.sizes.join(', ') : '';
  const colorsStr = Array.isArray(p.colors)
    ? p.colors.map((c) => (typeof c === 'string' ? c : c.name)).join(', ')
    : '';
  const tagsStr = Array.isArray(p.tags) ? p.tags.join(', ') : '';
  const primaryImg = p.images?.[0] || '';
  const imagesCount = p.images?.length || 0;
  const videosCount = p.videos?.length || 0;

  const values = [
    p.id || '',
    p.sku || '',
    p.name || '',
    p.category || '',
    p.subcategory || '',
    p.collection || '',
    p.gender || 'unisex',
    p.price ?? '',
    p.salePrice ?? '',
    p.costPrice ?? '',
    p.stock ?? 0,
    threshold,
    p.inventoryAlertEnabled !== false ? 'Yes' : 'No',
    stockStatus,
    sizesStr,
    colorsStr,
    p.fabric || '',
    p.care || '',
    p.badge || '',
    tagsStr,
    p.featured ? 'Yes' : 'No',
    p.bestseller ? 'Yes' : 'No',
    p.newArrival ? 'Yes' : 'No',
    p.slotNumber ?? '',
    primaryImg,
    imagesCount,
    videosCount,
    p.shortDescription || '',
    p.description || '',
    p.createdAt || new Date().toISOString().split('T')[0],
  ];

  const isNumeric = [
    false, // ID
    false, // SKU
    false, // Name
    false, // Category
    false, // Subcategory
    false, // Collection
    false, // Gender
    true,  // Price
    true,  // Sale Price
    true,  // Cost Price
    true,  // Stock
    true,  // Threshold
    false, // Alert Enabled
    false, // Stock Status
    false, // Sizes
    false, // Colors
    false, // Fabric
    false, // Care
    false, // Badge
    false, // Tags
    false, // Featured
    false, // Bestseller
    false, // New Arrival
    true,  // Slot Number
    false, // Image URL
    true,  // Images Count
    true,  // Videos Count
    false, // Short Desc
    false, // Full Desc
    false, // Date
  ];

  return { values, isNumeric };
}

/**
 * Converts an array of products into standard CSV format (RFC 4180 with UTF-8 BOM).
 */
export function convertProductsToCsv(products: Product[]): string {
  const rows = products.map((p) => {
    const { values } = extractProductRow(p);
    return values.map(escapeCsvValue).join(',');
  });

  const headerLine = EXPORT_HEADERS.map(escapeCsvValue).join(',');
  const csvContent = [headerLine, ...rows].join('\r\n');
  return '\uFEFF' + csvContent;
}

/**
 * Converts an array of products into native Microsoft Excel XML Spreadsheet format (.xls).
 * Fully formatted with ROSHI'S luxury header styling, formatted numbers, and column widths.
 */
export function convertProductsToExcelXml(products: Product[]): string {
  const headerCells = EXPORT_HEADERS.map(
    (h) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXmlValue(h)}</Data></Cell>`
  ).join('');

  const rowLines = products.map((p) => {
    const { values, isNumeric } = extractProductRow(p);
    const cells = values.map((val, idx) => {
      const numType = isNumeric[idx] && val !== '' && !isNaN(Number(val));
      if (numType) {
        return `<Cell ss:StyleID="NumberCell"><Data ss:Type="Number">${Number(val)}</Data></Cell>`;
      }
      return `<Cell><Data ss:Type="String">${escapeXmlValue(val)}</Data></Cell>`;
    }).join('');

    return `   <Row>${cells}</Row>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">
  <Title>ROSHI'S Inventory Catalog Export</Title>
  <Author>ROSHI'S Modern Ready-Made Fashion</Author>
  <Created>${new Date().toISOString()}</Created>
 </DocumentProperties>
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal">
   <Alignment ss:Vertical="Center"/>
   <Borders/>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#000000"/>
   <Interior/>
   <NumberFormat/>
   <Protection/>
  </Style>
  <Style ss:ID="Header">
   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
   <Borders>
    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#B91C1C"/>
   </Borders>
   <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#211C1D" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="NumberCell">
   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>
   <NumberFormat ss:Format="#,##0"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Products Inventory">
  <Table ss:DefaultRowHeight="20">
   <Column ss:Width="90"/>
   <Column ss:Width="110"/>
   <Column ss:Width="180"/>
   <Column ss:Width="110"/>
   <Column ss:Width="100"/>
   <Column ss:Width="100"/>
   <Column ss:Width="70"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="70"/>
   <Column ss:Width="90"/>
   <Column ss:Width="90"/>
   <Column ss:Width="100"/>
   <Column ss:Width="100"/>
   <Column ss:Width="100"/>
   <Column ss:Width="120"/>
   <Column ss:Width="130"/>
   <Column ss:Width="70"/>
   <Column ss:Width="70"/>
   <Column ss:Width="100"/>
   <Column ss:Width="70"/>
   <Column ss:Width="70"/>
   <Column ss:Width="70"/>
   <Column ss:Width="70"/>
   <Column ss:Width="180"/>
   <Column ss:Width="80"/>
   <Column ss:Width="80"/>
   <Column ss:Width="160"/>
   <Column ss:Width="200"/>
   <Column ss:Width="90"/>
   <Row ss:Height="26">
    ${headerCells}
   </Row>
${rowLines}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel">
   <FreezePanes/>
   <FrozenNoSplit/>
   <SplitPane>
    <RowNumber>1</RowNumber>
   </SplitPane>
   <ActiveRow>1</ActiveRow>
  </WorksheetOptions>
 </Worksheet>
</Workbook>`;
}

export function generateProductsFileBlob(
  products: Product[],
  format: ExportFormat = 'csv',
  options?: ExportProductsOptions
): { blob: Blob; filename: string; mimeType: string; fileContent: string } {
  const dateStr = new Date().toISOString().split('T')[0];
  const scopeSuffix = options?.scopeLabel
    ? `_${options.scopeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`
    : '';

  const ext = format === 'excel' ? 'xls' : 'csv';
  const defaultFilename = `roshis_products_inventory${scopeSuffix}_${dateStr}.${ext}`;
  const filename = options?.filename || defaultFilename;

  let fileContent: string;
  let mimeType: string;

  if (format === 'excel') {
    fileContent = convertProductsToExcelXml(products);
    mimeType = 'application/vnd.ms-excel;charset=utf-8;';
  } else {
    fileContent = convertProductsToCsv(products);
    mimeType = 'text/csv;charset=utf-8;';
  }

  const blob = new Blob([fileContent], { type: mimeType });
  return { blob, filename, mimeType, fileContent };
}

/**
 * Generates and triggers browser download of the export file (CSV or Excel).
 * Uses bulletproof browser download mechanisms with multiple fallbacks
 * to prevent stuck pages, unhandled rejections, or sandbox blocks.
 */
export function downloadProductsFile(
  products: Product[],
  format: ExportFormat = 'csv',
  options?: ExportProductsOptions
): { success: boolean; filename: string; count: number; error?: string } {
  if (!products || products.length === 0) {
    return {
      success: false,
      filename: '',
      count: 0,
      error: 'Cannot export: No products were provided for export.',
    };
  }

  try {
    const { blob, filename, mimeType, fileContent } = generateProductsFileBlob(
      products,
      format,
      options
    );

    // Multi-fallback download strategy
    let downloadInitiated = false;

    // Strategy 1: URL.createObjectURL + <a download>
    if (typeof window !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
      try {
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.setAttribute('rel', 'noopener noreferrer');
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        downloadInitiated = true;

        // Keep object URL alive for 60 seconds before cleaning up to avoid cancelling slow downloads
        setTimeout(() => {
          if (document.body.contains(link)) {
            document.body.removeChild(link);
          }
          try {
            URL.revokeObjectURL(url);
          } catch {
            // Ignore revoke error
          }
        }, 60000);
      } catch (domErr) {
        console.warn('URL.createObjectURL download failed, trying data URI fallback:', domErr);
      }
    }

    // Strategy 2: Data URI fallback for sandboxed iframes / webviews
    if (!downloadInitiated && typeof window !== 'undefined') {
      try {
        const encodedContent = encodeURIComponent(fileContent);
        const dataUri = `data:${mimeType},${encodedContent}`;
        const fallbackLink = document.createElement('a');
        fallbackLink.setAttribute('href', dataUri);
        fallbackLink.setAttribute('download', filename);
        fallbackLink.style.display = 'none';
        document.body.appendChild(fallbackLink);
        fallbackLink.click();
        downloadInitiated = true;

        setTimeout(() => {
          if (document.body.contains(fallbackLink)) {
            document.body.removeChild(fallbackLink);
          }
        }, 5000);
      } catch (uriErr) {
        console.warn('Data URI fallback failed:', uriErr);
      }
    }

    if (!downloadInitiated) {
      return {
        success: false,
        filename,
        count: products.length,
        error: 'Browser security settings or iframe restrictions prevented direct download.',
      };
    }

    return {
      success: true,
      filename,
      count: products.length,
    };
  } catch (err: any) {
    console.error('downloadProductsFile error:', err);
    return {
      success: false,
      filename: '',
      count: products.length,
      error: err?.message || 'Unexpected error occurred during export generation.',
    };
  }
}

/**
 * Copies the products data to the user's clipboard as CSV or TSV.
 * Allows quick pasting into Excel or Google Sheets even if device downloads are restricted.
 */
export async function copyProductsToClipboard(
  products: Product[],
  format: ExportFormat = 'csv'
): Promise<boolean> {
  if (!products || products.length === 0) return false;
  try {
    const text =
      format === 'excel'
        ? convertProductsToCsv(products).replace(/\uFEFF/, '')
        : convertProductsToCsv(products).replace(/\uFEFF/, '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // Fallback using textarea
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textarea);
    return successful;
  } catch (err) {
    console.warn('Failed to copy products to clipboard:', err);
    return false;
  }
}

/**
 * Backward-compatible CSV exporter
 */
export function downloadProductsCsv(
  products: Product[],
  options?: ExportProductsOptions
): { success: boolean; filename: string; count: number; error?: string } {
  return downloadProductsFile(products, 'csv', options);
}
