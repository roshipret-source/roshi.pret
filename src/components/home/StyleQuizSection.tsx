import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';
import {
  Sparkles,
  Compass,
  Check,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Heart,
  Eye,
  ShoppingBag,
  Share2,
  BookmarkCheck,
  Layers,
  Palette,
  CheckCircle2,
  Sliders,
  ChevronDown,
} from 'lucide-react';

export interface StyleQuizAnswer {
  aesthetic?: string;
  occasion?: string;
  silhouette?: string;
  fabric?: string;
  colorMood?: string;
}

export interface StylePersona {
  id: string;
  title: string;
  tagline: string;
  description: string;
  keyAesthetic: string;
  recommendedCollection: string;
  preferredFabric: string;
  colorMood: string;
  highlightBadge: string;
  bannerImage: string;
}

const PERSONA_DEFINITIONS: Record<string, StylePersona> = {
  regal_connoisseur: {
    id: 'regal_connoisseur',
    title: 'The Regal Connoisseur',
    tagline: 'Imperial Heritage, Grandeur & Heirloom Craft',
    description:
      'You appreciate the timeless majesty of Pakistani haute couture—intricate needlework, raw silks, celebratory jewel tones, and opulent three-piece ensembles tailored for unforgettable formal occasions.',
    keyAesthetic: 'Festive & Embroidered Heritage',
    recommendedCollection: 'Festive Edit',
    preferredFabric: 'Raw Silk, Organza & Karandi',
    colorMood: 'Deep Jewel Tones & Metallic Accents',
    highlightBadge: 'HAUTE FESTIVE PERSONA',
    bannerImage:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1200&q=85',
  },
  modern_minimalist: {
    id: 'modern_minimalist',
    title: 'The Modern Minimalist',
    tagline: 'Architectural Cuts, Pure Tones & Understated Luxury',
    description:
      'Less is always more. You gravitate toward crisp cottons, understated neutral palettes, sharp collars, and harmonious silhouettes designed to transition seamlessly from morning meetings to evening dinners.',
    keyAesthetic: 'Contemporary Understated Pret',
    recommendedCollection: 'Elevated Essentials',
    preferredFabric: 'Egyptian Cotton, Linen & Crisp Cambric',
    colorMood: 'Warm Neutrals, Obsidian & Ivory',
    highlightBadge: 'MINIMALIST LUXURY PERSONA',
    bannerImage:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=85',
  },
  effortless_classicist: {
    id: 'effortless_classicist',
    title: 'The Effortless Classicist',
    tagline: 'Breathable Lawn, Delicate Needles & Daily Grace',
    description:
      'You celebrate the everyday romance of pure lawn, delicate floral Chikankari needlework, and breezy coordinates crafted for warm-weather poise, comfort, and effortless confidence.',
    keyAesthetic: 'Artisan Lawn & Chikankari',
    recommendedCollection: 'Lawn & Chikankari',
    preferredFabric: 'Summer Lawn, Cotton Lawn & Khaddi',
    colorMood: 'Soft Pastels, Blush & Pearl White',
    highlightBadge: 'SUMMER PRET PERSONA',
    bannerImage:
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1200&q=85',
  },
  contemporary_cosmopolitan: {
    id: 'contemporary_cosmopolitan',
    title: 'The Contemporary Muse',
    tagline: 'Modern Western Tailoring & Global Power Separates',
    description:
      'You lead with confident modernity—sharp structured blazers, fluid monochromatic sets, and trend-forward Western separates that celebrate worldly refinement and self-assured sophistication.',
    keyAesthetic: 'Chic Tailored Western & Fusion',
    recommendedCollection: 'Western Pret',
    preferredFabric: 'Crepe, Viscose, Fine Gabardine & Wool Blend',
    colorMood: 'Monochrome, Earthy Browns & Olive',
    highlightBadge: 'COSMOPOLITAN PERSONA',
    bannerImage:
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1200&q=85',
  },
  timeless_romantic: {
    id: 'timeless_romantic',
    title: 'The Timeless Romantic',
    tagline: 'Flowing Silhouettes, Ethereal Sheers & Whimsical Charm',
    description:
      'You are drawn to poetic softness—graceful chiffon dupattas, featherlight organza trims, dreamy pastels, and fluid two-piece sets that radiate delicate elegance wherever you go.',
    keyAesthetic: 'Romantic Ethereal Pret',
    recommendedCollection: 'New Season',
    preferredFabric: 'Chiffon, Georgette & Sheer Organza',
    colorMood: 'Dusty Rose, Lilac, Sage & Powder Blue',
    highlightBadge: 'ROMANTIC PRET PERSONA',
    bannerImage:
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=85',
  },
};

interface QuizStepConfig {
  id: keyof StyleQuizAnswer;
  title: string;
  subtitle: string;
  options: {
    id: string;
    label: string;
    tagline: string;
    details: string;
    iconSymbol?: string;
    previewColor?: string;
  }[];
}

