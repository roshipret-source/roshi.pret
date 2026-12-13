import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  saveStoreStateToFirestore,
  getStoreStateFromFirestore,
} from '../src/services/firebaseStoreService';
import { DEFAULT_WOMEN_CATEGORY_VISUALS } from '../src/context/StoreContext';
import { DEFAULT_MEN_CATEGORY_VISUALS } from '../src/data/menCategories';
import { DEFAULT_HAIR_CARE_CATEGORY_ITEMS } from '../src/data/hairCareCategories';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const uploadsDir = path.join(rootDir, 'uploads');
const storeStateFilePath = path.join(uploadsDir, 'store_state.json');

async function runCleanup() {
  console.log('--- Cleaning uploaded images from all subcategories ---');

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  let currentState: Record<string, any> = {};
  if (fs.existsSync(storeStateFilePath)) {
    try {
      currentState = JSON.parse(fs.readFileSync(storeStateFilePath, 'utf-8'));
    } catch (e) {
      console.warn('Failed to parse existing store_state.json:', e);
    }
  }

  // 1. Clear categoryVisuals (all uploaded images in subcategories/categories)
  const cleanedCategoryVisuals: Record<string, string> = {};

  // 2. Clean womenCategoryVisuals (keep videos, reset images)
  const cleanedWomenVisuals: Record<string, any> = {};
  const currentWomen = currentState.womenCategoryVisuals || {};
  Object.keys(DEFAULT_WOMEN_CATEGORY_VISUALS).forEach((k) => {
    const existing = currentWomen[k] || DEFAULT_WOMEN_CATEGORY_VISUALS[k];
    cleanedWomenVisuals[k] = {
      ...DEFAULT_WOMEN_CATEGORY_VISUALS[k],
      ...existing,
      image: '',
      images: [],
      defaultImage: '',
      videos: existing.videos || [],
    };
  });

  // 3. Clean menCategoryVisuals (keep videos, reset images)
  const cleanedMenVisuals: Record<string, any> = {};
  const currentMen = currentState.menCategoryVisuals || {};
  Object.keys(DEFAULT_MEN_CATEGORY_VISUALS).forEach((k) => {
    const existing = currentMen[k] || DEFAULT_MEN_CATEGORY_VISUALS[k];
    cleanedMenVisuals[k] = {
      ...DEFAULT_MEN_CATEGORY_VISUALS[k],
      ...existing,
      image: '',
      images: [],
      defaultImage: '',
      videos: existing.videos || [],
    };
  });

  // 4. Clean hairCareSubcategories (keep videos, reset images)
  const currentHairCare = Array.isArray(currentState.hairCareSubcategories)
    ? currentState.hairCareSubcategories
    : DEFAULT_HAIR_CARE_CATEGORY_ITEMS;
  const cleanedHairCare = currentHairCare.map((item: any) => ({
    ...item,
    image: '',
    images: [],
    defaultImage: '',
    videos: item.videos || [],
  }));

  // 5. Clean categories (and their subcategories: keep videos, reset images)
  let cleanedCategories: any[] = [];
  if (Array.isArray(currentState.categories)) {
    cleanedCategories = currentState.categories.map((cat: any) => ({
      ...cat,
      image: '',
      images: [],
      videos: cat.videos || [],
      subcategories: Array.isArray(cat.subcategories)
        ? cat.subcategories.map((sub: any) => ({
            ...sub,
            image: '',
            images: [],
            videos: sub.videos || [],
          }))
        : [],
    }));
  }

  // Build sanitized state updates
  const updatedState: Record<string, any> = {
    ...currentState,
    categoryVisuals: cleanedCategoryVisuals,
    womenCategoryVisuals: cleanedWomenVisuals,
    menCategoryVisuals: cleanedMenVisuals,
    hairCareSubcategories: cleanedHairCare,
    ...(cleanedCategories.length > 0 ? { categories: cleanedCategories } : {}),
    updatedAt: new Date().toISOString(),
  };

  // Write to disk
  fs.writeFileSync(storeStateFilePath, JSON.stringify(updatedState, null, 2), 'utf-8');
  console.log('✓ Updated uploads/store_state.json with all subcategory images cleared.');

  // Write to Cloud Firestore
  try {
    const firestoreOk = await saveStoreStateToFirestore({
      categoryVisuals: cleanedCategoryVisuals,
      womenCategoryVisuals: cleanedWomenVisuals,
      menCategoryVisuals: cleanedMenVisuals,
      hairCareSubcategories: cleanedHairCare,
      ...(cleanedCategories.length > 0 ? { categories: cleanedCategories } : {}),
      updatedAt: new Date().toISOString(),
    });
    console.log('✓ Firestore sync result:', firestoreOk ? 'Success' : 'Handled');
  } catch (err) {
    console.warn('Firestore sync note:', err);
  }

  console.log('--- Cleanup completed successfully ---');
}

runCleanup()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
