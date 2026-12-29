/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { ToastContainer } from './components/common/ToastContainer';
import { QuickViewModal } from './components/common/QuickViewModal';
import { SizeGuideModal } from './components/common/SizeGuideModal';
import { WhatsAppButton } from './components/common/WhatsAppButton';
import { SimulatedEmailModal } from './components/common/SimulatedEmailModal';
import { TimedNewsletterModal } from './components/common/TimedNewsletterModal';
import { ProductCompareBar } from './components/common/ProductCompareBar';
import { ProductCompareModal } from './components/common/ProductCompareModal';
import { LiveSupportChatWidget } from './components/common/LiveSupportChatWidget';
import { BackToTopButton } from './components/common/BackToTopButton';
import { ExitConfirmationGuard } from './components/common/ExitConfirmationGuard';
import { BrandSplashScreen } from './components/common/BrandSplashScreen';

// Home Sections
import { HomepageTopBanner } from './components/home/HomepageTopBanner';
import { ShopByCategorySection } from './components/home/ShopByCategorySection';
import { HerbalEssenceSection } from './components/home/HerbalEssenceSection';
import { FeaturedNewArrivals } from './components/home/FeaturedNewArrivals';
import { CollectionsSection } from './components/home/CollectionsSection';
import { BestsellersSection } from './components/home/BestsellersSection';
import { WhyRoshisSection } from './components/home/WhyRoshisSection';
import { CustomerReviewsSection } from './components/home/CustomerReviewsSection';
import { InstagramSection } from './components/home/InstagramSection';
import { NewsletterSection } from './components/home/NewsletterSection';

// Views
import { ShopView } from './components/shop/ShopView';
import { ProductDetailView } from './components/product/ProductDetailView';
import { CartView } from './components/cart/CartView';
import { CheckoutView } from './components/checkout/CheckoutView';
import { OrderSuccessView } from './components/checkout/OrderSuccessView';
import { CustomerAccountView } from './components/account/CustomerAccountView';
import { WishlistView } from './components/account/WishlistView';
import { OrderTrackingView } from './components/tracking/OrderTrackingView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { AdminSetupView } from './components/admin/AdminSetupView';
import { AdminAuthProvider, useAdminAuth } from './context/AdminAuthContext';
import { AboutView } from './components/static/AboutView';
import { ContactView } from './components/static/ContactView';
import { PolicyFaqView } from './components/static/PolicyFaqView';
import { ExploreOurCollectionView } from './components/collections/ExploreOurCollectionView';
import { NewArrivalsView } from './components/new-arrivals/NewArrivalsView';
import { BestsellersView } from './components/bestsellers/BestsellersView';
import { SaleView } from './components/sale/SaleView';

function AppContent() {
  const { activeView, activeSimulatedEmail, setActiveSimulatedEmail, navigate } = useStore();
  const { isAdminAuthenticated, isAuthLoading, isSetupCompleted } = useAdminAuth();

  const isDistractionFree = activeView === 'checkout' || activeView === 'admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#FCFAF7] text-[#211C1D] overflow-x-clip">
      {/* Universal Top Navigation */}
      {!isDistractionFree && <Navbar />}

      {/* Main Page Routing */}
      <main className="flex-1 overflow-x-clip">
        {activeView === 'home' && (
          <>
            {/* Admin-Controlled Homepage Top Promotional Banner / Full-Screen Mobile Ad Slider */}
            <HomepageTopBanner />
            <ShopByCategorySection />
            <FeaturedNewArrivals />
            <CollectionsSection />
            <BestsellersSection />
            <HerbalEssenceSection />
            <WhyRoshisSection />
            <InstagramSection />
            <CustomerReviewsSection />
            <NewsletterSection />
          </>
        )}

        {activeView === 'shop' && <ShopView />}
        {activeView === 'women' && <ShopView forcedCategory="women" />}
        {activeView === 'western-wear' && <ShopView forcedCategory="western-wear" />}
        {activeView === 'men' && <ShopView forcedCategory="men" />}
        {activeView === 'kids' && <ShopView forcedCategory="kids" />}
        {activeView === 'herbal-oil' && <ShopView forcedCategory="herbal-oil" />}
        {activeView === 'accessories' && <ShopView forcedCategory="accessories" />}
        {activeView === 'sale' && <SaleView />}
        
        {activeView === 'collections' && <ExploreOurCollectionView />}
        {activeView === 'new-arrivals' && <NewArrivalsView />}
        {activeView === 'bestsellers' && <BestsellersView />}

        {activeView === 'product-detail' && <ProductDetailView />}
        {activeView === 'cart' && <CartView />}
        {activeView === 'checkout' && <CheckoutView />}
        {activeView === 'order-success' && <OrderSuccessView />}
        {activeView === 'account' && <CustomerAccountView />}
        {activeView === 'order-tracking' && <OrderTrackingView />}
        {activeView === 'wishlist' && <WishlistView />}
        {activeView === 'admin' && (
          isAuthLoading ? (
            <div className="min-h-screen bg-[#141011] flex flex-col items-center justify-center p-6 text-stone-300">
              <div className="w-10 h-10 border-2 border-[#C9AA72] border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-xs uppercase tracking-widest text-[#C9AA72] font-semibold">
                Verifying Security Credentials...
              </p>
            </div>
          ) : !isSetupCompleted ? (
            <AdminSetupView />
          ) : isAdminAuthenticated ? (
            <AdminDashboardView />
          ) : (
            <AdminLoginView />
          )
        )}
        {activeView === 'about' && <AboutView />}
        {activeView === 'contact' && <ContactView />}
        {(activeView === 'shipping-policy' ||
          activeView === 'return-policy' ||
          activeView === 'faq' ||
          activeView === 'privacy-policy' ||
          activeView === 'terms') && <PolicyFaqView page={activeView} />}
      </main>

      {/* Universal Footer */}
      {!isDistractionFree && <Footer />}

      {/* Mobile & Desktop Floating Back to Top Arrow */}
      {!isDistractionFree && <BackToTopButton />}

      {/* Global Permanent Fixed WhatsApp Floating Button (All routes & scroll positions) */}
      <WhatsAppButton />

      {/* Live Customer Support AI Chat Widget */}
      <LiveSupportChatWidget />

      {/* Modals & Overlays */}
      <QuickViewModal />
      <SizeGuideModal />
      <ToastContainer />
      <TimedNewsletterModal />
      <ProductCompareBar />
      <ProductCompareModal />
      <SimulatedEmailModal
        isOpen={Boolean(activeSimulatedEmail)}
        email={activeSimulatedEmail}
        onClose={() => setActiveSimulatedEmail(null)}
        onTrackOrder={(orderId) => navigate('order-tracking', orderId)}
      />
      <ExitConfirmationGuard />
      <BrandSplashScreen />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AdminAuthProvider>
        <AppContent />
      </AdminAuthProvider>
    </StoreProvider>
  );
}
