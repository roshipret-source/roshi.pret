import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { saveStoreStateToFirestore, saveMediaToFirestore } from '../src/services/firebaseStoreService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const uploadsDir = path.join(rootDir, 'uploads');
const storeStatePath = path.join(uploadsDir, 'store_state.json');
const mediaRegistryPath = path.join(uploadsDir, 'media_registry.json');

const GENERATED_IMAGES = {
  main: {
    women: '/uploads/women_main_cat_1794152811814.jpg',
    'western-wear': '/uploads/western_main_cat_1794152826257.jpg',
    men: '/uploads/men_main_cat_1794152839894.jpg',
    kids: '/uploads/kids_main_cat_1794152853552.jpg',
    'herbal-oil': '/uploads/haircare_main_cat_1794152880037.jpg',
    accessories: '/uploads/acc_main_cat_1794152866713.jpg',
  },
  subcategories: {
    // Women
    'kurtas-and-kurtis': '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    'two-piece': '/uploads/women_two_piece_1794152932479.jpg',
    'three-piece': '/uploads/women_three_piece_1794152950480.jpg',
    'cord-set': '/uploads/women_cord_set_1794152965490.jpg',
    'inner-wear': '/uploads/women_inner_wear_1794152980303.jpg',
    bottom: '/uploads/women_bottom_1794153013205.jpg',
    western: '/uploads/western_main_cat_1794152826257.jpg',
    'eastern-pret': '/uploads/women_kurtas_kurtis_1794152896031.jpg',
    innerwear: '/uploads/women_inner_wear_1794152980303.jpg',
    // Western Wear
    'ww-blazers-jackets': '/uploads/ww_blazers_jackets_1794153035522.jpg',
    'ww-dresses-jumpsuits': '/uploads/ww_dresses_jumpsuits_1794153064370.jpg',
    'ww-tops-shirts': '/uploads/ww_tops_shirts_1794153081934.jpg',
    'ww-co-ord-sets': '/uploads/ww_co_ord_sets_1794153118374.jpg',
    'ww-pants-trousers': '/uploads/ww_pants_trousers_1794153132282.jpg',
    'ww-skirts': '/uploads/ww_skirts_1794153146643.jpg',
    // Men
    'kameez-shalwar': '/uploads/men_kameez_shalwar_1794153165126.jpg',
    'shalwar-suit': '/uploads/men_kameez_shalwar_1794153165126.jpg',
    'kurta-trouser': '/uploads/men_kurta_trouser_1794153179039.jpg',
    waistcoat: '/uploads/men_waistcoat_1794153194094.jpg',
    'polo-shirts': '/uploads/men_polo_shirts_1794153209320.jpg',
    't-shirts': '/uploads/men_t_shirts_1794153223240.jpg',
    'formal-shirts': '/uploads/men_formal_shirts_1794153237649.jpg',
    'single-kurta': '/uploads/men_single_kurta_1794153252593.jpg',
    'winter-collection': '/uploads/men_winter_collection_1794153267753.jpg',
    'casual-shirts': '/uploads/men_casual_shirts_1794153284076.jpg',
    // Kids
    girls: '/uploads/kids_girls_1794153300173.jpg',
    boys: '/uploads/kids_boys_1794153315352.jpg',
    unisex: '/uploads/kids_unisex_1794153329531.jpg',
    // Hair care (preserve hair-oil and hair-mask!)
    shampoo: '/uploads/herbal_shampoo_bottle_1794503884323.jpg',
    conditioner: '/uploads/herbal_conditioner_bottle_1794503884474.jpg',
    serum: '/uploads/herbal_serum_bottle_1794503886544.jpg',
    'hair-mask': '/uploads/hair_mask_packaging_1794413310404.jpg',
    'hair-protein': '/uploads/herbal_protein_bottle_1794503886720.jpg',
    // Accessories
    jewellery: '/uploads/acc_jewellery_1794153430063.jpg',
    watches: '/uploads/acc_watches_1794153446060.jpg',
    bags: '/uploads/acc_bags_1794153461806.jpg',
    belts: '/uploads/acc_belts_1794153477937.jpg',
    wallets: '/uploads/acc_wallets_1794153494102.jpg',
    sunglasses: '/uploads/acc_sunglasses_1794153510537.jpg',
    'ties-cufflinks': '/uploads/acc_ties_cufflinks_hd_1794155659562.jpg',
    'shawls-stoles': '/uploads/acc_shawls_hd_1794155676776.jpg',
    fragrances: '/uploads/acc_fragrances_1794153560804.jpg',
    shoes: '/uploads/acc_shoes_hd_1794155693933.jpg',
  },
};

