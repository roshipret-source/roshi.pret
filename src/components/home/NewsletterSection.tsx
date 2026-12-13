import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Mail, Check } from 'lucide-react';

export const NewsletterSection: React.FC = () => {
  const { subscribeNewsletter } = useStore();
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    const res = subscribeNewsletter(email);
    if (res.success) {
      setIsSubmitted(true);
      setEmail('');
      setTimeout(() => setIsSubmitted(false), 6000);
    }
  };

  return (
    <section className="py-20 bg-[#F5EFE6] border-t border-[#211C1D]/10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
        
        <div className="w-10 h-10 rounded-full border border-[#C9AA72] flex items-center justify-center mx-auto mb-4 bg-white text-[#B91C1C]">
          <Mail className="w-4 h-4" />
        </div>

        <h2 className="font-serif text-3xl sm:text-4xl text-[#211C1D] font-medium tracking-tight mb-3">
          STAY IN STYLE
        </h2>

        <p className="font-sans text-xs sm:text-sm text-stone-600 max-w-md mx-auto mb-8 leading-relaxed">
          Be the first to discover new arrivals, exclusive offers and seasonal edits from ROSHI’S.
        </p>

        {isSubmitted ? (
          <div className="p-4 bg-white border border-[#C9AA72]/40 inline-flex items-center gap-2 text-xs text-[#B91C1C] font-medium">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Thank you for subscribing. A welcome preview has been sent to your inbox.</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center max-w-md mx-auto gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full px-4 py-3 bg-white border border-[#211C1D]/20 text-xs sm:text-sm text-[#211C1D] placeholder:text-stone-400 focus:outline-none focus:border-[#B91C1C]"
            />
            <button
              type="submit"
              className="w-full sm:w-auto shrink-0 px-8 py-3 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.18em] font-semibold transition-colors duration-200"
            >
              Subscribe
            </button>
          </form>
        )}

        <p className="text-[11px] text-stone-500 mt-4">
          By subscribing you agree with our Privacy Policy. Unsubscribe anytime with 1-click.
        </p>

      </div>
    </section>
  );
};
