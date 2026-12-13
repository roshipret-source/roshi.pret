export interface AccessoryCategoryItem {
  id: string;
  name: string;
  tagline: string;
  image: string;
  defaultImage: string;
  symbol: string;
  defaultDescription: string;
  images?: string[];
  videos?: string[];
  genderTiles?: { men: AccessoryGenderTile; women: AccessoryGenderTile };
  comingSoon?: boolean;
}

export interface AccessoryAuditLogItem {
  id: string;
  adminEmail: string;
  adminRole: string;
  action: 'add_image' | 'remove_image' | 'replace_image' | 'set_cover' | 'add_video' | 'remove_video' | 'replace_video' | 'save_changes' | 'reset_defaults';
  subcategoryId: string;
  subcategoryName: string;
  details: string;
  timestamp: string;
}

export interface AccessoryGenderTile {
  gender: 'men' | 'women';
  label: string;
  displayTitle: string;
  fullTitle: string;
  tagline: string;
  symbol: string;
  image: string;
  description: string;
  buttonText: string;
}

export const ACCESSORIES_EXACT_CATEGORIES = [
  'Jewellery',
  'Watches',
  'Bags',
  'Belts',
  'Wallets',
  'Sunglasses',
  'Ties & Cufflinks',
  'Shawls & Stoles',
  'Fragrances',
  'Shoes',
] as const;

export type AccessoryExactCategory = typeof ACCESSORIES_EXACT_CATEGORIES[number];

