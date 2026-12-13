export interface HairCareCategoryItem {
  id: string; // 'hair-oil' | 'shampoo' | 'conditioner' | 'serum' | 'hair-mask' | 'hair-protein'
  name: string;
  tagline: string;
  image: string;
  defaultImage: string;
  symbol: string;
  iconImage?: string; // Optional custom uploaded icon image URL
  defaultDescription: string;
  images: string[]; // At least 20 images allowed
  videos: string[]; // At least 5 videos allowed (max 90s each)
  comingSoon?: boolean;
}

export const HAIR_CARE_EXACT_CATEGORIES = [
  'Hair Oil',
  'Shampoo',
  'Conditioner',
  'Serum',
  'Hair Mask',
  'Hair Protein',
] as const;

export type HairCareExactCategory = typeof HAIR_CARE_EXACT_CATEGORIES[number];

export const DEFAULT_HAIR_CARE_CATEGORY_ITEMS: HairCareCategoryItem[] = [
  // 1. Hair Oil - ORIGINAL UPLOADED BOTTLE PRESERVED AS REQUIRED
  {
    id: 'hair-oil',
    name: 'Hair Oil',
    tagline: 'Cold-Pressed Botanical Elixirs',
    symbol: 'OIL',
    image: '/uploads/1792342123070_rjt68_copilot_image_1776336905385.jpeg',
    defaultImage: '/uploads/1792342123070_rjt68_copilot_image_1776336905385.jpeg',
    defaultDescription: '100% Organic cold-pressed botanical hair oils infused with rosemary, amla, bhringraj, black seed, and pure argan oil for deep follicle nourishment and hair fall control.',
    images: [
      '/uploads/1792342123070_rjt68_copilot_image_1776336905385.jpeg',
      '/uploads/haircare_main_cat_1794152880037.jpg',
    ],
    videos: [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    ],
  },

  // 2. Shampoo - Matching Herbal Essence Packaging (Pantene-style curved bottle with flip-top cap)
  {
    id: 'shampoo',
    name: 'Shampoo',
    tagline: 'Sulfate-Free Clarifying Cleansers',
    symbol: 'SHP',
    image: '/uploads/herbal_shampoo_bottle_1794506245940.jpg',
    defaultImage: '/uploads/herbal_shampoo_bottle_1794506245940.jpg',
    defaultDescription: 'Gentle, sulfate-free scalp clarifying shampoos enriched with botanical extracts, biotin, and tea tree oil to purify without stripping natural moisture.',
    images: [
      '/uploads/herbal_shampoo_bottle_1794506245940.jpg',
    ],
    videos: [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    ],
  },

  // 3. Conditioner - Matching Herbal Essence Packaging (Pantene-style conditioner bottle with distinct cap)
  {
    id: 'conditioner',
    name: 'Conditioner',
    tagline: 'Silken Hydration & Detangling',
    symbol: 'CND',
    image: '/uploads/herbal_conditioner_bottle_1794506272716.jpg',
    defaultImage: '/uploads/herbal_conditioner_bottle_1794506272716.jpg',
    defaultDescription: 'Weightless deeply hydrating conditioners with keratin and shea butter to smooth cuticles, restore elasticity, and seal in lasting shine.',
    images: [
      '/uploads/herbal_conditioner_bottle_1794506272716.jpg',
    ],
    videos: [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    ],
  },

  // 4. Serum - Matching Herbal Essence Packaging
  {
    id: 'serum',
    name: 'Serum',
    tagline: 'Anti-Frizz & Glass Shine Concentrates',
    symbol: 'SRM',
    image: '/uploads/herbal_serum_bottle_1794503886544.jpg',
    defaultImage: '/uploads/herbal_serum_bottle_1794503886544.jpg',
    defaultDescription: 'Concentrated smoothing serums with heat defense and argan extracts to tame flyaways, banish humidity frizz, and provide a mirror-like glass finish.',
    images: [
      '/uploads/herbal_serum_bottle_1794503886544.jpg',
    ],
    videos: [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    ],
  },

  // 5. Hair Mask - Matching Herbal Essence Packaging
  {
    id: 'hair-mask',
    name: 'Hair Mask',
    tagline: 'Intensive Follicle Therapy',
    symbol: 'MSK',
    image: '/uploads/hair_mask_packaging_1794413310404.jpg',
    defaultImage: '/uploads/hair_mask_packaging_1794413310404.jpg',
    defaultDescription: 'Deep-conditioning restorative hair masks packed with plant ceramides, avocado oil, and amino acids to repair damaged bonds and reverse dryness.',
    images: [
      '/uploads/hair_mask_packaging_1794413310404.jpg',
    ],
    videos: [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
    ],
  },

  // 6. Hair Protein - Matching Herbal Essence Packaging (Clean pump dispenser bottle)
  {
    id: 'hair-protein',
    name: 'Hair Protein',
    tagline: 'Deep Cortex Reconstruction',
    symbol: 'HPT',
    image: '/uploads/herbal_protein_bottle_1794506309735.jpg',
    defaultImage: '/uploads/herbal_protein_bottle_1794506309735.jpg',
    defaultDescription: 'Specialized hair protein complex infused with hydrolyzed wheat and silk proteins to rebuild heat-stressed hair fibers and lock in structural density.',
    images: [
      '/uploads/herbal_protein_bottle_1794506309735.jpg',
    ],
    videos: [
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    ],
  },
];

