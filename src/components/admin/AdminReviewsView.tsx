import React from 'react';
import { Star, Check, EyeOff, Trash2, MessageSquare } from 'lucide-react';
import { Review } from '../../types';

interface AdminReviewsViewProps {
  reviews: Review[];
  onToggleApproval: (reviewId: string, approved: boolean) => void;
  onDeleteReview: (review: Review) => void;
}

export const AdminReviewsView: React.FC<AdminReviewsViewProps> = ({
  reviews,
  onToggleApproval,
  onDeleteReview,
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <h2 className="font-serif text-2xl font-bold text-stone-900">
          Customer Reviews
        </h2>
        <p className="text-xs sm:text-sm text-stone-500 font-sans">
          Approve or hide customer reviews before they appear publicly on product pages
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-stone-500">
          <MessageSquare className="w-12 h-12 text-stone-300 mx-auto mb-2" />
          <p className="text-sm font-medium">No reviews submitted yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((r) => (
            <div
              key={r.id}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                r.isApproved
                  ? 'bg-white border-stone-200 shadow-2xs hover:shadow-md'
                  : 'bg-amber-50/40 border-amber-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= r.rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      r.isApproved
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {r.isApproved ? 'Visible on Store' : 'Hidden / Pending'}
                  </span>
                </div>

                <h4 className="font-serif font-bold text-stone-900 text-sm mb-1">
                  Product: {r.productName}
                </h4>

                <p className="text-xs text-stone-600 font-sans leading-relaxed mb-3">
                  "{r.reviewText}"
                </p>

                <p className="text-[11px] text-stone-400">
                  By {r.firstName} {r.lastName || ''} · {r.date}
                </p>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between mt-3">
                <button
                  onClick={() => onToggleApproval(r.id, !r.isApproved)}
                  className={`py-1.5 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    r.isApproved
                      ? 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {r.isApproved ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide Review</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve & Show</span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => onDeleteReview(r)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete Review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