export const ACCESSORY_GENDER_TILES: Record<string, { men: AccessoryGenderTile; women: AccessoryGenderTile }> = {
  jewelry: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Jewelry',
      tagline: 'Artisan Solid Brass Karas & Signet Rings',
      symbol: 'JW-M',
      image: 'https://images.unsplash.com/photo-1611591475816-3e4c75908cf4?auto=format&fit=crop&w=900&q=80',
      description: 'Solid non-tarnishing brass karas, hand-buffed signet rings, and understated wrist accents crafted for the modern gentleman.',
      buttonText: 'Explore Men’s Jewelry',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Jewelry',
      tagline: '22k Gold Plated Chokers, Pearls & Jhumkis',
      symbol: 'JW-W',
      image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80',
      description: 'Heritage kundan sets, luminous freshwater pearl chokers, and festive polki earrings designed for weddings and gala evenings.',
      buttonText: 'Explore Women’s Jewelry',
    },
  },
  watches: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Watches',
      tagline: '316L Chronograph & Sapphire Crystal Dials',
      symbol: 'WT-M',
      image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=80',
      description: 'Precision Japanese chronograph movements housed in surgical stainless steel with scratch-resistant sapphire crystal glass.',
      buttonText: 'Explore Men’s Watches',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Watches',
      tagline: 'Rose Gold & Milanese Magnetic Mesh',
      symbol: 'WT-W',
      image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=80',
      description: 'Ultra-slim rose gold dress watches with sunburst champagne dials and featherlight magnetic Milanese mesh bracelets.',
      buttonText: 'Explore Women’s Watches',
    },
  },
  bags: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Bags',
      tagline: 'Full-Grain Leather Weekender Duffles & Organizers',
      symbol: 'BG-M',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
      description: 'Cabin-approved 45L travel duffle bags in oil-waxed full-grain pull-up cowhide with dedicated shoe compartments.',
      buttonText: 'Explore Men’s Bags',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Bags',
      tagline: 'Zardozi Velvet Potlis & Structured Clutches',
      symbol: 'BG-W',
      image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80',
      description: 'Plush bridal velvet potli bags hand-worked with antique gold tilla and zardozi embroidery with pearl drop tassels.',
      buttonText: 'Explore Women’s Bags',
    },
  },
  belts: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Belts',
      tagline: 'Reversible Dual-Tone Italian Leather',
      symbol: 'BT-M',
      image: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80',
      description: 'Rotating buckle full-grain Italian leather belts that reverse effortlessly between espresso brown and deep onyx black.',
      buttonText: 'Explore Men’s Belts',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Belts',
      tagline: 'Artisan Hammered Gold Buckle Slim Belts',
      symbol: 'BT-W',
      image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
      description: 'Slim waist-defining leather belts with hand-hammered 22k gold-plated buckle accents tailored for kurtas, robes, and sarees.',
      buttonText: 'Explore Women’s Belts',
    },
  },
  wallets: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Wallets',
      tagline: 'RFID-Shielded Slim Vegetable-Tanned Bifolds',
      symbol: 'WL-M',
      image: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
      description: 'Ultra-thin front pocket bifold cardholders crafted from vegetable-tanned cowhide with embedded RFID-blocking shielding.',
      buttonText: 'Explore Men’s Wallets',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Wallets',
      tagline: 'Full-Grain Saffiano Leather Zip Continentals',
      symbol: 'WL-W',
      image: 'https://images.unsplash.com/photo-1563903530908-afdd155d057a?auto=format&fit=crop&w=900&q=80',
      description: 'Spacious continental travel wallets with 12 card slots, dual currency gussets, and smooth gold-tone perimeter zippers.',
      buttonText: 'Explore Women’s Wallets',
    },
  },
  sunglasses: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Sunglasses',
      tagline: 'Polarized TAC Aviators & Monel Frames',
      symbol: 'SG-M',
      image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80',
      description: 'Classic teardrop aviators in corrosion-resistant monel metal alloy with category 3 anti-glare polarized TAC lenses.',
      buttonText: 'Explore Men’s Sunglasses',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Sunglasses',
      tagline: 'Oversized Gradient Polarized Cat-Eye Frames',
      symbol: 'SG-W',
      image: 'https://images.unsplash.com/photo-1508296695146-257a814070b4?auto=format&fit=crop&w=900&q=80',
      description: 'Glamorous oversized Italian tortoiseshell acetate sunglasses featuring soft gradient UV400 lenses and golden core wire temples.',
      buttonText: 'Explore Women’s Sunglasses',
    },
  },
  'ties-cufflinks': {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Ties & Cufflinks',
      tagline: 'Pure Silk Jacquards, Rhodium & Enamel Accents',
      symbol: 'TC-M',
      image: 'https://images.unsplash.com/photo-1589756823695-278bc923f962?auto=format&fit=crop&w=900&q=80',
      description: 'Hand-woven mulberry silk neckties, solid brass torpedo cufflinks, and tailored collar bars for kurtas and business formals.',
      buttonText: 'Explore Men’s Ties & Cufflinks',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Ties & Scarves',
      tagline: 'Printed Mulberry Silk Skinny Ties & Ascots',
      symbol: 'TC-W',
      image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=80',
      description: 'Handcrafted pure silk skinny scarves, cravats, and neck ribbons tailored to elevate contemporary formal Eastern pret.',
      buttonText: 'Explore Women’s Ties & Scarves',
    },
  },
  'shawls-stoles': {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Shawls & Doshalas',
      tagline: 'Handwoven Merino Wool & Winter Pashmina Doshalas',
      symbol: 'SS-M',
      image: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=80',
      description: 'Traditional heavy doshala stoles tailored from pure natural wool and soft pashmina for festive winter ceremonies.',
      buttonText: 'Explore Men’s Shawls',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Shawls & Stoles',
      tagline: 'Pure Handloom Raw Silk & Metallic Tilla Stoles',
      symbol: 'SS-W',
      image: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=900&q=80',
      description: 'Lustrous handwoven raw silk stoles finished with antique gold cord embroidery and hand-knotted fringe borders.',
      buttonText: 'Explore Women’s Shawls',
    },
  },
  fragrance: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Fragrance',
      tagline: 'Wild Cambodian Oud, Moroccan Cedar & Amber',
      symbol: 'FR-M',
      image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=80',
      description: 'Commanding extraits de parfum concentrated at 25% oil strength with 14-hour longevity, smoky woods, and warm resin.',
      buttonText: 'Explore Men’s Fragrance',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Fragrance',
      tagline: 'Damascus Rose, Golden Amber & White Musk',
      symbol: 'FR-W',
      image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=80',
      description: 'Radiant floral-amber extrait de parfum pairing dewy petals of Damascus rose with powdered white amber and creamy vanilla.',
      buttonText: 'Explore Women’s Fragrance',
    },
  },
  shoes: {
    men: {
      gender: 'men',
      label: 'MEN',
      displayTitle: 'MEN',
      fullTitle: 'Men’s Footwear',
      tagline: 'Blake-Stitched Hand-Burnished Calfskin Loafers',
      symbol: 'SH-M',
      image: 'https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=900&q=80',
      description: 'Artisanal Italian calfskin penny loafers with memory foam insoles, tailored for seamless transition from shalwar kameez to formal trousers.',
      buttonText: 'Explore Men’s Footwear',
    },
    women: {
      gender: 'women',
      label: 'WOMEN',
      displayTitle: 'WOMEN',
      fullTitle: 'Women’s Footwear',
      tagline: 'Hand-Embroidered Velvet Zardozi Festive Khussas',
      symbol: 'SH-W',
      image: 'https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=900&q=80',
      description: 'Heirloom bridal khussa shoes in deep plush velvet embellished with gold dapka, tilla thread, and soft double-cushioned leather soles.',
      buttonText: 'Explore Women’s Footwear',
    },
  },
};