const QUIZ_STEPS: QuizStepConfig[] = [
  {
    id: 'aesthetic',
    title: 'What aesthetic resonates most with your personal vibe?',
    subtitle: 'Select the wardrobe philosophy that captures your mood.',
    options: [
      {
        id: 'festive_regal',
        label: 'Festive & Regal Heritage',
        tagline: 'Zari accents, rich silks & heirloom embroideries',
        details: 'Opulent and celebratory, designed to make a majestic statement.',
        iconSymbol: '✦',
      },
      {
        id: 'modern_minimal',
        label: 'Understated Minimalist',
        tagline: 'Architectural cuts, pure tones & clean lines',
        details: 'Effortless luxury that speaks through fabric quality and silhouette.',
        iconSymbol: '■',
      },
      {
        id: 'breezy_daily',
        label: 'Breezy Artisan Pret',
        tagline: 'Featherweight lawns, delicate Chikankari & effortless ease',
        details: 'Airy everyday pieces with hand-finished heritage touches.',
        iconSymbol: '❀',
      },
      {
        id: 'western_fusion',
        label: 'Contemporary Western & Fusion',
        tagline: 'Tailored blazers, fluid separates & sleek dresses',
        details: 'Global modern cuts crafted for the cosmopolitan wardrobe.',
        iconSymbol: '▲',
      },
    ],
  },
  {
    id: 'occasion',
    title: 'Which occasions are you curating your wardrobe for?',
    subtitle: 'We will tailor our fabric weights and ensembles to your calendar.',
    options: [
      {
        id: 'weddings_festive',
        label: 'Weddings, Eid & Festive Soirées',
        tagline: 'Grand celebrations requiring rich detailing',
        details: 'Heavy embellishments, festive drapes, and statement pieces.',
        iconSymbol: '⚜',
      },
      {
        id: 'work_executive',
        label: 'Executive Workwear & Smart Casual',
        tagline: 'Polished office elegance and high-profile meetings',
        details: 'Refined collars, crisp cottons, and comfortable all-day tailoring.',
        iconSymbol: '◆',
      },
      {
        id: 'evening_dinners',
        label: 'Intimate Evenings & Dinner Parties',
        tagline: 'Sophisticated cocktail pret and elevated dinners',
        details: 'Lustrous falls, sleek silhouettes, and striking jewel accents.',
        iconSymbol: '★',
      },
      {
        id: 'daily_summer',
        label: 'Daily Warm-Weather Leisure & Errands',
        tagline: 'Breezy weekend lunches, family visits and daily ease',
        details: 'Ultra-breathable lawns and relaxed silhouettes for summer heat.',
        iconSymbol: '☀',
      },
    ],
  },
  {
    id: 'silhouette',
    title: 'What is your preferred ensemble silhouette?',
    subtitle: 'Choose the proportion that brings you maximum confidence.',
    options: [
      {
        id: 'three_piece',
        label: '3-Piece Royal Ensembles',
        tagline: 'Kurta + Trouser + Statement Dupatta',
        details: 'Complete heritage look with flowing organza or chiffon wrap.',
        iconSymbol: '3P',
      },
      {
        id: 'two_piece',
        label: '2-Piece Co-ordinated Sets',
        tagline: 'Kurta + Matching Cigarette or Straight Pant',
        details: 'Harmonious, balanced, and modern ready-to-wear perfection.',
        iconSymbol: '2P',
      },
      {
        id: 'one_piece',
        label: '1-Piece Standalone Kurti / Tunic',
        tagline: 'Single statement shirts & tunics',
        details: 'Versatile pieces you can pair with denim, culottes, or trousers.',
        iconSymbol: '1P',
      },
      {
        id: 'western_separates',
        label: 'Tailored Western Separates',
        tagline: 'Blazers, tailored trousers & chic blouses',
        details: 'Modern structured tailoring with effortless fluid motion.',
        iconSymbol: 'W',
      },
    ],
  },
  {
    id: 'fabric',
    title: 'Which fabric sensations do you love wearing most?',
    subtitle: 'Tactile texture and drape make all the difference in pret couture.',
    options: [
      {
        id: 'lawn_cotton',
        label: 'Pure Lawn & Breathable Cotton',
        tagline: 'Featherlight, soft on skin, cool in heat',
        details: 'Premium long-staple lawn woven for supreme breathable comfort.',
        iconSymbol: '🍃',
      },
      {
        id: 'silk_velvet',
        label: 'Lustrous Raw Silk & Rich Karandi',
        tagline: 'Substantial structural fall and royal sheen',
        details: 'Classic luxury weights that hold regal silhouettes flawlessly.',
        iconSymbol: '👑',
      },
      {
        id: 'jacquard_chikankari',
        label: 'Woven Jacquard & Fine Chikankari',
        tagline: 'Intricate woven motifs and shadow-work',
        details: 'Artisan textural depth that catches the light with subtle grace.',
        iconSymbol: '🪡',
      },
      {
        id: 'organza_chiffon',
        label: 'Ethereal Chiffon, Georgette & Organza',
        tagline: 'Airy sheer drapes with whimsical movement',
        details: 'Dreamy floating layers that add romance to every turn.',
        iconSymbol: '✨',
      },
    ],
  },
  {
    id: 'colorMood',
    title: 'Which color palette speaks to your aesthetic soul?',
    subtitle: 'We will curate garments celebrating your chromatic preference.',
    options: [
      {
        id: 'warm_neutrals',
        label: 'Warm Neutrals & Ivory',
        tagline: 'Oatmeal, champagne, oyster, taupe & cream',
        details: 'Serene understated tones that exude quiet luxury and serenity.',
        previewColor: '#E6D7C3',
      },
      {
        id: 'jewel_tones',
        label: 'Rich Imperial Jewel Tones',
        tagline: 'Deep emerald, ruby crimson, royal sapphire & plum',
        details: 'Commanding pigments steeped in South Asian regal heritage.',
        previewColor: '#881337',
      },
      {
        id: 'soft_pastels',
        label: 'Dreamy Romantic Pastels',
        tagline: 'Blush pink, mint sage, powder lilac & pale sky',
        details: 'Soft poetic hues reminiscent of spring dawn in Lahore gardens.',
        previewColor: '#FBCFE8',
      },
      {
        id: 'monochrome_black',
        label: 'High-Contrast Monochrome',
        tagline: 'Obsidian black, stark pearl, charcoal & graphite',
        details: 'Timeless architectural contrast with sharp graphic presence.',
        previewColor: '#211C1D',
      },
    ],
  },
];

