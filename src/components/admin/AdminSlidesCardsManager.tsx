import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useStore } from '../../context/StoreContext';
import { GenericSliderCard, HerbalEssenceSlide } from '../../types';
import { COLLECTION_CARDS } from '../home/CollectionsSection';
import { INITIAL_HERBAL_ESSENCE_SETTINGS } from '../../data/mockData';
import {
  uploadMediaPermanently,
  saveStoreStateToServerDetailed,
  isImageFileCandidate,
  getOptimizationSummaryForUrl,
  formatOptimizationNotice,
} from '../../utils/mediaStorage';
import {
  Sparkles,
  Layers,
  Droplets,
  Star,
  Upload,
  Camera,
  Image as ImageIcon,
  Trash2,
  ArrowUp,
  ArrowDown,
  Edit2,
  Plus,
  Save,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Eye,
  X,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';

type SlideSectionTab = 'new-arrivals' | 'collections' | 'herbal-oil' | 'bestsellers';

export const AdminSlidesCardsManager: React.FC = () => {
  const {
    products,
    storeSettings,
    updateStoreSettings,
    herbalEssenceSettings,
    updateHerbalEssenceSettings,
    showToast,
    navigate,
  } = useStore();

  const [activeTab, setActiveTab] = useState<SlideSectionTab>('new-arrivals');

  // ==========================================
  // 1. NEW ARRIVALS STATE
  // ==========================================
  const defaultNABanner =
    '/uploads/roshi_new_arrivals_main_1794330239009.jpg';
  const defaultNACards: GenericSliderCard[] = useMemo(() => {
    const raw = products.filter((p) => !p.isArchived && (p.newArrival === true || p.badge === 'NEW'));
    const source = raw.length > 0 ? raw : products.filter((p) => !p.isArchived).slice(0, 8);
    return source.map((p, idx) => ({
      id: p.id || `na-card-${idx + 1}`,
      image: p.images?.[0] || 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
      title: p.name,
      badge: p.badge || 'NEW',
      tagline: p.subcategory || 'Pret',
      description: p.description || '',
      price: p.price,
      originalPrice: p.salePrice || undefined,
      order: idx + 1,
    }));
  }, [products]);

  const [naBanner, setNaBanner] = useState<string>(storeSettings?.newArrivalsBannerImage || defaultNABanner);
  const [naCards, setNaCards] = useState<GenericSliderCard[]>(() => {
    if (storeSettings?.newArrivalsCards && storeSettings.newArrivalsCards.length > 0) {
      return storeSettings.newArrivalsCards;
    }
    return defaultNACards;
  });
  const [naSaving, setNaSaving] = useState(false);
  const [naSaved, setNaSaved] = useState(false);
  const [naBannerUrlInput, setNaBannerUrlInput] = useState('');

  // ==========================================
  // 2. EXPLORE OUR COLLECTION STATE
  // ==========================================
  const defaultColBanner =
    '/uploads/roshi_explore_collection_1794330197479.jpg';
  const defaultColCards: GenericSliderCard[] = useMemo(() => {
    return COLLECTION_CARDS.map((c, idx) => ({
      id: c.id,
      image: c.image,
      title: c.title,
      badge: c.badge || 'Curated Line',
      tagline: c.tagline || '',
      description: c.description || '',
      order: idx + 1,
    }));
  }, []);

  const [colBanner, setColBanner] = useState<string>(storeSettings?.collectionsBannerImage || defaultColBanner);
  const [colCards, setColCards] = useState<GenericSliderCard[]>(() => {
    if (storeSettings?.collectionsCards && storeSettings.collectionsCards.length > 0) {
      return storeSettings.collectionsCards;
    }
    return defaultColCards;
  });
  const [colSaving, setColSaving] = useState(false);
  const [colSaved, setColSaved] = useState(false);
  const [colBannerUrlInput, setColBannerUrlInput] = useState('');

  // ==========================================
  // 3. HERBAL ESSENCE OIL STATE
  // ==========================================
  const defaultHEBanner =
    INITIAL_HERBAL_ESSENCE_SETTINGS.imageUrl ||
    'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=1200&q=80';
  const defaultHESlides: HerbalEssenceSlide[] =
    INITIAL_HERBAL_ESSENCE_SETTINGS.slides && INITIAL_HERBAL_ESSENCE_SETTINGS.slides.length > 0
      ? INITIAL_HERBAL_ESSENCE_SETTINGS.slides
      : [];

  const [heBanner, setHeBanner] = useState<string>(herbalEssenceSettings?.imageUrl || defaultHEBanner);
  const [heSlides, setHeSlides] = useState<HerbalEssenceSlide[]>(() => {
    if (herbalEssenceSettings?.slides && herbalEssenceSettings.slides.length > 0) {
      return herbalEssenceSettings.slides;
    }
    return defaultHESlides;
  });
  const [heSaving, setHeSaving] = useState(false);
  const [heSaved, setHeSaved] = useState(false);
  const [heBannerUrlInput, setHeBannerUrlInput] = useState('');

  // ==========================================
  // 4. BEST SELLER STATE
  // ==========================================
  const defaultBSBanner =
    '/uploads/roshi_bestseller_main_1794330217896.jpg';
  const defaultBSCards: GenericSliderCard[] = useMemo(() => {
    const raw = products.filter((p) => !p.isArchived && p.bestseller === true);
    const source = raw.length > 0 ? raw : products.filter((p) => !p.isArchived).slice(0, 8);
    return source.map((p, idx) => ({
      id: p.id || `bs-card-${idx + 1}`,
      image: p.images?.[0] || 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80',
      title: p.name,
      badge: p.badge || 'BESTSELLER',
      tagline: p.subcategory || 'Best Seller',
      description: p.description || '',
      price: p.price,
      originalPrice: p.salePrice || undefined,
      order: idx + 1,
    }));
  }, [products]);

  const [bsBanner, setBsBanner] = useState<string>(storeSettings?.bestsellersBannerImage || defaultBSBanner);
  const [bsCards, setBsCards] = useState<GenericSliderCard[]>(() => {
    if (storeSettings?.bestsellersCards && storeSettings.bestsellersCards.length > 0) {
      return storeSettings.bestsellersCards;
    }
    return defaultBSCards;
  });
  const [bsSaving, setBsSaving] = useState(false);
  const [bsSaved, setBsSaved] = useState(false);
  const [bsBannerUrlInput, setBsBannerUrlInput] = useState('');

  // ==========================================
  // SHARED MODAL & FILE INPUT STATES
  // ==========================================
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const bannerCameraInputRef = useRef<HTMLInputElement>(null);
  const cardReplaceFileInputRef = useRef<HTMLInputElement>(null);
  const [targetReplaceCardId, setTargetReplaceCardId] = useState<string | null>(null);

  // Add / Edit Card Modal State
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [cardFormTitle, setCardFormTitle] = useState('');
  const [cardFormBadge, setCardFormBadge] = useState('');
  const [cardFormTagline, setCardFormTagline] = useState('');
  const [cardFormDescription, setCardFormDescription] = useState('');
  const [cardFormImage, setCardFormImage] = useState('');
  const [cardFormPrice, setCardFormPrice] = useState<string>('');
  const [cardFormOriginalPrice, setCardFormOriginalPrice] = useState<string>('');
  const [cardFormHighlight, setCardFormHighlight] = useState('');
  const [cardFormRating, setCardFormRating] = useState('');
  const newCardFileInputRef = useRef<HTMLInputElement>(null);
  const newCardCameraInputRef = useRef<HTMLInputElement>(null);

  // Sync state if storeSettings change externally
  useEffect(() => {
    if (storeSettings?.newArrivalsBannerImage) setNaBanner(storeSettings.newArrivalsBannerImage);
    if (storeSettings?.newArrivalsCards && storeSettings.newArrivalsCards.length > 0) {
      setNaCards(storeSettings.newArrivalsCards);
    }
    if (storeSettings?.collectionsBannerImage) setColBanner(storeSettings.collectionsBannerImage);
    if (storeSettings?.collectionsCards && storeSettings.collectionsCards.length > 0) {
      setColCards(storeSettings.collectionsCards);
    }
    if (storeSettings?.bestsellersBannerImage) setBsBanner(storeSettings.bestsellersBannerImage);
    if (storeSettings?.bestsellersCards && storeSettings.bestsellersCards.length > 0) {
      setBsCards(storeSettings.bestsellersCards);
    }
  }, [storeSettings]);

  useEffect(() => {
    if (herbalEssenceSettings?.imageUrl) setHeBanner(herbalEssenceSettings.imageUrl);
    if (herbalEssenceSettings?.slides && herbalEssenceSettings.slides.length > 0) {
      setHeSlides(herbalEssenceSettings.slides);
    }
  }, [herbalEssenceSettings]);

  // ==========================================
  // BANNER UPLOAD / REPLACE / REMOVE
  // ==========================================
  const handleBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file.', 'error');
      e.target.value = '';
      return;
    }

    try {
      showToast('Optimizing & uploading banner image...', 'info');
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'banner',
        profile: 'banner',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);
      if (activeTab === 'new-arrivals') setNaBanner(permanentUrl);
      if (activeTab === 'collections') setColBanner(permanentUrl);
      if (activeTab === 'herbal-oil') setHeBanner(permanentUrl);
      if (activeTab === 'bestsellers') setBsBanner(permanentUrl);
      showToast(
        optSummary
          ? `Banner uploaded! ${formatOptimizationNotice(optSummary)} · Click Save Changes to commit.`
          : 'Banner image uploaded successfully! Click Save Changes to commit.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to upload banner', 'error');
    } finally {
      if (bannerFileInputRef.current) bannerFileInputRef.current.value = '';
      if (bannerCameraInputRef.current) bannerCameraInputRef.current.value = '';
    }
  };

  const handleApplyBannerUrl = (url: string) => {
    if (!url.trim()) return;
    if (activeTab === 'new-arrivals') {
      setNaBanner(url.trim());
      setNaBannerUrlInput('');
    } else if (activeTab === 'collections') {
      setColBanner(url.trim());
      setColBannerUrlInput('');
    } else if (activeTab === 'herbal-oil') {
      setHeBanner(url.trim());
      setHeBannerUrlInput('');
    } else if (activeTab === 'bestsellers') {
      setBsBanner(url.trim());
      setBsBannerUrlInput('');
    }
    showToast('Banner URL applied. Click Save Changes to commit.', 'info');
  };

  const handleRemoveBanner = () => {
    if (activeTab === 'new-arrivals') setNaBanner(defaultNABanner);
    if (activeTab === 'collections') setColBanner(defaultColBanner);
    if (activeTab === 'herbal-oil') setHeBanner(defaultHEBanner);
    if (activeTab === 'bestsellers') setBsBanner(defaultBSBanner);
    showToast('Banner reset to default image. Click Save Changes to commit.', 'info');
  };

  // ==========================================
  // CARD ACTIONS: REORDER, REPLACE, DELETE
  // ==========================================
  const handleMoveCard = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;

    if (activeTab === 'herbal-oil') {
      if (targetIdx < 0 || targetIdx >= heSlides.length) return;
      const updated = [...heSlides];
      const temp = updated[idx];
      updated[idx] = updated[targetIdx];
      updated[targetIdx] = temp;
      setHeSlides(updated);
      return;
    }

    const currentCards =
      activeTab === 'new-arrivals' ? naCards : activeTab === 'collections' ? colCards : bsCards;

    if (targetIdx < 0 || targetIdx >= currentCards.length) return;
    const updated = [...currentCards];
    const temp = updated[idx];
    updated[idx] = updated[targetIdx];
    updated[targetIdx] = temp;

    if (activeTab === 'new-arrivals') setNaCards(updated);
    if (activeTab === 'collections') setColCards(updated);
    if (activeTab === 'bestsellers') setBsCards(updated);
  };

  const handleDeleteCard = (cardId: string) => {
    if (activeTab === 'herbal-oil') {
      if (heSlides.length <= 1) {
        showToast('At least 1 card is required in Herbal Essence carousel', 'error');
        return;
      }
      setHeSlides(heSlides.filter((s) => s.id !== cardId));
      showToast('Slide card removed', 'info');
      return;
    }

    const setter =
      activeTab === 'new-arrivals' ? setNaCards : activeTab === 'collections' ? setColCards : setBsCards;
    const current =
      activeTab === 'new-arrivals' ? naCards : activeTab === 'collections' ? colCards : bsCards;

    if (current.length <= 1) {
      showToast('At least 1 card is required in this sliding track', 'error');
      return;
    }

    setter(current.filter((c) => c.id !== cardId));
    showToast('Card removed from sequence', 'info');
  };

  const handleTriggerReplaceImage = (cardId: string) => {
    setTargetReplaceCardId(cardId);
    if (cardReplaceFileInputRef.current) {
      cardReplaceFileInputRef.current.click();
    }
  };

  const handleCardImageReplaced = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !targetReplaceCardId) return;

    try {
      showToast('Optimizing & replacing card image...', 'info');
      const permanentUrl = await uploadMediaPermanently(file, undefined, {
        entityType: 'product',
        profile: 'product',
      });
      const optSummary = getOptimizationSummaryForUrl(permanentUrl);

      if (activeTab === 'herbal-oil') {
        setHeSlides(
          heSlides.map((s) => (s.id === targetReplaceCardId ? { ...s, imageUrl: permanentUrl } : s))
        );
      } else {
        const setter =
          activeTab === 'new-arrivals' ? setNaCards : activeTab === 'collections' ? setColCards : setBsCards;
        const current =
          activeTab === 'new-arrivals' ? naCards : activeTab === 'collections' ? colCards : bsCards;
        setter(current.map((c) => (c.id === targetReplaceCardId ? { ...c, image: permanentUrl } : c)));
      }
      showToast(
        optSummary
          ? `Card image updated! ${formatOptimizationNotice(optSummary)} · Remember to click Save Changes.`
          : 'Card image updated! Remember to click Save Changes.',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Failed to replace image', 'error');
    } finally {
      setTargetReplaceCardId(null);
      if (cardReplaceFileInputRef.current) cardReplaceFileInputRef.current.value = '';
    }
  };

  // ==========================================
  // CARD MODAL: ADD / EDIT
  // ==========================================
  const handleOpenAddCardModal = () => {
    setEditingCardId(null);
    setCardFormTitle('');
    setCardFormBadge(activeTab === 'new-arrivals' ? 'NEW' : activeTab === 'bestsellers' ? 'BESTSELLER' : 'Curated Line');
    setCardFormTagline('');
    setCardFormDescription('');
    setCardFormImage(
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80'
    );
    setCardFormPrice('3850');
    setCardFormOriginalPrice('4500');
    setCardFormHighlight('Limited Offer');
    setCardFormRating('5.0 / 5');
    setCardModalOpen(true);
  };

  const handleOpenEditCardModal = (card: GenericSliderCard | HerbalEssenceSlide) => {
    setEditingCardId(card.id);
    setCardFormTitle(card.title || '');
    setCardFormBadge(card.badge || '');
    setCardFormDescription(card.description || '');

    if ('imageUrl' in card) {
      // Herbal essence slide
      setCardFormImage(card.imageUrl);
      setCardFormHighlight(card.highlight || '');
      setCardFormRating(card.rating || '4.95 / 5');
      setCardFormPrice(card.price ? String(card.price) : '2450');
      setCardFormTagline(card.tag || '');
    } else {
      setCardFormImage(card.image);
      setCardFormTagline(card.tagline || '');
      setCardFormPrice(card.price !== undefined ? String(card.price) : '');
      setCardFormOriginalPrice(card.originalPrice !== undefined ? String(card.originalPrice) : '');
    }
    setCardModalOpen(true);
  };

  const handleSaveCardModal = () => {
    if (!cardFormTitle.trim()) {
      showToast('Please enter a card title', 'error');
      return;
    }
    if (!cardFormImage.trim()) {
      showToast('Please provide a card image', 'error');
      return;
    }

    if (activeTab === 'herbal-oil') {
      const parsedPrice = cardFormPrice ? Number(cardFormPrice) || 2450 : 2450;
      if (editingCardId) {
        setHeSlides(
          heSlides.map((s) =>
            s.id === editingCardId
              ? {
                  ...s,
                  title: cardFormTitle,
                  badge: cardFormBadge,
                  highlight: cardFormHighlight,
                  description: cardFormDescription,
                  imageUrl: cardFormImage,
                  price: parsedPrice,
                  rating: cardFormRating,
                  tag: cardFormTagline,
                }
              : s
          )
        );
        showToast('Herbal Essence slide updated', 'success');
      } else {
        const newSlide: HerbalEssenceSlide = {
          id: `slide-${Date.now().toString().slice(-4)}`,
          title: cardFormTitle,
          badge: cardFormBadge || '100% Organic',
          highlight: cardFormHighlight || 'Fresh Batch',
          description: cardFormDescription,
          imageUrl: cardFormImage,
          price: parsedPrice,
          rating: cardFormRating || '5.0 / 5',
          reviewsCount: '(25 reviews)',
          tag: cardFormTagline || 'Featured Drop',
        };
        setHeSlides([...heSlides, newSlide]);
        showToast('New slide added to Herbal Essence carousel', 'success');
      }
    } else {
      const setter =
        activeTab === 'new-arrivals' ? setNaCards : activeTab === 'collections' ? setColCards : setBsCards;
      const current =
        activeTab === 'new-arrivals' ? naCards : activeTab === 'collections' ? colCards : bsCards;

      const numPrice = cardFormPrice ? Number(cardFormPrice) : undefined;
      const numOrig = cardFormOriginalPrice ? Number(cardFormOriginalPrice) : undefined;

      if (editingCardId) {
        setter(
          current.map((c) =>
            c.id === editingCardId
              ? {
                  ...c,
                  title: cardFormTitle,
                  badge: cardFormBadge,
                  tagline: cardFormTagline,
                  description: cardFormDescription,
                  image: cardFormImage,
                  price: numPrice,
                  originalPrice: numOrig,
                }
              : c
          )
        );
        showToast('Card updated', 'success');
      } else {
        const newCard: GenericSliderCard = {
          id: `${activeTab}-card-${Date.now()}`,
          title: cardFormTitle,
          badge: cardFormBadge || 'Featured',
          tagline: cardFormTagline,
          description: cardFormDescription,
          image: cardFormImage,
          price: numPrice,
          originalPrice: numOrig,
          order: current.length + 1,
        };
        setter([...current, newCard]);
        showToast('New card added to sequence', 'success');
      }
    }

    setCardModalOpen(false);
  };

  const handleModalImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isImageFileCandidate(file)) {
      showToast('Please select a valid image file.', 'error');
      e.target.value = '';
      return;
    }
    try {
      showToast('Optimizing & uploading card image...', 'info');
      const url = await uploadMediaPermanently(file, undefined, {
        entityType: 'product',
        profile: 'product',
      });
      const optSummary = getOptimizationSummaryForUrl(url);
      setCardFormImage(url);
      showToast(
        optSummary ? `Image uploaded! ${formatOptimizationNotice(optSummary)}` : 'Image uploaded',
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      if (newCardFileInputRef.current) newCardFileInputRef.current.value = '';
      if (newCardCameraInputRef.current) newCardCameraInputRef.current.value = '';
    }
  };

  // ==========================================
  // INDEPENDENT SAVE CHANGES HANDLERS
  // ==========================================
  const handleSaveNewArrivals = async () => {
    setNaSaving(true);
    try {
      const updates = {
        newArrivalsBannerImage: naBanner,
        newArrivalsCards: naCards,
      };
      const res = await updateStoreSettings(updates);
      if (!res.ok) {
        console.error('[AdminSlidesCardsManager] New Arrivals save failed:', res);
        return;
      }
      setNaSaved(true);
      setTimeout(() => setNaSaved(false), 3000);
      showToast('New Arrivals banner and sliding cards saved permanently!', 'success');
    } catch (err: any) {
      console.error('[AdminSlidesCardsManager] New Arrivals save error:', err);
      showToast(err.message || 'Failed to save New Arrivals', 'error');
    } finally {
      setNaSaving(false);
    }
  };

  const handleSaveCollections = async () => {
    setColSaving(true);
    try {
      const updates = {
        collectionsBannerImage: colBanner,
        collectionsCards: colCards,
      };
      const res = await updateStoreSettings(updates);
      if (!res.ok) {
        console.error('[AdminSlidesCardsManager] Collections save failed:', res);
        return;
      }
      setColSaved(true);
      setTimeout(() => setColSaved(false), 3000);
      showToast('Explore Our Collection banner and sliding cards saved permanently!', 'success');
    } catch (err: any) {
      console.error('[AdminSlidesCardsManager] Collections save error:', err);
      showToast(err.message || 'Failed to save Explore Our Collection', 'error');
    } finally {
      setColSaving(false);
    }
  };

  const handleSaveHerbalEssence = async () => {
    setHeSaving(true);
    try {
      const updates = {
        imageUrl: heBanner,
        slides: heSlides,
      };
      const res = await saveStoreStateToServerDetailed({
        herbalEssenceSettings: {
          ...herbalEssenceSettings,
          ...updates,
        },
      });
      if (!res.ok) {
        console.error('[AdminSlidesCardsManager] Herbal Essence save failed:', res);
        showToast(res.error || 'Failed to save Herbal Essence Oil to the database.', 'error');
        return;
      }
      updateHerbalEssenceSettings(updates, { skipServerSync: true });
      setHeSaved(true);
      setTimeout(() => setHeSaved(false), 3000);
      showToast('Herbal Essence Oil banner and carousel slides saved permanently!', 'success');
    } catch (err: any) {
      console.error('[AdminSlidesCardsManager] Herbal Essence save error:', err);
      showToast(err.message || 'Failed to save Herbal Essence Oil', 'error');
    } finally {
      setHeSaving(false);
    }
  };

  const handleSaveBestsellers = async () => {
    setBsSaving(true);
    try {
      const updates = {
        bestsellersBannerImage: bsBanner,
        bestsellersCards: bsCards,
      };
      const res = await updateStoreSettings(updates);
      if (!res.ok) {
        console.error('[AdminSlidesCardsManager] Bestsellers save failed:', res);
        return;
      }
      setBsSaved(true);
      setTimeout(() => setBsSaved(false), 3000);
      showToast('Best Seller banner and sliding cards saved permanently!', 'success');
    } catch (err: any) {
      console.error('[AdminSlidesCardsManager] Bestsellers save error:', err);
      showToast(err.message || 'Failed to save Best Seller', 'error');
    } finally {
      setBsSaving(false);
    }
  };

  // Active section data references
  const currentBanner =
    activeTab === 'new-arrivals'
      ? naBanner
      : activeTab === 'collections'
      ? colBanner
      : activeTab === 'herbal-oil'
      ? heBanner
      : bsBanner;

  const currentCards =
    activeTab === 'new-arrivals'
      ? naCards
      : activeTab === 'collections'
      ? colCards
      : activeTab === 'bestsellers'
      ? bsCards
      : [];

  const isSaving =
    activeTab === 'new-arrivals'
      ? naSaving
      : activeTab === 'collections'
      ? colSaving
      : activeTab === 'herbal-oil'
      ? heSaving
      : bsSaving;

  const isSaved =
    activeTab === 'new-arrivals'
      ? naSaved
      : activeTab === 'collections'
      ? colSaved
      : activeTab === 'herbal-oil'
      ? heSaved
      : bsSaved;

  const handleActiveSave = () => {
    if (activeTab === 'new-arrivals') handleSaveNewArrivals();
    else if (activeTab === 'collections') handleSaveCollections();
    else if (activeTab === 'herbal-oil') handleSaveHerbalEssence();
    else if (activeTab === 'bestsellers') handleSaveBestsellers();
  };

  const getActiveTabTitle = () => {
    switch (activeTab) {
      case 'new-arrivals':
        return 'New Arrivals';
      case 'collections':
        return 'Explore Our Collection';
      case 'herbal-oil':
        return 'Herbal Essence Oil';
      case 'bestsellers':
        return 'Best Seller';
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden file inputs for banner & card replace */}
      <input
        type="file"
        ref={bannerFileInputRef}
        onChange={handleBannerFileUpload}
        accept="image/*"
        className="hidden"
      />
      <input
        type="file"
        ref={bannerCameraInputRef}
        onChange={handleBannerFileUpload}
        accept="image/*"
        capture="environment"
        className="hidden"
      />
      <input
        type="file"
        ref={cardReplaceFileInputRef}
        onChange={handleCardImageReplaced}
        accept="image/*"
        className="hidden"
      />

      {/* Top Banner / Header Card */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#B91C1C]/10 text-[#B91C1C] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-serif font-bold text-stone-900">
                Slides & Cards Management
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 mt-0.5">
                Manage main campaign slider images & sliding product cards across the 4 core homepage promotional sections.
              </p>
            </div>
          </div>

          {/* Quick Preview Storefront Link & Active Save Button */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 text-xs font-medium transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview Website</span>
            </button>

            <button
              onClick={handleActiveSave}
              disabled={isSaving}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer ${
                isSaved
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white active:scale-98'
              }`}
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : isSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Saved to Cloud!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save {getActiveTabTitle()}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Independent Sections Nav Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mt-6 pt-5 border-t border-stone-100">
          {/* Tab 1: New Arrivals */}
          <button
            onClick={() => setActiveTab('new-arrivals')}
            className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'new-arrivals'
                ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                : 'bg-stone-50 hover:bg-white text-stone-700 border-stone-200'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className={`w-4 h-4 shrink-0 ${activeTab === 'new-arrivals' ? 'text-[#C9AA72]' : 'text-stone-400'}`} />
              <div className="truncate">
                <span className="text-xs sm:text-sm font-semibold block truncate">New Arrivals</span>
                <span className={`text-[10px] block truncate ${activeTab === 'new-arrivals' ? 'text-white/70' : 'text-stone-400'}`}>
                  {naCards.length} Sliding Cards
                </span>
              </div>
            </div>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
              activeTab === 'new-arrivals' ? 'bg-white/20 text-white' : 'bg-white text-stone-600 border border-stone-200'
            }`}>
              {naCards.length}
            </span>
          </button>

          {/* Tab 2: Explore Our Collection */}
          <button
            onClick={() => setActiveTab('collections')}
            className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'collections'
                ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                : 'bg-stone-50 hover:bg-white text-stone-700 border-stone-200'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Layers className={`w-4 h-4 shrink-0 ${activeTab === 'collections' ? 'text-[#C9AA72]' : 'text-stone-400'}`} />
              <div className="truncate">
                <span className="text-xs sm:text-sm font-semibold block truncate">Explore Collection</span>
                <span className={`text-[10px] block truncate ${activeTab === 'collections' ? 'text-white/70' : 'text-stone-400'}`}>
                  {colCards.length} Collection Cards
                </span>
              </div>
            </div>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
              activeTab === 'collections' ? 'bg-white/20 text-white' : 'bg-white text-stone-600 border border-stone-200'
            }`}>
              {colCards.length}
            </span>
          </button>

          {/* Tab 3: Herbal Essence Oil */}
          <button
            onClick={() => setActiveTab('herbal-oil')}
            className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'herbal-oil'
                ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                : 'bg-stone-50 hover:bg-white text-stone-700 border-stone-200'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Droplets className={`w-4 h-4 shrink-0 ${activeTab === 'herbal-oil' ? 'text-emerald-400' : 'text-stone-400'}`} />
              <div className="truncate">
                <span className="text-xs sm:text-sm font-semibold block truncate">Herbal Essence Oil</span>
                <span className={`text-[10px] block truncate ${activeTab === 'herbal-oil' ? 'text-white/70' : 'text-stone-400'}`}>
                  {heSlides.length} Promo Slides
                </span>
              </div>
            </div>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
              activeTab === 'herbal-oil' ? 'bg-white/20 text-white' : 'bg-white text-stone-600 border border-stone-200'
            }`}>
              {heSlides.length}
            </span>
          </button>

          {/* Tab 4: Best Seller */}
          <button
            onClick={() => setActiveTab('bestsellers')}
            className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
              activeTab === 'bestsellers'
                ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                : 'bg-stone-50 hover:bg-white text-stone-700 border-stone-200'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Star className={`w-4 h-4 shrink-0 ${activeTab === 'bestsellers' ? 'text-amber-400' : 'text-stone-400'}`} />
              <div className="truncate">
                <span className="text-xs sm:text-sm font-semibold block truncate">Best Seller</span>
                <span className={`text-[10px] block truncate ${activeTab === 'bestsellers' ? 'text-white/70' : 'text-stone-400'}`}>
                  {bsCards.length} Sliding Cards
                </span>
              </div>
            </div>
            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ${
              activeTab === 'bestsellers' ? 'bg-white/20 text-white' : 'bg-white text-stone-600 border border-stone-200'
            }`}>
              {bsCards.length}
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================
          PART 1: MAIN SLIDER / BANNER IMAGE MANAGEMENT
      ======================================================== */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-serif font-bold text-stone-900 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#B91C1C]" />
              <span>Main Slider / Hero Campaign Banner — {getActiveTabTitle()}</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              The prominent visual campaign banner displayed at the top of the {getActiveTabTitle()} section on the homepage.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => bannerFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-lg text-xs font-medium transition-colors shadow-2xs cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Gallery / Device</span>
            </button>

            <button
              type="button"
              onClick={() => bannerCameraInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-black text-white rounded-lg text-xs font-medium transition-colors shadow-2xs cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
              <span>Camera</span>
            </button>

            <button
              type="button"
              onClick={() => bannerFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replace</span>
            </button>

            <button
              type="button"
              onClick={handleRemoveBanner}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 hover:bg-rose-50 text-stone-600 hover:text-rose-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
              title="Reset to default image"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Default</span>
            </button>
          </div>
        </div>

        {/* Live Banner Image Preview */}
        <div className="relative aspect-[16/7] sm:aspect-[21/8] w-full rounded-2xl overflow-hidden bg-stone-900 border border-stone-200 shadow-inner group">
          <img
            src={currentBanner}
            alt={`${getActiveTabTitle()} Main Banner Preview`}
            className="w-full h-full object-cover object-center group-hover:scale-102 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-black/60 pointer-events-none" />

          {/* Overlay Info */}
          <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-[#C9AA72] font-semibold bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-full border border-[#C9AA72]/40">
                {getActiveTabTitle().toUpperCase()} EDITORIAL
              </span>
              <span className="text-[10px] text-white/90 bg-white/20 backdrop-blur-xs px-2.5 py-0.5 rounded-full font-mono">
                Live Storefront Preview
              </span>
            </div>
            <div>
              <h3 className="font-serif text-lg sm:text-2xl text-white font-bold leading-tight drop-shadow-sm">
                {getActiveTabTitle()} Campaign 2026
              </h3>
              <p className="text-white/80 text-xs mt-1 max-w-lg hidden sm:block">
                High-resolution campaign photograph curated for luxury presentation.
              </p>
            </div>
          </div>
        </div>

        {/* URL Input Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
          <input
            type="text"
            placeholder="Or paste external image URL (https://...)"
            value={
              activeTab === 'new-arrivals'
                ? naBannerUrlInput
                : activeTab === 'collections'
                ? colBannerUrlInput
                : activeTab === 'herbal-oil'
                ? heBannerUrlInput
                : bsBannerUrlInput
            }
            onChange={(e) => {
              const val = e.target.value;
              if (activeTab === 'new-arrivals') setNaBannerUrlInput(val);
              else if (activeTab === 'collections') setColBannerUrlInput(val);
              else if (activeTab === 'herbal-oil') setHeBannerUrlInput(val);
              else setBsBannerUrlInput(val);
            }}
            className="w-full sm:flex-1 min-w-0 px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-1 focus:ring-stone-900"
          />
          <button
            type="button"
            onClick={() => {
              const val =
                activeTab === 'new-arrivals'
                  ? naBannerUrlInput
                  : activeTab === 'collections'
                  ? colBannerUrlInput
                  : activeTab === 'herbal-oil'
                  ? heBannerUrlInput
                  : bsBannerUrlInput;
              handleApplyBannerUrl(val);
            }}
            className="px-4 py-2 bg-stone-900 hover:bg-black text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
          >
            Apply URL
          </button>
        </div>
      </div>

      {/* ========================================================
          PART 2: INDIVIDUAL SLIDING CARDS MANAGEMENT
      ======================================================== */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-serif font-bold text-stone-900">
                Sliding Cards Sequence
              </h2>
              <span className="text-xs bg-stone-100 text-stone-700 font-mono px-2 py-0.5 rounded-full border border-stone-200">
                {activeTab === 'herbal-oil' ? heSlides.length : currentCards.length} Cards Total
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              These cards slide smoothly from right to left in groups of 4 on desktop and touch swipe on mobile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleOpenAddCardModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-stone-900 hover:bg-black text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Card</span>
            </button>

            <button
              onClick={handleActiveSave}
              disabled={isSaving}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer ${
                isSaved
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white active:scale-98'
              }`}
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : isSaved ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* HERBAL ESSENCE SLIDES LIST */}
        {activeTab === 'herbal-oil' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {heSlides.map((slide, idx) => (
              <div
                key={slide.id}
                className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                {/* Image & Reorder Pill */}
                <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                  <img
                    src={slide.imageUrl}
                    alt={slide.title}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                  <span className="absolute top-2 left-2 text-[10px] font-mono bg-black/75 text-white px-2 py-0.5 rounded-full backdrop-blur-xs">
                    #{idx + 1}
                  </span>
                  {slide.badge && (
                    <span className="absolute bottom-2 left-2 text-[10px] font-semibold bg-emerald-600 text-white px-2 py-0.5 rounded-full shadow-2xs">
                      {slide.badge}
                    </span>
                  )}
                  {slide.highlight && (
                    <span className="absolute top-2 right-2 text-[10px] font-semibold bg-[#B91C1C] text-white px-2 py-0.5 rounded-full shadow-2xs">
                      {slide.highlight}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900 line-clamp-1">{slide.title}</h4>
                    {slide.description && (
                      <p className="text-xs text-stone-500 line-clamp-2 mt-1">{slide.description}</p>
                    )}
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-stone-100">
                    <span className="text-xs font-bold text-stone-900 font-mono">
                      PKR {slide.price ? Number(slide.price).toLocaleString() : '2,450'}
                    </span>
                    <span className="text-[10px] text-amber-600 font-semibold">{slide.rating || '4.95 / 5'}</span>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="px-3 py-2 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMoveCard(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 hover:bg-white"
                      title="Move Left/Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveCard(idx, 'down')}
                      disabled={idx === heSlides.length - 1}
                      className="p-1 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 hover:bg-white"
                      title="Move Right/Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleTriggerReplaceImage(slide.id)}
                      className="p-1.5 text-stone-600 hover:text-stone-900 rounded hover:bg-white text-xs font-medium inline-flex items-center gap-1"
                      title="Replace Image"
                    >
                      <Upload className="w-3 h-3" />
                      <span className="text-[10px]">Image</span>
                    </button>
                    <button
                      onClick={() => handleOpenEditCardModal(slide)}
                      className="p-1.5 text-blue-600 hover:text-blue-800 rounded hover:bg-white text-xs font-medium inline-flex items-center gap-1"
                      title="Edit Text"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span className="text-[10px]">Edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteCard(slide.id)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 rounded hover:bg-white"
                      title="Delete Slide"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* STANDARD GENERIC SLIDER CARDS (New Arrivals, Collections, Best Seller) */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {currentCards.map((card, idx) => (
              <div
                key={card.id}
                className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                {/* Image & Reorder Pill */}
                <div className="relative aspect-[3/4] bg-stone-100 overflow-hidden">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                  />
                  <span className="absolute top-2 left-2 text-[10px] font-mono bg-black/75 text-white px-2 py-0.5 rounded-full backdrop-blur-xs">
                    #{idx + 1}
                  </span>
                  {card.badge && (
                    <span className="absolute top-2 right-2 text-[10px] font-semibold bg-[#B91C1C] text-white px-2 py-0.5 rounded-full shadow-2xs">
                      {card.badge}
                    </span>
                  )}
                  {card.tagline && (
                    <span className="absolute bottom-2 left-2 text-[10px] font-medium bg-black/60 text-white px-2 py-0.5 rounded-full backdrop-blur-xs">
                      {card.tagline}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-stone-900 line-clamp-1">{card.title}</h4>
                    {card.description && (
                      <p className="text-xs text-stone-500 line-clamp-2 mt-1">{card.description}</p>
                    )}
                  </div>

                  {card.price !== undefined && (
                    <div className="pt-2 flex items-center justify-between border-t border-stone-100">
                      <span className="text-xs font-bold text-stone-900 font-mono">
                        PKR {Number(card.price).toLocaleString()}
                      </span>
                      {card.originalPrice && (
                        <span className="text-[10px] text-stone-400 line-through font-mono">
                          PKR {Number(card.originalPrice).toLocaleString()}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Bar */}
                <div className="px-3 py-2 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMoveCard(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 hover:bg-white"
                      title="Move Left/Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleMoveCard(idx, 'down')}
                      disabled={idx === currentCards.length - 1}
                      className="p-1 rounded text-stone-500 hover:text-stone-900 disabled:opacity-30 hover:bg-white"
                      title="Move Right/Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleTriggerReplaceImage(card.id)}
                      className="p-1.5 text-stone-600 hover:text-stone-900 rounded hover:bg-white text-xs font-medium inline-flex items-center gap-1"
                      title="Replace Image"
                    >
                      <Upload className="w-3 h-3" />
                      <span className="text-[10px]">Image</span>
                    </button>
                    <button
                      onClick={() => handleOpenEditCardModal(card)}
                      className="p-1.5 text-blue-600 hover:text-blue-800 rounded hover:bg-white text-xs font-medium inline-flex items-center gap-1"
                      title="Edit Text"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span className="text-[10px]">Edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteCard(card.id)}
                      className="p-1.5 text-rose-500 hover:text-rose-700 rounded hover:bg-white"
                      title="Delete Card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Save Bar */}
        <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-6">
          <div className="text-xs text-stone-500">
            All updates save directly to Cloud Firestore & server storage. Refreshing will retain all changes.
          </div>
          <button
            onClick={handleActiveSave}
            disabled={isSaving}
            className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer ${
              isSaved
                ? 'bg-emerald-600 text-white'
                : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white active:scale-98'
            }`}
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Saving {getActiveTabTitle()}...</span>
              </>
            ) : isSaved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved Permanently!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save {getActiveTabTitle()} Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ========================================================
          ADD / EDIT CARD MODAL
      ======================================================== */}
      {cardModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="bg-white rounded-2xl border border-stone-200 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-serif font-bold text-lg text-stone-900">
                {editingCardId ? 'Edit Sliding Card' : `Add Card to ${getActiveTabTitle()}`}
              </h3>
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Hidden modal file inputs */}
            <input
              type="file"
              ref={newCardFileInputRef}
              onChange={handleModalImageUpload}
              accept="image/*"
              className="hidden"
            />
            <input
              type="file"
              ref={newCardCameraInputRef}
              onChange={handleModalImageUpload}
              accept="image/*"
              capture="environment"
              className="hidden"
            />

            <div className="space-y-3.5 text-xs">
              {/* Image Preview & Upload */}
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Card Picture</label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="w-20 h-24 rounded-lg bg-stone-100 border border-stone-200 overflow-hidden shrink-0">
                    {cardFormImage ? (
                      <img src={cardFormImage} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <div className="w-full sm:flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => newCardFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Gallery / Device</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => newCardCameraInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-900 hover:bg-black text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#C9AA72]" />
                        <span>Camera</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Or enter image URL (https://...)"
                      value={cardFormImage}
                      onChange={(e) => setCardFormImage(e.target.value)}
                      className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Card Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Lawn Embroidered Pret / Luxury Kurti"
                  value={cardFormTitle}
                  onChange={(e) => setCardFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Badge */}
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">Badge Tag</label>
                  <input
                    type="text"
                    placeholder="e.g. NEW / BESTSELLER / 20% OFF"
                    value={cardFormBadge}
                    onChange={(e) => setCardFormBadge(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                  />
                </div>

                {/* Tagline / Subtitle */}
                <div>
                  <label className="font-semibold text-stone-700 block mb-1">
                    {activeTab === 'herbal-oil' ? 'Category Tag' : 'Tagline / Pret'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2-Piece / Pure Organza"
                    value={cardFormTagline}
                    onChange={(e) => setCardFormTagline(e.target.value)}
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Herbal Essence Specific Fields */}
              {activeTab === 'herbal-oil' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-stone-700 block mb-1">Special Highlight</label>
                    <input
                      type="text"
                      placeholder="e.g. Save PKR 400"
                      value={cardFormHighlight}
                      onChange={(e) => setCardFormHighlight(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-stone-700 block mb-1">Rating</label>
                    <input
                      type="text"
                      placeholder="e.g. 4.95 / 5"
                      value={cardFormRating}
                      onChange={(e) => setCardFormRating(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Price Fields (for products/slides) */}
              {activeTab !== 'collections' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-stone-700 block mb-1">Selling Price (PKR)</label>
                    <input
                      type="number"
                      placeholder="e.g. 3850"
                      value={cardFormPrice}
                      onChange={(e) => setCardFormPrice(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-stone-700 block mb-1">Original Price (PKR)</label>
                    <input
                      type="number"
                      placeholder="e.g. 4500"
                      value={cardFormOriginalPrice}
                      onChange={(e) => setCardFormOriginalPrice(e.target.value)}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <label className="font-semibold text-stone-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Short line describing this item or pret ensemble..."
                  value={cardFormDescription}
                  onChange={(e) => setCardFormDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-lg text-xs resize-none"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setCardModalOpen(false)}
                className="px-4 py-2 border border-stone-200 text-stone-700 rounded-xl text-xs font-medium hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCardModal}
                className="px-4 py-2 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-xl text-xs font-semibold shadow-2xs"
              >
                {editingCardId ? 'Apply Changes' : 'Add Card'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
