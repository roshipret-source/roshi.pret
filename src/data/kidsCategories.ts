export interface KidsCategoryItem {
  id: string;
  name: string;
  tagline: string;
  image: string;
  defaultImage: string;
  symbol: string;
  defaultDescription: string;
}

export const KIDS_EXACT_CATEGORIES = [
  'Girls',
  'Boys',
  'Unisex',
] as const;

export type KidsExactCategory = typeof KIDS_EXACT_CATEGORIES[number];

export const DEFAULT_KIDS_CATEGORY_ITEMS: KidsCategoryItem[] = [
  // 1. Girls
  {
    id: 'girls',
    name: 'Girls',
    tagline: 'Festive Pret Frocks & Kurtis',
    symbol: 'GL',
    image: '/uploads/kids_girls_1794153300173.jpg',
    defaultImage: '/uploads/kids_girls_1794153300173.jpg',
    defaultDescription: 'Delightful festive frock ensembles, embroidered lawn kurtis, and breathable cotton pret tailored with gentle anti-irritation inner lining for girls.',
  },

  // 2. Boys
  {
    id: 'boys',
    name: 'Boys',
    tagline: 'Kurta Pajamas & Mini Waistcoats',
    symbol: 'BY',
    image: '/uploads/kids_boys_1794153315352.jpg',
    defaultImage: '/uploads/kids_boys_1794153315352.jpg',
    defaultDescription: 'Classic tailored kurta pajamas, festive brocade mini-waistcoats, and crisp cotton pret sets designed for young boys at family celebrations and Eid.',
  },

  // 3. Unisex
  {
    id: 'unisex',
    name: 'Unisex',
    tagline: 'Organic Cotton Loungewear & Playwear',
    symbol: 'UX',
    image: '/uploads/kids_unisex_1794153329531.jpg',
    defaultImage: '/uploads/kids_unisex_1794153329531.jpg',
    defaultDescription: 'Ultra-soft organic waffle knit co-ord sets, breathable daily cotton loungewear, and tagless everyday playwear tailored for boys and girls.',
  },
];