const LOCAL_STORAGE_QUIZ_KEY = 'roshis_style_quiz_result_v2';

export const StyleQuizSection: React.FC = () => {
  const {
    products,
    navigate,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    showToast,
  } = useStore();

  const [quizState, setQuizState] = useState<'intro' | 'quiz' | 'analyzing' | 'result'>('intro');
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<StyleQuizAnswer>({});
  const [calculatedPersona, setCalculatedPersona] = useState<StylePersona>(PERSONA_DEFINITIONS.regal_connoisseur);
  const [activeFilterTab, setActiveFilterTab] = useState<'all' | 'suits' | 'separates' | 'best'>('all');
  const [hasSavedPersona, setHasSavedPersona] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const sectionRef = useRef<HTMLDivElement>(null);

  // Load previously saved quiz result on initial mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_QUIZ_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.answers && parsed.personaId && PERSONA_DEFINITIONS[parsed.personaId]) {
          setAnswers(parsed.answers);
          setCalculatedPersona(PERSONA_DEFINITIONS[parsed.personaId]);
          setHasSavedPersona(true);
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  // Compute Persona based on answers
  const computePersona = (ans: StyleQuizAnswer): StylePersona => {
    if (ans.aesthetic === 'western_fusion' || ans.silhouette === 'western_separates') {
      return PERSONA_DEFINITIONS.contemporary_cosmopolitan;
    }
    if (ans.aesthetic === 'modern_minimal' || ans.colorMood === 'warm_neutrals') {
      return PERSONA_DEFINITIONS.modern_minimalist;
    }
    if (ans.aesthetic === 'breezy_daily' || ans.fabric === 'lawn_cotton') {
      return PERSONA_DEFINITIONS.effortless_classicist;
    }
    if (ans.fabric === 'organza_chiffon' || ans.colorMood === 'soft_pastels') {
      return PERSONA_DEFINITIONS.timeless_romantic;
    }
    return PERSONA_DEFINITIONS.regal_connoisseur;
  };

  const handleStartQuiz = () => {
    setQuizState('quiz');
    setCurrentStepIndex(0);
    // Smooth scroll into quiz section if needed
    if (sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectOption = (stepKey: keyof StyleQuizAnswer, optionId: string) => {
    const updatedAnswers = { ...answers, [stepKey]: optionId };
    setAnswers(updatedAnswers);

    if (currentStepIndex < QUIZ_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      // Final step complete -> run curation analysis
      setQuizState('analyzing');
      const persona = computePersona(updatedAnswers);
      setCalculatedPersona(persona);

      // Brief elegant analysis simulation
      setTimeout(() => {
        setQuizState('result');
        setHasSavedPersona(true);
        try {
          localStorage.setItem(
            LOCAL_STORAGE_QUIZ_KEY,
            JSON.stringify({
              answers: updatedAnswers,
              personaId: persona.id,
              savedAt: new Date().toISOString(),
            })
          );
        } catch {
          // ignore
        }
        if (sectionRef.current) {
          sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 950);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    } else {
      setQuizState('intro');
    }
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setCurrentStepIndex(0);
    setQuizState('quiz');
    if (sectionRef.current) {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSharePersona = async () => {
    const shareText = `My ROSHI’S Style Persona is "${calculatedPersona.title}" — ${calculatedPersona.tagline}! Discover yours with Roshi's interactive Style Quiz.`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      setIsCopied(true);
      showToast('Style Persona details copied to clipboard!', 'success');
      setTimeout(() => setIsCopied(false), 3000);
    } else {
      showToast('Persona saved to your browser session!', 'info');
    }
  };

  const handleShareWhatsApp = () => {
    const message = encodeURIComponent(
      `Hello Roshi's Concierge! I just completed the Style Quiz and my persona is "${calculatedPersona.title}". I would love recommendations based on ${calculatedPersona.preferredFabric} and ${calculatedPersona.colorMood}!`
    );
    window.open(`https://wa.me/923087779147?text=${message}`, '_blank');
  };

  // Dynamic Product Recommendation Engine
  const recommendedProducts = useMemo(() => {
    const unarchived = products.filter((p) => !p.isArchived);
    if (!unarchived.length) return [];

    // Calculate score for each product
    const scored = unarchived.map((p) => {
      let score = 0;
      const pName = (p.name || '').toLowerCase();
      const pDesc = (p.description || '').toLowerCase();
      const pFabric = (p.fabric || '').toLowerCase();
      const pSub = (p.subcategory || '').toLowerCase();
      const pCol = (p.collection || '').toLowerCase();
      const pCat = (p.category || '').toLowerCase();

      // Persona target collection match
      if (pCol.includes(calculatedPersona.recommendedCollection.toLowerCase())) {
        score += 45;
      }

      // Silhouette matches
      if (answers.silhouette === 'three_piece' && (pSub.includes('three') || pSub.includes('3-piece') || pCol.includes('three'))) {
        score += 35;
      } else if (answers.silhouette === 'two_piece' && (pSub.includes('two') || pSub.includes('2-piece') || pCol.includes('two'))) {
        score += 35;
      } else if (answers.silhouette === 'one_piece' && (pSub.includes('one') || pSub.includes('1-piece') || pSub.includes('kurti') || pCol.includes('one'))) {
        score += 35;
      } else if (answers.silhouette === 'western_separates' && (pCat === 'western-wear' || pSub.includes('western') || pCol.includes('western'))) {
        score += 45;
      }

      // Fabric matches
      if (answers.fabric === 'lawn_cotton' && (pFabric.includes('lawn') || pFabric.includes('cotton') || pDesc.includes('lawn'))) {
        score += 25;
      } else if (answers.fabric === 'silk_velvet' && (pFabric.includes('silk') || pFabric.includes('velvet') || pFabric.includes('karandi'))) {
        score += 25;
      } else if (answers.fabric === 'jacquard_chikankari' && (pFabric.includes('jacquard') || pFabric.includes('chikankari') || pDesc.includes('embroidered'))) {
        score += 25;
      } else if (answers.fabric === 'organza_chiffon' && (pFabric.includes('organza') || pFabric.includes('chiffon') || pFabric.includes('georgette'))) {
        score += 25;
      }

      // Color mood match
      if (answers.colorMood === 'jewel_tones' && (pName.includes('emerald') || pName.includes('ruby') || pName.includes('maroon') || pName.includes('plum') || pDesc.includes('jewel'))) {
        score += 20;
      } else if (answers.colorMood === 'warm_neutrals' && (pName.includes('ivory') || pName.includes('champagne') || pName.includes('beige') || pName.includes('white') || pDesc.includes('neutral'))) {
        score += 20;
      } else if (answers.colorMood === 'soft_pastels' && (pName.includes('rose') || pName.includes('pink') || pName.includes('mint') || pName.includes('peach') || pName.includes('sky'))) {
        score += 20;
      } else if (answers.colorMood === 'monochrome_black' && (pName.includes('black') || pName.includes('ebony') || pName.includes('charcoal') || pName.includes('monochrome'))) {
        score += 20;
      }

      // Occasion match
      if (answers.occasion === 'weddings_festive' && (p.bestseller || pCol.includes('festive') || pDesc.includes('festive') || pDesc.includes('wedding'))) {
        score += 20;
      } else if (answers.occasion === 'work_executive' && (pCol.includes('everyday') || pCol.includes('essentials') || pSub.includes('kurti'))) {
        score += 20;
      }

      // Quality bonuses
      if (p.rating >= 4.7) score += 8;
      if (p.bestseller) score += 6;
      if (p.newArrival) score += 5;

      return { product: p, score };
    });

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    // Filter duplicates and return top 8
    const topPicks = scored.map((item) => item.product).slice(0, 8);
    return topPicks.length >= 4 ? topPicks : unarchived.slice(0, 8);
  }, [products, answers, calculatedPersona]);

  // Tab filtering within recommendations
  const filteredRecommendations = useMemo(() => {
    if (activeFilterTab === 'suits') {
      return recommendedProducts.filter(
        (p) =>
          p.subcategory?.toLowerCase().includes('two') ||
          p.subcategory?.toLowerCase().includes('three') ||
          p.subcategory?.toLowerCase().includes('suit') ||
          p.name?.toLowerCase().includes('suit')
      );
    }
    if (activeFilterTab === 'separates') {
      return recommendedProducts.filter(
        (p) =>
          p.subcategory?.toLowerCase().includes('one') ||
          p.category === 'western-wear' ||
          p.subcategory?.toLowerCase().includes('kurti') ||
          p.subcategory?.toLowerCase().includes('top')
      );
    }
    if (activeFilterTab === 'best') {
      return recommendedProducts.filter((p) => p.bestseller || (p.rating && p.rating >= 4.8));
    }
    return recommendedProducts;
  }, [recommendedProducts, activeFilterTab]);

  const currentStep = QUIZ_STEPS[currentStepIndex];
  const progressPercent = ((currentStepIndex + 1) / QUIZ_STEPS.length) * 100;

  return (
    <section
      ref={sectionRef}
      className="relative py-14 sm:py-20 bg-[#FDFCFA] border-t border-[#211C1D]/10 overflow-hidden"
      aria-label="Interactive Style Quiz Section"
    >
      {/* Decorative Subtle Background Flourish */}
      <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 rounded-full bg-[#C9AA72]/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-96 h-96 rounded-full bg-[#881337]/5 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* ========================================================================= */}
        {/* VIEW 1: INTRO STATE (Editorial Invitation) */}
        {/* ========================================================================= */}
        {quizState === 'intro' && (
          <div className="max-w-5xl mx-auto">
            {/* Header / Kicker */}
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
              <p className="text-xs uppercase tracking-[0.28em] text-[#B91C1C] font-semibold mb-2 flex items-center justify-center gap-2">
                <Compass className="w-3.5 h-3.5 text-[#C9AA72]" />
                <span>ROSHI’S STYLE CONCIERGE</span>
              </p>
              <h2 className="font-serif text-2xl sm:text-4xl md:text-5xl text-[#211C1D] font-bold tracking-tight">
                FIND YOUR SIGNATURE STYLE
              </h2>
              <div className="w-16 h-[2px] bg-[#C9AA72] mx-auto mt-3.5" />
              <p className="text-stone-600 text-xs sm:text-base font-sans mt-3 max-w-xl mx-auto leading-relaxed">
                Take our 60-second interactive quiz to reveal your curated fashion persona and unlock
                a personalized ready-to-wear collection tailored to your silhouettes, fabrics, and occasions.
              </p>
            </div>

            {/* Editorial Showcase Card */}
            <div className="relative rounded-3xl overflow-hidden border border-stone-200/90 bg-white shadow-xl shadow-stone-900/5 grid grid-cols-1 lg:grid-cols-12">
              {/* Left Column: Visual Vignette */}
              <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-[460px] overflow-hidden bg-stone-900">
                <img
                  src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85"
                  alt="Roshi's Haute Pret Style Curation"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
                <div className="absolute inset-0 p-6 sm:p-8 flex flex-col justify-between text-white">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] text-[#C9AA72] bg-black/60 backdrop-blur-xs px-3 py-1 rounded-full border border-[#C9AA72]/40">
                      Bespoke Stylist
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] sm:text-xs uppercase tracking-[0.2em] text-[#C9AA72] font-semibold block mb-1">
                      CURATED BY ATELIER ROSHI’S
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold leading-tight text-[#FCFAF7]">
                      Precision Tailoring Meets Your Unique Aesthetic
                    </h3>
                  </div>
                </div>
              </div>

              {/* Right Column: Quiz Pitch & Features */}
              <div className="lg:col-span-7 p-6 sm:p-10 md:p-12 flex flex-col justify-between bg-white">
                <div>
                  <div className="flex items-center gap-2 text-stone-500 text-xs uppercase tracking-wider mb-3">
                    <Sparkles className="w-4 h-4 text-[#C9AA72]" />
                    <span>5 Intuitive Questions · Instant Dynamic Matching</span>
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-bold mb-4">
                    Why take Roshi’s Style Quiz?
                  </h3>

                  <div className="space-y-4 my-6">
                    <div className="flex items-start gap-3.5">
                      <div className="w-8 h-8 rounded-full bg-[#FCFAF7] border border-[#C9AA72]/40 flex items-center justify-center shrink-0 text-[#B91C1C]">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-serif text-sm sm:text-base font-bold text-[#211C1D]">
                          Silhouette Precision
                        </h4>
                        <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                          Filter out noise. Get recommendations tailored strictly to your cuts: 1-piece,
                          2-piece coordinates, 3-piece formals, or Western separates.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div className="w-8 h-8 rounded-full bg-[#FCFAF7] border border-[#C9AA72]/40 flex items-center justify-center shrink-0 text-[#B91C1C]">
                        <Palette className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-serif text-sm sm:text-base font-bold text-[#211C1D]">
                          Fabric & Color Harmony
                        </h4>
                        <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                          Whether you thrive in crisp lawn, royal raw silk, or romantic organza, our engine
                          identifies your dream tactile matches.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div className="w-8 h-8 rounded-full bg-[#FCFAF7] border border-[#C9AA72]/40 flex items-center justify-center shrink-0 text-[#B91C1C]">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-serif text-sm sm:text-base font-bold text-[#211C1D]">
                          Instant Shop & VIP Concierge
                        </h4>
                        <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                          Shop your bespoke collection directly or share your persona with our Lahore atelier
                          for personalized WhatsApp consultations.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom CTA Row */}
                <div className="pt-6 border-t border-stone-100 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    type="button"
                    onClick={handleStartQuiz}
                    className="w-full sm:w-auto px-8 py-3.5 bg-[#211C1D] hover:bg-[#881337] text-white rounded-full font-serif font-bold text-sm sm:text-base tracking-wider uppercase transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2 group cursor-pointer"
                  >
                    <span>Begin Style Quiz</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>

                  {hasSavedPersona && (
                    <button
                      type="button"
                      onClick={() => setQuizState('result')}
                      className="w-full sm:w-auto px-6 py-3.5 bg-stone-100 hover:bg-stone-200 text-[#211C1D] rounded-full font-sans font-medium text-xs sm:text-sm tracking-wide transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BookmarkCheck className="w-4 h-4 text-[#881337]" />
                      <span>View Saved Persona</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: QUIZ STEPS (Interactive Questions) */}
        {/* ========================================================================= */}
        {quizState === 'quiz' && (
          <div className="max-w-4xl mx-auto bg-white rounded-3xl border border-stone-200/90 shadow-xl shadow-stone-900/5 overflow-hidden">
            {/* Top Stepper Bar */}
            <div className="bg-[#FCFAF7] px-6 sm:px-10 py-5 border-b border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="w-8 h-8 rounded-full border border-stone-300 hover:border-[#211C1D] flex items-center justify-center text-stone-600 hover:text-[#211C1D] transition-colors cursor-pointer"
                  aria-label="Previous Question"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#B91C1C] font-semibold block">
                    QUESTION {currentStepIndex + 1} OF {QUIZ_STEPS.length}
                  </span>
                  <span className="text-xs text-stone-500 font-sans">
                    Step {currentStepIndex + 1}: {currentStep.id.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Progress Indicator */}
              <div className="flex items-center gap-3 w-full sm:w-48">
                <div className="flex-1 h-1.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#C9AA72] to-[#881337] transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-mono font-medium text-stone-600 shrink-0">
                  {Math.round(progressPercent)}%
                </span>
              </div>
            </div>

            {/* Question Details */}
            <div className="p-6 sm:p-10 md:p-12">
              <div className="max-w-2xl mb-8">
                <h3 className="font-serif text-xl sm:text-2xl md:text-3xl text-[#211C1D] font-bold leading-tight">
                  {currentStep.title}
                </h3>
                <p className="text-stone-500 text-xs sm:text-sm font-sans mt-2">
                  {currentStep.subtitle}
                </p>
              </div>

              {/* Option Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                {currentStep.options.map((option) => {
                  const isSelected = answers[currentStep.id] === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectOption(currentStep.id, option.id)}
                      className={`group relative text-left p-4 sm:p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[120px] sm:min-h-[140px] ${
                        isSelected
                          ? 'border-[#881337] bg-[#FCFAF7] shadow-md ring-2 ring-[#881337]/15'
                          : 'border-stone-200/90 bg-white hover:border-[#C9AA72] hover:bg-[#FCFAF7]/50 shadow-2xs hover:shadow-sm'
                      }`}
                    >
                      {/* Top Header of Card */}
                      <div className="flex items-start justify-between gap-3 w-full mb-2">
                        <div className="flex items-center gap-2">
                          {option.previewColor ? (
                            <span
                              className="w-4 h-4 rounded-full border border-stone-300 shrink-0 shadow-2xs"
                              style={{ backgroundColor: option.previewColor }}
                            />
                          ) : (
                            <span className="text-sm font-serif text-[#C9AA72] w-5 h-5 rounded-full bg-stone-100 flex items-center justify-center shrink-0">
                              {option.iconSymbol || '✦'}
                            </span>
                          )}
                          <h4 className="font-serif text-base sm:text-lg font-bold text-[#211C1D] group-hover:text-[#881337] transition-colors leading-snug">
                            {option.label}
                          </h4>
                        </div>

                        {/* Selected Indicator Checkmark */}
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-[#881337] text-white'
                              : 'border border-stone-300 group-hover:border-[#C9AA72]'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>

                      {/* Tagline & Details */}
                      <div>
                        <p className="text-xs font-medium text-[#881337] font-sans">
                          {option.tagline}
                        </p>
                        <p className="text-[11px] sm:text-xs text-stone-500 font-sans mt-1 line-clamp-2">
                          {option.details}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Navigation */}
              <div className="mt-8 pt-6 border-t border-stone-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="text-stone-500 hover:text-[#211C1D] text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{currentStepIndex === 0 ? 'Cancel' : 'Back'}</span>
                </button>

                <div className="text-stone-400 text-xs font-mono">
                  Press any card to proceed
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 3: ANALYZING STATE (Luxury Concierge Animation) */}
        {/* ========================================================================= */}
        {quizState === 'analyzing' && (
          <div className="max-w-xl mx-auto text-center py-16 px-6 bg-white rounded-3xl border border-stone-200/90 shadow-xl">
            <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-2 border-stone-200 animate-ping opacity-40" />
              <div className="absolute inset-0 rounded-full border-2 border-t-[#881337] border-r-[#C9AA72] border-b-transparent border-l-transparent animate-spin" />
              <Sparkles className="w-8 h-8 text-[#C9AA72]" />
            </div>

            <p className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-2">
              ROSHI’S ATELIER ALGORITHM
            </p>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-[#211C1D]">
              Curating Your Bespoke Wardrobe
            </h3>
            <p className="text-stone-500 text-xs sm:text-sm mt-3 max-w-sm mx-auto leading-relaxed">
              Evaluating silhouettes, fabric weights, seasonal color palettes, and artisan embroideries to match your style persona...
            </p>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 4: RESULT STATE (Style Persona Reveal + Recommended Collection) */}
        {/* ========================================================================= */}
        {quizState === 'result' && (
          <div className="space-y-10">
            {/* Persona Hero Reveal Banner */}
            <div className="relative rounded-3xl overflow-hidden border border-stone-200/90 bg-[#211C1D] text-white shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Left Visual Column */}
                <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-full overflow-hidden">
                  <img
                    src={calculatedPersona.bannerImage}
                    alt={calculatedPersona.title}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-black/85 via-black/40 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C9AA72] bg-black/60 backdrop-blur-xs px-3 py-1 rounded-full border border-[#C9AA72]/40">
                      {calculatedPersona.highlightBadge}
                    </span>
                  </div>
                </div>

                {/* Right Details Column */}
                <div className="lg:col-span-7 p-6 sm:p-10 md:p-12 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                      <p className="text-xs uppercase tracking-[0.28em] text-[#C9AA72] font-semibold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>YOUR EXCLUSIVE STYLE PERSONA</span>
                      </p>
                      <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="text-stone-300 hover:text-white text-xs font-sans flex items-center gap-1 underline underline-offset-4 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Retake Quiz</span>
                      </button>
                    </div>

                    <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-2 leading-tight">
                      {calculatedPersona.title}
                    </h2>
                    <p className="text-sm sm:text-base font-serif italic text-[#C9AA72] mb-4">
                      "{calculatedPersona.tagline}"
                    </p>
                    <p className="text-stone-300 text-xs sm:text-sm font-sans leading-relaxed mb-6">
                      {calculatedPersona.description}
                    </p>

                    {/* Persona Attributes Matrix */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs mb-6">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">
                          Key Silhouette
                        </span>
                        <span className="text-xs sm:text-sm font-serif font-bold text-white block mt-0.5">
                          {calculatedPersona.keyAesthetic}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">
                          Signature Fabric
                        </span>
                        <span className="text-xs sm:text-sm font-serif font-bold text-white block mt-0.5">
                          {calculatedPersona.preferredFabric}
                        </span>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">
                          Recommended Edit
                        </span>
                        <span className="text-xs sm:text-sm font-serif font-bold text-[#C9AA72] block mt-0.5">
                          {calculatedPersona.recommendedCollection}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        navigate('shop');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-6 py-3 bg-[#C9AA72] hover:bg-[#B8985E] text-[#211C1D] rounded-full font-serif font-bold text-xs sm:text-sm tracking-wider uppercase transition-all duration-200 flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <span>Shop Entire Curated Collection</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleSharePersona}
                      className="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border border-white/10"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied' : 'Share Persona'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareWhatsApp}
                      className="px-4 py-3 bg-emerald-600/80 hover:bg-emerald-600 text-white rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Consult Atelier</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Curated Products Section */}
            <div>
              {/* Product Heading & Segmented Filters */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 pb-4 border-b border-stone-200">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#C9AA72]" />
                    <span>HANDPICKED FOR {calculatedPersona.title.toUpperCase()}</span>
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#211C1D] font-bold">
                    Your Personalized Recommendations
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-500 font-sans mt-1">
                    Matching your preferences in {calculatedPersona.preferredFabric} and {calculatedPersona.recommendedCollection}.
                  </p>
                </div>

                {/* Segmented Filter Buttons */}
                <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-full shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveFilterTab('all')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      activeFilterTab === 'all'
                        ? 'bg-white text-[#211C1D] shadow-xs'
                        : 'text-stone-600 hover:text-[#211C1D]'
                    }`}
                  >
                    All Matches ({recommendedProducts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilterTab('suits')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      activeFilterTab === 'suits'
                        ? 'bg-white text-[#211C1D] shadow-xs'
                        : 'text-stone-600 hover:text-[#211C1D]'
                    }`}
                  >
                    Suits & Sets
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilterTab('separates')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      activeFilterTab === 'separates'
                        ? 'bg-white text-[#211C1D] shadow-xs'
                        : 'text-stone-600 hover:text-[#211C1D]'
                    }`}
                  >
                    Separates
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveFilterTab('best')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                      activeFilterTab === 'best'
                        ? 'bg-white text-[#211C1D] shadow-xs'
                        : 'text-stone-600 hover:text-[#211C1D]'
                    }`}
                  >
                    Top Rated
                  </button>
                </div>
              </div>

              {/* Products Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                {filteredRecommendations.map((product) => {
                  const productImage =
                    product.images?.[0] ||
                    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80';
                  const isWishlisted = isInWishlist(product.id);
                  const subcategoryLabel =
                    product.subcategory || product.category?.toUpperCase() || 'Pret';

                  return (
                    <div
                      key={product.id}
                      className="group flex flex-col bg-white rounded-2xl border border-stone-200/90 hover:border-[#C9AA72] transition-all duration-300 overflow-hidden shadow-2xs hover:shadow-lg h-full"
                    >
                      {/* Portrait Image Container */}
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100">
                        <img
                          src={productImage}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out cursor-pointer"
                          onClick={() => {
                            navigate('product-detail', product.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        />

                        {/* Scrim Overlay */}
                        <div
                          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity cursor-pointer"
                          onClick={() => {
                            navigate('product-detail', product.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                        />

                        {/* Top Action Buttons */}
                        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                          <span className="pointer-events-auto text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/95 text-[#211C1D] font-bold shadow-xs">
                            {product.badge || 'CURATED'}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist(product.id);
                            }}
                            className={`pointer-events-auto w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                              isWishlisted
                                ? 'bg-[#881337] text-white'
                                : 'bg-white/90 text-stone-700 hover:bg-white hover:text-[#881337]'
                            }`}
                            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                          >
                            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        {/* Floating Quick View & Add to Bag in Hover State */}
                        <div className="absolute inset-x-2 bottom-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          <button
                            type="button"
                            onClick={() => setQuickViewProduct(product)}
                            className="flex-1 py-1.5 sm:py-2 bg-white/95 hover:bg-white text-[#211C1D] rounded-lg text-[10px] sm:text-xs font-medium font-sans flex items-center justify-center gap-1 shadow-md cursor-pointer transition-colors"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Quick View</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const defaultSize = product.sizes?.[0] || 'Standard';
                              const defaultColor = product.colors?.[0]?.name || 'Standard';
                              addToCart(product, defaultSize, defaultColor, 1);
                              showToast(`Added ${product.name} to bag!`, 'success');
                            }}
                            className="w-8 h-7 sm:h-8 bg-[#881337] hover:bg-[#70102e] text-white rounded-lg flex items-center justify-center shadow-md cursor-pointer transition-colors"
                            aria-label="Add to cart"
                            title="Add to bag"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Product Meta Overlay */}
                        <div
                          className="absolute bottom-2 left-2.5 right-2.5 text-white group-hover:opacity-0 transition-opacity duration-200 pointer-events-none"
                        >
                          <span className="text-[9px] uppercase tracking-wider text-[#C9AA72] font-semibold block truncate">
                            {subcategoryLabel} · {product.fabric}
                          </span>
                          <h4 className="font-serif text-xs sm:text-sm font-bold text-white truncate">
                            {product.name}
                          </h4>
                        </div>
                      </div>

                      {/* Card Bottom Row */}
                      <div className="p-2.5 sm:p-3 flex flex-col justify-between flex-1 bg-white border-t border-stone-100">
                        <div>
                          <span className="text-[10px] text-stone-500 font-sans block truncate mb-0.5">
                            {product.collection || 'Collection'}
                          </span>
                          <h4
                            onClick={() => {
                              navigate('product-detail', product.id);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="font-serif text-xs sm:text-sm font-bold text-[#211C1D] group-hover:text-[#881337] transition-colors truncate cursor-pointer"
                          >
                            {product.name}
                          </h4>
                        </div>

                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100">
                          <div className="flex items-baseline gap-1.5 truncate">
                            <span className="text-xs sm:text-sm font-serif font-bold text-[#211C1D]">
                              Rs. {(product.salePrice || product.price).toLocaleString()}
                            </span>
                            {product.salePrice && product.salePrice < product.price && (
                              <span className="text-[10px] sm:text-xs text-stone-400 line-through">
                                Rs. {product.price.toLocaleString()}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              navigate('product-detail', product.id);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="text-[10px] sm:text-xs font-semibold text-[#B91C1C] hover:text-[#7F1D1D] uppercase tracking-wider flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <span>Inspect</span>
                            <ArrowRight className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Re-quiz Banner */}
              <div className="mt-8 p-4 sm:p-6 rounded-2xl bg-[#FCFAF7] border border-stone-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white border border-[#C9AA72]/40 flex items-center justify-center shrink-0 text-[#881337]">
                    <Sparkles className="w-5 h-5 text-[#C9AA72]" />
                  </div>
                  <div>
                    <h5 className="font-serif text-sm sm:text-base font-bold text-[#211C1D]">
                      Looking for a different occasion or season?
                    </h5>
                    <p className="text-xs text-stone-500 font-sans">
                      You can retake the quiz anytime to explore our western lines, luxury festive edit, or summer pret.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="px-5 py-2.5 bg-white hover:bg-stone-100 text-[#211C1D] border border-stone-300 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Update Style Preferences</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
