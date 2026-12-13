import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import { Order, OrderItem, Review } from '../../types';
import {
  Star,
  X,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  RotateCw,
  Heart,
  Tag,
} from 'lucide-react';

interface OrderReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
  item: OrderItem;
  existingReview?: Review | null;
}

export const OrderReviewModal: React.FC<OrderReviewModalProps> = ({
  isOpen,
  onClose,
  order,
  item,
  existingReview,
}) => {
  const { addReview, showToast } = useStore();

  const [rating, setRating] = useState<number>(existingReview?.rating || 5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>(existingReview?.reviewText || '');
  const [reviewerName, setReviewerName] = useState<string>(
    existingReview?.firstName || order.customer.fullName || 'Sana Farhan'
  );
  const [fitExperience, setFitExperience] = useState<'True to size' | 'Runs small' | 'Runs large'>('True to size');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (existingReview) {
      setRating(existingReview.rating);
      setComment(existingReview.reviewText);
      setReviewerName(existingReview.firstName);
    } else {
      setRating(5);
      setComment('');
      setReviewerName(order.customer.fullName || 'Sana Farhan');
    }
  }, [existingReview, order]);

  if (!isOpen) return null;

  const RATING_LABELS: Record<number, string> = {
    1: '1.0 — Poor Quality / Disappointed',
    2: '2.0 — Fair / Needs Improvement',
    3: '3.0 — Good Standard',
    4: '4.0 — Very Good / Highly Recommended',
    5: '5.0 — Exceptional Atelier Craftsmanship',
  };

  const QUICK_TAGS = [
    'True to Color',
    'Breathable Fabric',
    'Perfect Stitching',
    'Comfortable Fit',
    'Premium Finish',
    'Wrinkle Resistant',
  ];

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (rating === 0) {
      showToast('Please select a star rating between 1 and 5', 'error');
      return;
    }

    if (comment.trim().length < 5) {
      showToast('Please share at least a short comment (5+ characters)', 'error');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      // Append fit experience and quick tags to review comment if selected
      let finalReviewText = comment.trim();
      const extras: string[] = [];
      if (fitExperience) extras.push(`Fit: ${fitExperience}`);
      if (selectedTags.length > 0) extras.push(`Highlights: ${selectedTags.join(', ')}`);
      if (extras.length > 0) {
        finalReviewText += `\n\n[${extras.join(' · ')}]`;
      }

      addReview({
        productId: item.productId,
        productName: item.name,
        firstName: reviewerName.trim() || 'Verified Client',
        rating,
        reviewText: finalReviewText,
        isVerifiedPurchase: true,
        orderId: order.id,
      });

      setIsSubmitting(false);
      onClose();
    }, 350);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="bg-white max-w-lg w-full border border-stone-200 shadow-2xl rounded-xs p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Modal Header */}
        <div className="flex items-start justify-between pb-4 border-b border-stone-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#D97706] shrink-0">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-widest text-[#B91C1C] font-semibold">
                  Order Review
                </span>
                <span className="text-stone-300">·</span>
                <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] font-mono font-bold uppercase rounded-xs">
                  Delivered Order
                </span>
              </div>
              <h3 id="review-modal-title" className="font-serif text-xl font-semibold text-[#211C1D] mt-0.5">
                {existingReview ? 'Update Garment Review' : 'Rate & Review Garment'}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Garment Details Card */}
        <div className="p-3.5 bg-[#FCFAF7] border border-stone-200 rounded-xs mb-5 flex items-center gap-3.5">
          {item.image && (
            <img
              src={item.image}
              alt={item.name}
              className="w-14 h-16 object-cover border border-stone-200 rounded-xs bg-stone-100 shrink-0"
            />
          )}
          <div className="flex-1 min-w-0 text-xs">
            <h4 className="font-semibold text-stone-900 truncate text-sm">{item.name}</h4>
            <div className="text-[11px] text-stone-500 mt-0.5 flex flex-wrap gap-2">
              <span>Size: <strong className="text-stone-700">{item.size}</strong></span>
              <span>·</span>
              <span>Color: <strong className="text-stone-700">{item.color}</strong></span>
              <span>·</span>
              <span>Order: <strong className="font-mono text-[#211C1D]">{order.id}</strong></span>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-700 text-[10px] font-semibold mt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified Delivered Purchase</span>
            </div>
          </div>
        </div>

        {/* Review Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
          
          {/* Star Rating Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              Overall Rating <span className="text-[#B91C1C]">*</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((starVal) => {
                  const isFilled = (hoverRating || rating) >= starVal;
                  return (
                    <button
                      key={starVal}
                      type="button"
                      onMouseEnter={() => setHoverRating(starVal)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(starVal)}
                      className="p-1 transition-transform hover:scale-110 focus:outline-none cursor-pointer"
                      title={`${starVal} Star${starVal > 1 ? 's' : ''}`}
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          isFilled
                            ? 'fill-[#C9AA72] text-[#C9AA72]'
                            : 'fill-stone-100 text-stone-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-semibold text-stone-800 ml-2 font-serif">
                {RATING_LABELS[hoverRating || rating]}
              </span>
            </div>
          </div>

          {/* Fit Experience Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              Fit & Sizing Assessment
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Runs small', 'True to size', 'Runs large'] as const).map((fit) => (
                <button
                  key={fit}
                  type="button"
                  onClick={() => setFitExperience(fit)}
                  className={`py-2 px-3 border text-center text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                    fitExperience === fit
                      ? 'bg-[#211C1D] text-white border-[#211C1D]'
                      : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {fit}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Tags Pills */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              What did you love most? (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 text-[11px] rounded-xs border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                        : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Review Text */}
          <div>
            <label htmlFor="review-comment" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              Your Review & Comments <span className="text-[#B91C1C]">*</span>
            </label>
            <textarea
              id="review-comment"
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Describe the fabric quality, stitching, drapes, hand-finishing, and overall feel of the garment..."
              className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xs text-xs text-stone-900 focus:bg-white focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C] transition-all placeholder:text-stone-400 font-sans leading-relaxed"
            />
            <span className="text-[10px] text-stone-400 block mt-1">
              Minimum 5 characters. Your review will help fellow patrons select their sizes.
            </span>
          </div>

          {/* Reviewer Name */}
          <div>
            <label htmlFor="reviewer-name" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              id="reviewer-name"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className="w-full p-2.5 bg-stone-50 border border-stone-300 rounded-xs text-xs text-stone-900 focus:bg-white focus:outline-none focus:border-[#B91C1C]"
              placeholder="Your full name"
            />
          </div>

          {/* Rewards incentive banner */}
          <div className="p-3 bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs rounded-xs flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
            <span>
              <strong>+25 Loyalty Points</strong> will be credited directly to your account upon submitting this verified review!
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-stone-700 hover:bg-stone-100 border border-stone-300 rounded-xs transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 text-xs font-semibold uppercase tracking-wider bg-[#B91C1C] hover:bg-[#7F1D1D] text-white rounded-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <RotateCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Publishing Review...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{existingReview ? 'Update Review' : 'Submit Verified Review'}</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