export const getAccessoryGenderTiles = (catNameOrId: string): { men: AccessoryGenderTile; women: AccessoryGenderTile } => {
  const norm = catNameOrId.trim().toLowerCase().replace(/&/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
  if (norm.includes('jewel')) return ACCESSORY_GENDER_TILES['jewelry'];
  if (norm.includes('watch')) return ACCESSORY_GENDER_TILES['watches'];
  if (norm.includes('bag') || norm.includes('potli') || norm.includes('clutch')) return ACCESSORY_GENDER_TILES['bags'];
  if (norm.includes('belt')) return ACCESSORY_GENDER_TILES['belts'];
  if (norm.includes('wallet')) return ACCESSORY_GENDER_TILES['wallets'];
  if (norm.includes('sunglass') || norm.includes('glass') || norm.includes('eyewear')) return ACCESSORY_GENDER_TILES['sunglasses'];
  if (norm.includes('tie') || norm.includes('cufflink') || norm.includes('accent')) return ACCESSORY_GENDER_TILES['ties-cufflinks'];
  if (norm.includes('shawl') || norm.includes('stole') || norm.includes('doshala')) return ACCESSORY_GENDER_TILES['shawls-stoles'];
  if (norm.includes('fragrance') || norm.includes('perfume') || norm.includes('oud') || norm.includes('attar')) return ACCESSORY_GENDER_TILES['fragrance'];
  if (norm.includes('shoe') || norm.includes('khussa') || norm.includes('loafer') || norm.includes('footwear')) return ACCESSORY_GENDER_TILES['shoes'];
  
  // Default fallback to jewelry structure
  return ACCESSORY_GENDER_TILES['jewelry'];
};

export const DEFAULT_ACCESSORY_CATEGORY_ITEMS: AccessoryCategoryItem[] = [
  // 1. Jewellery
  {
    id: 'jewellery',
    name: 'Jewellery',
    tagline: 'Artisanal Brass, Kundan & Silver Accents',
    symbol: 'JW',
    image: '/uploads/acc_jewellery_hd_1794330350751.jpg',
    defaultImage: '/uploads/acc_jewellery_hd_1794330350751.jpg',
    defaultDescription: 'Heritage handcrafted jewelry for Men & Women — 22k gold plated chokers, jhumkis, solid brass karas, and bespoke signet rings.',
    images: [
      '/uploads/acc_jewellery_hd_1794330350751.jpg',
    ],
  },

  // 2. Watches
  {
    id: 'watches',
    name: 'Watches',
    tagline: 'Sapphire Crystal & Precision Japanese Quartz',
    symbol: 'WT',
    image: '/uploads/acc_watches_hd_1794330370450.jpg',
    defaultImage: '/uploads/acc_watches_hd_1794330370450.jpg',
    defaultDescription: 'Precision-engineered luxury timepieces for Men & Women — slim Milanese mesh dress watches and 316L chronograph dials.',
    images: [
      '/uploads/acc_watches_hd_1794330370450.jpg',
    ],
  },

  // 3. Bags
  {
    id: 'bags',
    name: 'Bags',
    tagline: 'Embroidered Potlis, Clutches & Leather Duffles',
    symbol: 'BG',
    image: '/uploads/acc_bags_hd_1794330389692.jpg',
    defaultImage: '/uploads/acc_bags_hd_1794330389692.jpg',
    defaultDescription: 'Handcrafted bags for Men & Women — opulent velvet festive potlis, quilted clutches, and full-grain travel weekender duffles.',
    images: [
      '/uploads/acc_bags_hd_1794330389692.jpg',
    ],
  },

  // 4. Belts
  {
    id: 'belts',
    name: 'Belts',
    tagline: 'Reversible Italian Full-Grain Leather',
    symbol: 'BT',
    image: '/uploads/acc_belts_hd_1794330409723.jpg',
    defaultImage: '/uploads/acc_belts_hd_1794330409723.jpg',
    defaultDescription: 'Handcrafted belts for Men & Women — dual-sided rotating buckle Italian leather belts and slim artisan hammered waist belts.',
    images: [
      '/uploads/acc_belts_hd_1794330409723.jpg',
    ],
  },

  // 5. Wallets
  {
    id: 'wallets',
    name: 'Wallets',
    tagline: 'RFID-Shielded Full-Grain Leather',
    symbol: 'WL',
    image: '/uploads/acc_wallets_hd_1794330429808.jpg',
    defaultImage: '/uploads/acc_wallets_hd_1794330429808.jpg',
    defaultDescription: 'Functional leather accessories for Men & Women — slim bi-fold cardholders and zip-around continental travel wallets.',
    images: [
      '/uploads/acc_wallets_hd_1794330429808.jpg',
    ],
  },

  // 6. Sunglasses
  {
    id: 'sunglasses',
    name: 'Sunglasses',
    tagline: 'Polarized TAC Lenses & Monel Frames',
    symbol: 'SG',
    image: '/uploads/acc_sunglasses_hd_1794330449588.jpg',
    defaultImage: '/uploads/acc_sunglasses_hd_1794330449588.jpg',
    defaultDescription: 'Signature eyewear for Men & Women — classic gold teardrop aviators and oversized polarized tortoiseshell silhouettes.',
    images: [
      '/uploads/acc_sunglasses_hd_1794330449588.jpg',
    ],
  },

  // 7. Ties & Cufflinks
  {
    id: 'ties-cufflinks',
    name: 'Ties & Cufflinks',
    tagline: 'Pure Silk Jacquards, Rhodium & Enamel',
    symbol: 'TC',
    image: '/uploads/acc_ties_cufflinks_1794330285363.jpg',
    defaultImage: '/uploads/acc_ties_cufflinks_1794330285363.jpg',
    defaultDescription: 'Formal accents for Men & Women — hand-woven mulberry silk neckties, rhodium-plated monogram cufflinks, and printed skinny scarves.',
    images: [
      '/uploads/acc_ties_cufflinks_1794330285363.jpg',
    ],
  },

  // 8. Shawls & Stoles
  {
    id: 'shawls-stoles',
    name: 'Shawls & Stoles',
    tagline: 'Handloom Raw Silk & Pashmina Cashmere',
    symbol: 'SS',
    image: '/uploads/acc_shawls_stoles_1794330308189.jpg',
    defaultImage: '/uploads/acc_shawls_stoles_1794330308189.jpg',
    defaultDescription: 'Pure handloom raw silk stoles and warm winter cashmere shawls tailored for both men’s traditional doshalas and women’s evening wear.',
    images: [
      '/uploads/acc_shawls_stoles_1794330308189.jpg',
    ],
  },

  // 9. Fragrances
  {
    id: 'fragrances',
    name: 'Fragrances',
    tagline: 'Wild Cambodian Oud & Damascus Rose',
    symbol: 'FR',
    image: '/uploads/acc_fragrance_hd_1794330468128.jpg',
    defaultImage: '/uploads/acc_fragrance_hd_1794330468128.jpg',
    defaultDescription: 'Concentrated extraits de parfum for Men & Women — deep Cambodian oud, golden amber resin, and delicate Damascus rose.',
    images: [
      '/uploads/acc_fragrance_hd_1794330468128.jpg',
    ],
  },

  // 10. Shoes
  {
    id: 'shoes',
    name: 'Shoes',
    tagline: 'Blake-Stitched Calfskin & Tilla Khussas',
    symbol: 'SH',
    image: '/uploads/acc_shoes_collection_1794330329081.jpg',
    defaultImage: '/uploads/acc_shoes_collection_1794330329081.jpg',
    defaultDescription: 'Artisan handcrafted footwear for Men & Women — hand-burnished Italian calfskin loafers and festive embroidered velvet khussas.',
    images: [
      '/uploads/acc_shoes_collection_1794330329081.jpg',
    ],
  },
];

/**
 * Normalizes any accessory subcategory key or name to match the canonical item
 */
export function findAccessorySubcategoryItem(
  items: AccessoryCategoryItem[],
  query: string
): AccessoryCategoryItem | undefined {
  if (!query) return undefined;
  const q = query.toLowerCase().trim();
  return items.find((item) => {
    const id = item.id.toLowerCase();
    const name = item.name.toLowerCase();
    if (id === q || name === q) return true;
    if ((q === 'jewellery' || q === 'jewelry') && (id.includes('jewel') || name.includes('jewel'))) return true;
    if ((q === 'fragrance' || q === 'fragrances') && (id.includes('fragran') || name.includes('fragran'))) return true;
    if ((q === 'ties & cufflinks' || q === 'ties-cufflinks' || q === 'ties') && id.includes('ties')) return true;
    if ((q === 'shawls & stoles' || q === 'shawls-stoles' || q === 'shawls') && id.includes('shawl')) return true;
    return false;
  });
}
