/**
 * Utility to auto-generate unique, professional SKUs for store products
 * based on product name and category.
 */

export function generateProductSku(
  name: string,
  category: string,
  subcategory?: string,
  slotNumber?: number
): string {
  // Category code mapping for ROSHI'S Atelier
  const categoryCodeMap: Record<string, string> = {
    women: 'WMN',
    'western-wear': 'WST',
    men: 'MEN',
    kids: 'KID',
    'herbal-oil': 'OIL',
    accessories: 'ACC',
  };

  const catLower = (category || '').toLowerCase().trim();
  const catCode =
    categoryCodeMap[catLower] ||
    catLower.replace(/[^a-z0-9]/g, '').slice(0, 3).toUpperCase() ||
    'GEN';

  // Subcategory code (optional 3-character uppercase)
  let subcatCode = '';
  if (subcategory && subcategory.trim()) {
    const subClean = subcategory.replace(/[^a-zA-Z0-9]/g, '');
    if (subClean.length >= 3) {
      subcatCode = subClean.slice(0, 3).toUpperCase();
    }
  }

  // Derive acronym or abbreviation from product name
  let nameCode = '';
  if (name && name.trim()) {
    const words = name
      .trim()
      .split(/\s+/)
      .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
      .filter((w) => w.length > 0);

    if (words.length >= 3) {
      // 3 or more words -> First letter of each word (e.g. "Embroidered Raw Silk" -> "ERS")
      nameCode = words.slice(0, 4).map((w) => w[0].toUpperCase()).join('');
    } else if (words.length === 2) {
      // 2 words -> First two letters of each (e.g. "Raw Silk" -> "RASI")
      nameCode = words.map((w) => w.slice(0, 2).toUpperCase()).join('');
    } else if (words.length === 1) {
      // 1 word -> Up to 4 letters
      nameCode = words[0].slice(0, 4).toUpperCase();
    }
  }

  if (!nameCode) {
    nameCode = subcatCode || 'PRD';
  }

  // Unique 4-digit token
  const randSuffix = Math.floor(1000 + Math.random() * 9000);
  const slotSuffix = slotNumber ? `-${slotNumber.toString().padStart(2, '0')}` : '';

  return `RSH-${catCode}-${nameCode}${slotSuffix}-${randSuffix}`;
}
