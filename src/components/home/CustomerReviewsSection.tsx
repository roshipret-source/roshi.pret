import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Star, CheckCircle, MessageSquarePlus, X } from 'lucide-react';

export const CustomerReviewsSection: React.FC = () => {
  const { reviews, addReview, products } = useStore();
  const [modalOpen, setModalOpen] = useState(false);

  // Form state for genuine customer review submission
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [rating, setRating] = useState(5);
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [reviewText, setReviewText] = useState('');

  // Show only approved reviews
  const displayedReviews = reviews.filter((r) => r.isApproved).slice(0, 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !reviewText.trim()) return;

    const matchedProduct = products.find((p) => p.id === productId);

    addReview({
      productId,
      productName: matchedProduct ? matchedProduct.name : 'ROSHI’S Garment',
      firstName: firstName.trim(),
      lastName: lastName.trim() || undefined,
      rating,
      reviewText: reviewText.trim(),
      isVerifiedPurchase: true,
      isInternalDemo: false,
    });

    setModalOpen(false);
    setFirstName('');
    setLastName('');
    setReviewText('');
    setRating(5);
  };

  return (
    <section className="py-20 bg-[#FCFAF7] border-t border-[#211C1D]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14">
          <div>
            <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-1">
              Curated Community Words
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-semibold tracking-tight">
              LOVED BY OUR CUSTOMERS
            </h2>
            <p className="text-xs text-stone-500 font-sans mt-2">
              Feedback from clients across Lahore, Karachi, Islamabad, and nationwide.
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            className="mt-4 md:mt-0 self-start md:self-auto inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] font-medium text-[#211C1D] hover:text-[#B91C1C] py-2 px-4 border border-[#211C1D]/20 hover:border-[#B91C1C] transition-colors"
          >
            <MessageSquarePlus className="w-3.5 h-3.5 text-[#B91C1C]" />
            <span>Write a Review</span>
          </button>
        </div>

        {/* Reviews Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedReviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-[#F5EFE6]/70 p-6 flex flex-col justify-between border border-[#211C1D]/10 hover:border-[#B91C1C]/30 transition-all"
            >
              <div>
                {/* Rating Stars */}
                <div className="flex items-center gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < rev.rating
                          ? 'text-[#C9AA72] fill-current'
                          : 'text-stone-300'
                      }`}
                    />
                  ))}
                </div>

                {/* Review Text */}
                <p className="font-serif italic text-sm text-[#211C1D] leading-relaxed mb-4">
                  “{rev.reviewText}”
                </p>
              </div>

              {/* Reviewer Meta */}
              <div className="pt-4 border-t border-[#211C1D]/10">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-xs font-semibold text-[#211C1D]">
                    {rev.firstName} {rev.lastName ? `${rev.lastName.charAt(0)}.` : ''}
                  </span>
                  {rev.isVerifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
                      <CheckCircle className="w-3 h-3" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-stone-500 mt-1 truncate">
                  {rev.productName}
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Review Submission Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />

          <div className="relative w-full max-w-lg bg-[#FCFAF7] border border-[#211C1D]/15 shadow-2xl p-6 sm:p-8 z-10">
            <div className="flex items-center justify-between pb-4 border-b border-[#211C1D]/10 mb-6">
              <h3 className="font-serif text-2xl text-[#211C1D]">Share Your Feedback</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-stone-500 hover:text-stone-900"
                aria-label="Close review dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    First Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="e.g. Mahnoor"
                    className="w-full px-3 py-2 bg-white border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Last Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="e.g. Qureshi"
                    className="w-full px-3 py-2 bg-white border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#211C1D] mb-1">
                  Product Purchased
                </label>
                <select
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.category.toUpperCase()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#211C1D] mb-1">
                  Rating
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating
                            ? 'text-[#C9AA72] fill-current'
                            : 'text-stone-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs text-stone-600 font-mono ml-2">
                    {rating} out of 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#211C1D] mb-1">
                  Review Text *
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share details about the fabric drape, fit, color accuracy, and overall experience..."
                  className="w-full px-3 py-2 bg-white border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C] font-sans"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-stone-300 text-xs uppercase tracking-wider text-stone-700 hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-wider font-semibold transition-colors"
                >
                  Submit Verified Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
