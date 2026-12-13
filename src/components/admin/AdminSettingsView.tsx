import React, { useState, useEffect } from 'react';
import { Settings, Save, Check, Phone, Mail, MapPin, Truck, CreditCard, Share2, Instagram, Facebook, Youtube, Sparkles, RefreshCw, Image as ImageIcon } from 'lucide-react';
import { StoreSettings } from '../../types';
import { PinterestIcon, TikTokIcon, formatSocialUrl } from '../../utils/social';
import { CategoryImageUploader } from './CategoryImageUploader';
import { BrandLogo } from '../common/BrandLogo';

interface AdminSettingsViewProps {
  settings: StoreSettings;
  onUpdateSettings: (settings: Partial<StoreSettings>) => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const [customBrandLogoUrl, setCustomBrandLogoUrl] = useState(settings.customBrandLogoUrl || '');
  const [brandTagline, setBrandTagline] = useState(settings.brandTagline || 'READY TO WEAR');
  const [customBrandLogoHeight, setCustomBrandLogoHeight] = useState<number>(settings.customBrandLogoHeight || 44);

  // Sync state if settings change externally
  useEffect(() => {
    setCustomBrandLogoUrl(settings.customBrandLogoUrl || '');
    setBrandTagline(settings.brandTagline || 'READY TO WEAR');
    setCustomBrandLogoHeight(settings.customBrandLogoHeight || 44);
  }, [settings.customBrandLogoUrl, settings.brandTagline, settings.customBrandLogoHeight]);
  const [contactPhone, setContactPhone] = useState(settings.contactPhone || '03087779147');
  const [contactEmail, setContactEmail] = useState(settings.contactEmail || 'concierge@roshis.com');
  const [storeAddress, setStoreAddress] = useState(
    settings.storeAddress || 'Roshi’s Flagship Atelier, M.M. Alam Road, Gulberg III, Lahore, Pakistan'
  );
  const [standardShippingFee, setStandardShippingFee] = useState<number | ''>(
    settings.standardShippingFee ?? 250
  );
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number | ''>(
    settings.freeShippingThreshold ?? 5000
  );

  const [allowCashOnDelivery, setAllowCashOnDelivery] = useState(
    settings.allowCashOnDelivery ?? true
  );
  const [allowBankTransfer, setAllowBankTransfer] = useState(
    settings.allowBankTransfer ?? true
  );
  const [allowOnlineCard, setAllowOnlineCard] = useState(
    settings.allowOnlineCard ?? true
  );

