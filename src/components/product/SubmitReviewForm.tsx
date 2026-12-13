import React, { useState } from 'react';
import {
  Star,
  CheckCircle2,
  ShieldCheck,
  Send,
  X,
  Sparkles,
  AlertCircle,
  ThumbsUp,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

interface SubmitReviewFormProps {
  productId: string;
  productName: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  isModal?: boolean;
}

const RATING_DESCRIPTIONS: Record<number, string> = {
  1: 'Poor — Unsatisfactory quality or fit',
  2: 'Fair — Did not meet expectations',
  3: 'Good — Acceptable quality and appearance',
  4: 'Very Good — High quality and elegant fit',
  5: 'Exceptional — Masterpiece craftsmanship & perfect fit',
};

export const SubmitReviewForm: React.FC<SubmitReviewFormProps> = ({
  productId,
  productName,
  onSuccess,
  onCancel,
  isModal = false,
}) => {
  const { addReview, showToast } = useStore();

  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [orderId, setOrderId] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [fit, setFit] = useState<'True to Size' | 'Runs Small' | 'Runs Large' | ''>('True to Size');
  const [isVerified, setIsVerified] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const activeRating = hoverRating || rating;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (rating === 0) {
      setErrorMessage('Please select a star rating between 1 and 5.');
      return;
    }

    if (!name.trim()) {
      setErrorMessage('Please provide your name.');
      return;
    }

    if (!reviewText.trim()) {
      setErrorMessage('Please write your review feedback.');
      return;
    }

    if (reviewText.trim().length < 10) {
      setErrorMessage('Please write at least 10 characters for your review.');
      return;
    }

    setIsSubmitting(true);

    try {
      const nameParts = name.trim().split(' ');
      const firstName = nameParts[0] || 'Customer';
      const lastName = nameParts.slice(1).join(' ') || (city ? `(${city})` : '');

      const formattedReviewText = fit
        ? `${reviewText.trim()} [Fit: ${fit}]`
        : reviewText.trim();

      addReview({
        productId,
        productName,
        firstName,
        lastName,
        rating,
        reviewText: formattedReviewText,
        isVerifiedPurchase: isVerified,
        orderId: orderId.trim() || undefined,
      });

      setIsSubmitting(false);
      setIsSuccess(true);

      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        }
      }, 1500);
    } catch (err) {
      console.error('Failed to submit review:', err);
      setIsSubmitting(false);
      setErrorMessage('An unexpected error occurred while submitting. Please try again.');
    }
  };

  if (isSuccess) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-8 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto shadow-md">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h4 className="font-serif text-2xl font-bold text-emerald-950">
          Thank You for Your Review!
        </h4>
        <p className="text-sm text-emerald-800 max-w-md mx-auto leading-relaxed font-sans">
          Your feedback for <strong className="font-semibold text-emerald-950">{productName}</strong> has been published.
          {isVerified && ' +25 Loyalty points have been credited to your account!'}
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden ${isModal ? '' : 'p-6 sm:p-8'}`}>
      {/* Form Header */}
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-100">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-900 border border-amber-200 rounded-full text-xs font-bold tracking-wide uppercase mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Verified Customer Feedback</span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
            Write a Review
          </h3>
          <p className="text-xs sm:text-sm text-stone-500 font-sans mt-0.5">
            Share your thoughts on <strong className="text-stone-800">{productName}</strong>
          </p>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="pt-6 space-y-6">
        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-800 font-semibold animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. Rating Selector (5-Star Hover & Click) */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
            Overall Rating *
          </label>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((starValue) => {
                const isFilled = starValue <= activeRating;
                return (
                  <button
                    key={starValue}
                    type="button"
                    onClick={() => setRating(starValue)}
                    onMouseEnter={() => setHoverRating(starValue)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 text-stone-300 hover:scale-110 active:scale-95 transition-all focus:outline-none"
                    title={`${starValue} Stars`}
                  >
                    <Star
                      className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                        isFilled
                          ? 'text-[#C9AA72] fill-[#C9AA72]'
                          : 'text-stone-200 hover:text-[#C9AA72]/40'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <span className="font-serif font-bold text-lg text-stone-800 ml-2">
              {activeRating} / 5
            </span>
          </div>
          <p className="text-xs text-stone-500 font-sans mt-1.5 italic">
            {RATING_DESCRIPTIONS[activeRating] || 'Click to select your rating'}
          </p>
        </div>

        {/* 2. Customer Name & Location */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Your Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Ayesha Malik"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:border-[#B91C1C] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              City / Location <span className="text-stone-400 font-normal lowercase">(optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Lahore, Karachi, Islamabad"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm text-stone-900 focus:outline-none focus:border-[#B91C1C] focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* 3. Fit Rating Chips */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-2">
            Garment Fit & Sizing Feedback
          </label>
          <div className="flex flex-wrap gap-2">
            {(['Runs Small', 'True to Size', 'Runs Large'] as const).map((fitOption) => (
              <button
                key={fitOption}
                type="button"
                onClick={() => setFit(fit === fitOption ? '' : fitOption)}
                className={`py-2 px-4 rounded-xl text-xs font-semibold border transition-all ${
                  fit === fitOption
                    ? 'bg-stone-900 text-white border-stone-900 shadow-2xs'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-stone-300'
                }`}
              >
                {fitOption}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Text Review Area */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
            Your Review *
          </label>
          <textarea
            rows={4}
            required
            placeholder="Tell us what you loved about the fabric, stitching precision, color vibrancy, or occasion styling..."
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-2xl text-sm text-stone-900 focus:outline-none focus:border-[#B91C1C] focus:bg-white transition-colors leading-relaxed resize-y"
          />
          <div className="flex justify-between items-center text-[11px] text-stone-400 mt-1">
            <span>Minimum 10 characters</span>
            <span>{reviewText.length} characters</span>
          </div>
        </div>

        {/* 5. Verified Purchase Checkbox & Optional Order # */}
        <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isVerified}
              onChange={(e) => setIsVerified(e.target.checked)}
              className="mt-0.5 rounded text-[#B91C1C] focus:ring-[#B91C1C]"
            />
            <div>
              <div className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Verified ROSHI'S Customer</span>
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5 font-sans">
                I purchased this product from ROSHI'S online boutique or concierge WhatsApp.
              </p>
            </div>
          </label>

          {isVerified && (
            <div className="pt-2 border-t border-stone-200/60">
              <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                Order Tracking # <span className="text-stone-400 font-normal">(optional, for instant verification)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. ORD-9821 or RSH-PK-782910"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-stone-200 rounded-lg text-xs text-stone-900 font-mono focus:outline-none focus:border-[#B91C1C]"
              />
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="py-3 px-5 rounded-xl text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="py-3 px-7 bg-[#B91C1C] hover:bg-[#991B1B] active:scale-98 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Publishing Review...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Submit Verified Review</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
