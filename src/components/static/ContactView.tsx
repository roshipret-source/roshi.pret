import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { Phone, Mail, MapPin, MessageSquare, Send, CheckCircle2, Instagram, Facebook, Youtube } from 'lucide-react';
import { formatSocialUrl, PinterestIcon, TikTokIcon } from '../../utils/social';

export const ContactView: React.FC = () => {
  const { storeSettings, showToast } = useStore();

  const instagramUrl = formatSocialUrl('instagram', storeSettings.socialLinks?.instagram);
  const facebookUrl = formatSocialUrl('facebook', storeSettings.socialLinks?.facebook);
  const tiktokUrl = formatSocialUrl('tiktok', storeSettings.socialLinks?.tiktok);
  const pinterestUrl = formatSocialUrl('pinterest', storeSettings.socialLinks?.pinterest);
  const youtubeUrl = formatSocialUrl('youtube', storeSettings.socialLinks?.youtube);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Order & Delivery Inquiry',
    message: '',
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    showToast('Your message has been received by our concierge.');
    setTimeout(() => {
      setSubmitted(false);
      setForm({ name: '', phone: '', email: '', subject: 'Order & Delivery Inquiry', message: '' });
    }, 5000);
  };

  return (
    <div className="bg-[#FCFAF7] min-h-screen pb-24">
      {/* Banner */}
      <div className="py-16 sm:py-20 bg-[#F5EFE6] border-b border-[#211C1D]/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <span className="text-xs uppercase tracking-[0.25em] text-[#B91C1C] font-semibold block mb-2">
            We Are Here For You
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#211C1D] font-medium tracking-tight mb-3">
            ROSHI’S CUSTOMER CONCIERGE
          </h1>
          <p className="font-sans text-xs sm:text-sm text-stone-600 max-w-lg mx-auto leading-relaxed">
            Need styling advice, size assistance, or order tracking updates? Reach out to our dedicated client assistance team.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Contact Details Left (5 columns) */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <h2 className="font-serif text-2xl text-[#211C1D] font-medium mb-6">
                Get In Touch
              </h2>

              <div className="space-y-6 text-xs text-stone-700">
                <div className="flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-[#F5EFE6] border border-[#C9AA72] flex items-center justify-center shrink-0 text-[#B91C1C]">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block text-[#211C1D] text-sm">Customer Helpline</strong>
                    <span className="font-mono text-stone-600 block mt-0.5">{storeSettings.contactPhone}</span>
                    <span className="text-[11px] text-stone-400">Monday to Saturday: 10:00 AM – 8:00 PM PKT</span>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-[#F5EFE6] border border-[#C9AA72] flex items-center justify-center shrink-0 text-[#B91C1C]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block text-[#211C1D] text-sm">Email Concierge</strong>
                    <span className="text-stone-600 block mt-0.5">{storeSettings.contactEmail}</span>
                    <span className="text-[11px] text-stone-400">Response within 2-4 business hours</span>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-9 h-9 rounded-full bg-[#F5EFE6] border border-[#C9AA72] flex items-center justify-center shrink-0 text-[#B91C1C]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <strong className="block text-[#211C1D] text-sm">Flagship Boutique & Atelier</strong>
                    <span className="text-stone-600 block mt-0.5">{storeSettings.storeAddress}</span>
                    <span className="text-[11px] text-stone-400">Valet parking available</span>
                  </div>
                </div>
              </div>

              {/* Official Social Media Channels */}
              <div className="mt-6 pt-5 border-t border-stone-200">
                <span className="text-xs uppercase tracking-wider font-semibold text-[#211C1D] block mb-2.5">
                  Official Social Channels
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C] text-[#211C1D] hover:text-[#B91C1C] text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S Instagram (roshi.pret)"
                    title="Instagram: roshi.pret"
                  >
                    <Instagram className="w-3.5 h-3.5 text-[#E1306C]" />
                    <span className="truncate">roshi.pret</span>
                  </a>
                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C] text-[#211C1D] hover:text-[#B91C1C] text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S Facebook"
                    title="Official ROSHI'S Facebook"
                  >
                    <Facebook className="w-3.5 h-3.5 text-[#1877F2]" />
                    <span className="truncate">Facebook</span>
                  </a>
                  <a
                    href={tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C] text-[#211C1D] hover:text-[#B91C1C] text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S TikTok (roshis.pret)"
                    title="TikTok: roshis.pret"
                  >
                    <TikTokIcon className="w-3.5 h-3.5 text-black" />
                    <span className="truncate">roshis.pret</span>
                  </a>
                  <a
                    href={pinterestUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C] text-[#211C1D] hover:text-[#B91C1C] text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S Pinterest (Roshi4305)"
                    title="Pinterest: Roshi4305"
                  >
                    <PinterestIcon className="w-3.5 h-3.5 text-[#E60023]" />
                    <span className="truncate">Roshi4305</span>
                  </a>
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2 px-2 bg-white border border-stone-200 hover:border-[#B91C1C] text-[#211C1D] hover:text-[#B91C1C] text-xs font-medium rounded-lg transition-colors shadow-2xs"
                    aria-label="Official ROSHI'S YouTube (RoshisPret)"
                    title="YouTube: RoshisPret"
                  >
                    <Youtube className="w-3.5 h-3.5 text-[#FF0000]" />
                    <span className="truncate">RoshisPret</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Quick FAQs summary */}
            <div className="p-6 bg-[#F5EFE6]/60 border border-[#211C1D]/10 space-y-3">
              <h3 className="font-serif text-base font-semibold text-[#211C1D]">Quick FAQs</h3>
              <div className="text-xs text-stone-600 space-y-2">
                <p>
                  <strong>Q: How long does delivery take?</strong>
                  <br />
                  A: 2-3 working days in Lahore, Karachi & Islamabad; 3-5 days nationwide.
                </p>
                <p>
                  <strong>Q: Can I open parcel before payment?</strong>
                  <br />
                  A: Courier company rules in Pakistan require payment first, but our 7-day exchange guarantees complete peace of mind.
                </p>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form Right (7 columns) */}
          <div className="lg:col-span-7 bg-white border border-[#211C1D]/15 p-8 sm:p-10 shadow-xs">
            <h2 className="font-serif text-2xl text-[#211C1D] font-medium mb-2">
              Send Us A Message
            </h2>
            <p className="text-xs text-stone-500 mb-6 font-sans">
              Fill out the form below and our styling concierge will get back to you promptly.
            </p>

            {submitted ? (
              <div className="p-8 text-center bg-emerald-50 border border-emerald-300">
                <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto mb-3" />
                <h3 className="font-serif text-xl text-emerald-900 font-medium mb-1">
                  Message Sent Successfully
                </h3>
                <p className="text-xs text-emerald-800">
                  Thank you! An advisor will reach out via WhatsApp or phone shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#211C1D] mb-1">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g. Bilal Tariq"
                      className="w-full px-3.5 py-2.5 bg-[#FCFAF7] border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#211C1D] mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="0300 1234567"
                      className="w-full px-3.5 py-2.5 bg-[#FCFAF7] border border-stone-300 text-xs font-mono focus:outline-none focus:border-[#B91C1C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="bilal@example.com"
                    className="w-full px-3.5 py-2.5 bg-[#FCFAF7] border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Inquiry Subject
                  </label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FCFAF7] border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                  >
                    <option value="Order & Delivery Inquiry">Order & Delivery Tracking</option>
                    <option value="Size Consultation">Size & Fit Consultation</option>
                    <option value="Exchange or Return">Exchange or Return Request</option>
                    <option value="Wholesale & Corporate Gifting">Corporate & Bulk Gifting</option>
                    <option value="Other">Other Inquiry</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#211C1D] mb-1">
                    Your Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="How can we assist you today? If inquiring about an existing order, please include your Order ID."
                    className="w-full px-3.5 py-2.5 bg-[#FCFAF7] border border-stone-300 text-xs focus:outline-none focus:border-[#B91C1C]"
                  />
                </div>

                <button
                  type="submit"
                  className="py-3 px-8 bg-[#B91C1C] hover:bg-[#7F1D1D] text-white text-xs uppercase tracking-[0.18em] font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-[#C9AA72]" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