  // Social Media Accounts (Managed from central configuration)
  const [instagram, setInstagram] = useState(
    settings.socialLinks?.instagram || 'https://www.instagram.com/roshi.pret'
  );
  const [facebook, setFacebook] = useState(
    settings.socialLinks?.facebook ||
      'https://www.facebook.com/photo?fbid=122098564743505129&set=a.122098564899505129'
  );
  const [tiktok, setTiktok] = useState(
    settings.socialLinks?.tiktok || 'https://www.tiktok.com/@roshis.pret'
  );
  const [pinterest, setPinterest] = useState(
    settings.socialLinks?.pinterest || 'https://www.pinterest.com/Roshi4305'
  );
  const [youtube, setYoutube] = useState(
    settings.socialLinks?.youtube || 'https://www.youtube.com/@RoshisPret'
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      customBrandLogoUrl: customBrandLogoUrl.trim() || undefined,
      brandTagline: brandTagline.trim() || undefined,
      customBrandLogoHeight: Number(customBrandLogoHeight) || 44,
      contactPhone: contactPhone.trim(),
      whatsappNumber: contactPhone.trim(),
      contactEmail: contactEmail.trim(),
      storeAddress: storeAddress.trim(),
      standardShippingFee: Number(standardShippingFee) || 0,
      freeShippingThreshold: Number(freeShippingThreshold) || 0,
      allowCashOnDelivery,
      allowBankTransfer,
      allowOnlineCard,
      socialLinks: {
        ...(settings.socialLinks || {}),
        instagram: instagram.trim(),
        facebook: facebook.trim(),
        tiktok: tiktok.trim(),
        pinterest: pinterest.trim(),
        youtube: youtube.trim(),
      },
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
        <div>
          <h2 className="font-serif text-2xl font-bold text-stone-900">
            Website & Store Settings
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-sans">
            Update your brand logo, business phone, WhatsApp helpline, delivery fees, and payment options
          </p>
        </div>

        <button
          type="submit"
          className="py-3 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Settings</span>
        </button>
      </div>

      {/* 1. Brand Logo & Visual Identity Card */}
      <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-100 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#C9AA72]" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-stone-900">
                Official Brand Logo & Header Visuals
              </h3>
              <p className="text-xs text-stone-500">
                Upload your brand logo from your device (PNG, JPG, SVG, WebP) with permanent server storage
              </p>
            </div>
          </div>
          {customBrandLogoUrl && (
            <button
              type="button"
              onClick={() => setCustomBrandLogoUrl('')}
              className="text-xs text-rose-600 hover:text-rose-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer py-1 px-2.5 rounded-lg hover:bg-rose-50 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset to ROSHI’S Monogram</span>
            </button>
          )}
        </div>

        {/* Live Previews */}
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-2">
            Live Header & Footer Preview
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#FCFAF7] border border-stone-200 rounded-xl p-4 flex flex-col items-center justify-center min-h-[95px] text-center shadow-2xs">
              <span className="text-[9px] uppercase font-bold text-stone-400 tracking-wider mb-2">
                Light Header Preview
              </span>
              <BrandLogo
                variant="horizontal"
                size="sm"
                theme="light"
                customLogoUrl={customBrandLogoUrl}
                tagline={brandTagline}
              />
            </div>
            <div className="bg-[#211C1D] border border-stone-800 rounded-xl p-4 flex flex-col items-center justify-center min-h-[95px] text-center shadow-2xs">
              <span className="text-[9px] uppercase font-bold text-stone-500 tracking-wider mb-2">
                Dark Footer Preview
              </span>
              <BrandLogo
                variant="horizontal"
                size="sm"
                theme="dark"
                customLogoUrl={customBrandLogoUrl}
                tagline={brandTagline}
              />
            </div>
          </div>
        </div>

        {/* Device Media Uploader with permanent server storage */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-stone-700">
            Upload Brand Logo from Device
          </label>
          <CategoryImageUploader
            label="Brand Logo File"
            subLabel="Click 'Upload from Device' to select PNG (transparent background supported), JPG, SVG or WEBP"
            imageUrl={customBrandLogoUrl}
            onChange={(url) => setCustomBrandLogoUrl(url)}
            aspectRatio="aspect-[3/1]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-stone-700">
              Brand Tagline (Shown below logo)
            </label>
            <input
              type="text"
              value={brandTagline}
              onChange={(e) => setBrandTagline(e.target.value)}
              placeholder="READY TO WEAR"
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-stone-700">
              Direct Image URL (Alternative)
            </label>
            <input
              type="url"
              value={customBrandLogoUrl}
              onChange={(e) => setCustomBrandLogoUrl(e.target.value)}
              placeholder="https://.../brand-logo.png"
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Contact Info */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
          <h3 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#B91C1C]" />
            <span>Contact & Helpline</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              WhatsApp / Helpline Phone Number
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Customer Support Email
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Store Physical Address
            </label>
            <textarea
              rows={2}
              value={storeAddress}
              onChange={(e) => setStoreAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Shipping & Delivery Fees */}
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
          <h3 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-600" />
            <span>Delivery & Shipping Fees</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Standard Nationwide Delivery Fee (PKR)
            </label>
            <input
              type="number"
              value={standardShippingFee}
              onChange={(e) => setStandardShippingFee(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Free Delivery for Orders Above (PKR)
            </label>
            <input
              type="number"
              value={freeShippingThreshold}
              onChange={(e) => setFreeShippingThreshold(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-sm font-mono"
            />
          </div>
        </div>

        {/* Official Social Media Accounts (Central Configuration) */}
        <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div>
              <h3 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
                <Share2 className="w-5 h-5 text-[#B91C1C]" />
                <span>Official Social Media Accounts</span>
              </h3>
              <p className="text-xs text-stone-500 font-sans mt-0.5">
                Central configuration for ROSHI’S official social media profiles. Any changes made here immediately sync across the website footer, header, and homepage sections.
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 shrink-0 self-start sm:self-auto">
              Syncs Everywhere
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Instagram */}
            <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <Instagram className="w-4 h-4 text-[#E1306C]" />
                  <span>Instagram Account</span>
                </label>
                <a
                  href={formatSocialUrl('instagram', instagram)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#B91C1C] hover:underline font-mono"
                >
                  Test Link ↗
                </a>
              </div>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="https://www.instagram.com/roshi.pret"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                required
              />
              <p className="text-[10px] text-stone-500">
                Official Account: <strong className="text-stone-700">roshi.pret</strong>
              </p>
            </div>

            {/* Facebook */}
            <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <Facebook className="w-4 h-4 text-[#1877F2]" />
                  <span>Facebook Page</span>
                </label>
                <a
                  href={formatSocialUrl('facebook', facebook)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#B91C1C] hover:underline font-mono"
                >
                  Test Link ↗
                </a>
              </div>
              <input
                type="text"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
                placeholder="https://www.facebook.com/photo?fbid=122098564743505129&set=a.122098564899505129"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                required
              />
              <p className="text-[10px] text-stone-500">
                Official Page: <strong className="text-stone-700 break-all text-[9.5px]">https://www.facebook.com/photo?fbid=122098564743505129&set=a.122098564899505129</strong>
              </p>
            </div>

            {/* TikTok */}
            <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <TikTokIcon className="w-4 h-4 text-black" />
                  <span>TikTok Account</span>
                </label>
                <a
                  href={formatSocialUrl('tiktok', tiktok)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#B91C1C] hover:underline font-mono"
                >
                  Test Link ↗
                </a>
              </div>
              <input
                type="text"
                value={tiktok}
                onChange={(e) => setTiktok(e.target.value)}
                placeholder="https://www.tiktok.com/@roshis.pret"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                required
              />
              <p className="text-[10px] text-stone-500">
                Official Account: <strong className="text-stone-700">roshis.pret</strong>
              </p>
            </div>

            {/* Pinterest */}
            <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <PinterestIcon className="w-4 h-4 text-[#E60023]" />
                  <span>Pinterest Profile</span>
                </label>
                <a
                  href={formatSocialUrl('pinterest', pinterest)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#B91C1C] hover:underline font-mono"
                >
                  Test Link ↗
                </a>
              </div>
              <input
                type="text"
                value={pinterest}
                onChange={(e) => setPinterest(e.target.value)}
                placeholder="https://www.pinterest.com/Roshi4305"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                required
              />
              <p className="text-[10px] text-stone-500">
                Official Account: <strong className="text-stone-700">Roshi4305</strong>
              </p>
            </div>

            {/* YouTube */}
            <div className="p-4 bg-stone-50 border border-stone-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                  <Youtube className="w-4 h-4 text-[#FF0000]" />
                  <span>YouTube Channel</span>
                </label>
                <a
                  href={formatSocialUrl('youtube', youtube)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-[#B91C1C] hover:underline font-mono"
                >
                  Test Link ↗
                </a>
              </div>
              <input
                type="text"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
                placeholder="https://www.youtube.com/@RoshisPret"
                className="w-full px-3 py-2 bg-white border border-stone-300 rounded-lg text-xs font-mono"
                required
              />
              <p className="text-[10px] text-stone-500">
                Official Channel: <strong className="text-stone-700">RoshisPret</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="md:col-span-2 bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs space-y-4">
          <h3 className="font-serif font-bold text-lg text-stone-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-purple-600" />
            <span>Allowed Payment Methods</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center gap-3 p-4 bg-stone-50 border border-stone-200 rounded-xl cursor-pointer hover:bg-stone-100 transition-colors">
              <input
                type="checkbox"
                checked={allowCashOnDelivery}
                onChange={(e) => setAllowCashOnDelivery(e.target.checked)}
                className="w-4 h-4 text-[#B91C1C] rounded"
              />
              <div>
                <span className="font-bold text-sm text-stone-900 block">
                  Cash on Delivery (COD)
                </span>
                <span className="text-xs text-stone-500">Pay cash upon parcel arrival</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-4 bg-stone-50 border border-stone-200 rounded-xl cursor-pointer hover:bg-stone-100 transition-colors">
              <input
                type="checkbox"
                checked={allowBankTransfer}
                onChange={(e) => setAllowBankTransfer(e.target.checked)}
                className="w-4 h-4 text-[#B91C1C] rounded"
              />
              <div>
                <span className="font-bold text-sm text-stone-900 block">
                  Direct Bank Transfer
                </span>
                <span className="text-xs text-stone-500">Meezan Bank IBAN transfer</span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-4 bg-stone-50 border border-stone-200 rounded-xl cursor-pointer hover:bg-stone-100 transition-colors">
              <input
                type="checkbox"
                checked={allowOnlineCard}
                onChange={(e) => setAllowOnlineCard(e.target.checked)}
                className="w-4 h-4 text-[#B91C1C] rounded"
              />
              <div>
                <span className="font-bold text-sm text-stone-900 block">
                  Credit / Debit Card
                </span>
                <span className="text-xs text-stone-500">Visa, Mastercard online</span>
              </div>
            </label>
          </div>
        </div>
      </div>
    </form>
  );
};