async function updateState() {
  console.log('Reading store_state.json...');
  const stateRaw = fs.readFileSync(storeStatePath, 'utf8');
  const state = JSON.parse(stateRaw);

  // 1. Update mainCategoryImages
  state.mainCategoryImages = {
    ...(state.mainCategoryImages || {}),
    ...GENERATED_IMAGES.main,
  };

  // 2. Update subcategoryImages while strictly keeping hair-oil intact
  const currentHairOil = state.subcategoryImages?.['hair-oil'];
  state.subcategoryImages = {
    ...(state.subcategoryImages || {}),
    ...GENERATED_IMAGES.subcategories,
  };
  if (currentHairOil) {
    state.subcategoryImages['hair-oil'] = currentHairOil;
  }

  // 3. Update categories array in store_state.json
  if (Array.isArray(state.categories)) {
    state.categories = state.categories.map((cat: any) => {
      const id = cat.id;
      if (id === 'hair-oil') return cat; // preserve!
      if (GENERATED_IMAGES.subcategories[id as keyof typeof GENERATED_IMAGES.subcategories]) {
        return {
          ...cat,
          image: GENERATED_IMAGES.subcategories[id as keyof typeof GENERATED_IMAGES.subcategories],
        };
      }
      return cat;
    });
  }

  // 4. Update hairCareSubcategories in store_state.json
  if (Array.isArray(state.hairCareSubcategories)) {
    state.hairCareSubcategories = state.hairCareSubcategories.map((sub: any) => {
      if (sub.id === 'hair-oil') {
        // PRESERVE original image completely!
        return sub;
      }
      const newImg = GENERATED_IMAGES.subcategories[sub.id as keyof typeof GENERATED_IMAGES.subcategories];
      if (newImg) {
        return {
          ...sub,
          image: newImg,
          defaultImage: newImg,
          images: [newImg, ...(Array.isArray(sub.images) ? sub.images.filter((img: string) => !img.includes('unsplash')) : [])],
        };
      }
      return sub;
    });
  }

  // 5. Update accessorySubcategories in store_state.json
  if (Array.isArray(state.accessorySubcategories)) {
    state.accessorySubcategories = state.accessorySubcategories.map((sub: any) => {
      const newImg = GENERATED_IMAGES.subcategories[sub.id as keyof typeof GENERATED_IMAGES.subcategories];
      if (newImg) {
        return {
          ...sub,
          image: newImg,
          defaultImage: newImg,
          images: [newImg, ...(Array.isArray(sub.images) ? sub.images.filter((img: string) => !img.includes('unsplash')) : [])],
        };
      }
      return sub;
    });
  }

  // 6. Update womenCategoryVisuals in store_state.json
  if (state.womenCategoryVisuals && typeof state.womenCategoryVisuals === 'object') {
    for (const [key, val] of Object.entries(state.womenCategoryVisuals)) {
      const newImg = GENERATED_IMAGES.subcategories[key as keyof typeof GENERATED_IMAGES.subcategories];
      if (newImg && val && typeof val === 'object') {
        (val as any).image = newImg;
        (val as any).defaultImage = newImg;
      }
    }
  }

  // 7. Update menCategoryVisuals in store_state.json
  if (state.menCategoryVisuals && typeof state.menCategoryVisuals === 'object') {
    for (const [key, val] of Object.entries(state.menCategoryVisuals)) {
      const newImg = GENERATED_IMAGES.subcategories[key as keyof typeof GENERATED_IMAGES.subcategories];
      if (newImg && val && typeof val === 'object') {
        (val as any).image = newImg;
        (val as any).defaultImage = newImg;
      }
    }
  }

  // Write back to uploads/store_state.json
  fs.writeFileSync(storeStatePath, JSON.stringify(state, null, 2), 'utf8');
  console.log('Successfully updated store_state.json on disk!');

  // 7. Update media_registry.json so all generated images are listed in registry
  let registry: any[] = [];
  if (fs.existsSync(mediaRegistryPath)) {
    try {
      registry = JSON.parse(fs.readFileSync(mediaRegistryPath, 'utf8'));
    } catch (e) {
      registry = [];
    }
  }

  const allImages = [
    ...Object.entries(GENERATED_IMAGES.main).map(([k, v]) => ({ key: k, path: v, type: 'category' })),
    ...Object.entries(GENERATED_IMAGES.subcategories).map(([k, v]) => ({ key: k, path: v, type: 'subcategory' })),
  ];

  for (const item of allImages) {
    const fileName = path.basename(item.path);
    const existingIndex = registry.findIndex((r) => r.storedFileName === fileName || r.url === item.path);
    const filePath = path.join(uploadsDir, fileName);
    let sizeBytes = 0;
    if (fs.existsSync(filePath)) {
      sizeBytes = fs.statSync(filePath).size;
    }

    const regItem = {
      id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      url: item.path,
      fileName: fileName,
      storedFileName: fileName,
      mimeType: 'image/jpeg',
      sizeBytes,
      uploadedAt: new Date().toISOString(),
      entityType: item.type,
      entityId: item.key,
    };

    if (existingIndex >= 0) {
      registry[existingIndex] = { ...registry[existingIndex], ...regItem };
    } else {
      registry.push(regItem);
    }
  }

  fs.writeFileSync(mediaRegistryPath, JSON.stringify(registry, null, 2), 'utf8');
  console.log('Successfully updated media_registry.json!');

  // 8. Persist state updates to Firestore
  try {
    console.log('Persisting updated store state to Firestore...');
    await saveStoreStateToFirestore({
      mainCategoryImages: state.mainCategoryImages,
      subcategoryImages: state.subcategoryImages,
      categories: state.categories,
      hairCareSubcategories: state.hairCareSubcategories,
      womenCategoryVisuals: state.womenCategoryVisuals,
      menCategoryVisuals: state.menCategoryVisuals,
      storeSettings: state.storeSettings,
    });
    // Upload the 4 new haircare bottle images to Firestore media storage
    const newHairCareFiles = [
      'herbal_shampoo_bottle_1794503884323.jpg',
      'herbal_conditioner_bottle_1794503884474.jpg',
      'herbal_serum_bottle_1794503886544.jpg',
      'herbal_protein_bottle_1794503886720.jpg',
    ];

    for (const fName of newHairCareFiles) {
      const fPath = path.join(uploadsDir, fName);
      if (fs.existsSync(fPath)) {
        console.log(`Uploading ${fName} to Firestore media collection...`);
        const buf = fs.readFileSync(fPath);
        const cleanId = fName.replace(/[^a-zA-Z0-9_-]/g, '_');
        await saveMediaToFirestore(cleanId, buf.toString('base64'), {
          fileName: fName,
          storedFileName: fName,
          mimeType: 'image/jpeg',
          sizeBytes: buf.length,
          entityType: 'haircare',
          entityId: fName.split('_')[1] || 'haircare',
        });
      }
    }
    console.log('Firestore state persistence completed successfully!');
  } catch (err) {
    console.warn('Firestore update non-fatal note:', err);
  }
}

updateState().then(() => {
  console.log('Done!');
  process.exit(0);
}).catch((err) => {
  console.error('Error updating state:', err);
  process.exit(1);
});
