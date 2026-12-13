import React, { useState } from 'react';
import { useStore } from '../../context/StoreContext';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { Product, StoreCategory, Coupon, Review, OrderStatus } from '../../types';
import { AdminHeader } from './AdminHeader';
import { AdminSidebar, AdminTab } from './AdminSidebar';
import { DashboardHomeView } from './DashboardHomeView';
import { AdminProductsView } from './AdminProductsView';
import { CategoryAddProductView } from './CategoryAddProductView';
import { AdminOrdersView } from './AdminOrdersView';
import { AdminCustomizedOrdersView } from './AdminCustomizedOrdersView';
import { AdminCategoriesView } from './AdminCategoriesView';
import { AdminSaleManagerView } from './AdminSaleManagerView';
import { AdminSizeChartsView } from './AdminSizeChartsView';
import { AdminCollectionsView } from './AdminCollectionsView';
import { AdminHomepageEditorView } from './AdminHomepageEditorView';
import { HomepageBannerManager } from './HomepageBannerManager';
import { AdminHerbalEssenceView } from './AdminHerbalEssenceView';
import { AdminSlidesCardsManager } from './AdminSlidesCardsManager';
import { AdminInventoryView } from './AdminInventoryView';
import { AdminCustomersView } from './AdminCustomersView';
import { AdminOffersView } from './AdminOffersView';
import { AdminReviewsView } from './AdminReviewsView';
import { AdminSettingsView } from './AdminSettingsView';
import { AdminReportsView } from './AdminReportsView';
import { DeleteConfirmModal } from './DeleteConfirmModal';

const MOBILE_QUICK_TABS: { id: AdminTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'products', label: 'Products' },
  { id: 'add-product', label: '+ Add Product' },
  { id: 'orders', label: 'Orders' },
  { id: 'customized-orders', label: 'Custom Orders' },
  { id: 'categories', label: 'Categories' },
  { id: 'sale', label: 'SALE' },
  { id: 'collections', label: 'Collections' },
  { id: 'size-charts', label: 'Size Charts' },
  { id: 'homepage', label: 'Homepage' },
  { id: 'banners', label: 'Banners' },
  { id: 'herbal-essence', label: 'Herbal Essence' },
  { id: 'slides-cards', label: 'Slides & Cards' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'customers', label: 'Customers' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

export const AdminDashboardView: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    orders,
    updateOrderStatus,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    reviews,
    updateReviewApproval,
    deleteReview,
    coupons,
    addCoupon,
    toggleCouponActive,
    deleteCoupon,
    subscribers,
    storeSettings,
    updateStoreSettings,
    customizedOrders,
    adminRole,
    navigate,
    showToast,
  } = useStore();

  const { adminUser, logout } = useAdminAuth();

  const handleLogout = async () => {
    await logout();
    showToast('You have signed out. Portal locked.', 'info');
  };

  const [activeTab, setActiveTab] = useState<AdminTab>('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Universal Safe Delete Confirmation state
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    title: string;
    itemName: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    itemName: '',
    message: '',
    onConfirm: () => {},
  });

  const closeDeleteModal = () => {
    setDeleteModal((prev) => ({ ...prev, isOpen: false }));
  };

  // Safe Deletion Handlers
  const handleDeleteProductRequest = (product: Product) => {
    setDeleteModal({
      isOpen: true,
      title: 'Delete Product',
      itemName: product.name,
      message: 'Are you sure you want to delete this product from your store?',
      onConfirm: () => {
        deleteProduct(product.id);
        showToast(`Product "${product.name}" deleted.`, 'info');
        closeDeleteModal();
      },
    });
  };

  const handleDeleteCategoryRequest = (category: StoreCategory) => {
    setDeleteModal({
      isOpen: true,
      title: 'Delete Category',
      itemName: category.name,
      message: 'Are you sure you want to delete this category?',
      onConfirm: () => {
        deleteCategory(category.id);
        showToast(`Category "${category.name}" removed.`, 'info');
        closeDeleteModal();
      },
    });
  };

  const handleDeleteCouponRequest = (coupon: Coupon) => {
    setDeleteModal({
      isOpen: true,
      title: 'Delete Coupon',
      itemName: coupon.code,
      message: 'Are you sure you want to delete this discount coupon?',
      onConfirm: () => {
        deleteCoupon(coupon.code);
        showToast(`Coupon "${coupon.code}" deleted.`, 'info');
        closeDeleteModal();
      },
    });
  };

  const handleDeleteReviewRequest = (review: Review) => {
    setDeleteModal({
      isOpen: true,
      title: 'Delete Review',
      itemName: `Review by ${review.firstName}`,
      message: 'Are you sure you want to delete this customer review?',
      onConfirm: () => {
        deleteReview(review.id);
        showToast('Review removed.', 'info');
        closeDeleteModal();
      },
    });
  };

  // Product Save (Add or Edit)
  const handleSaveProduct = (productData: any) => {
    if (editingProduct) {
      updateProduct(editingProduct.id, productData);
      showToast(`Product "${productData.name}" updated successfully.`, 'success');
    } else {
      addProduct(productData);
      showToast(`Product "${productData.name}" added to store.`, 'success');
    }
    setEditingProduct(null);

    // Trigger Inventory Alert if stock is at or below threshold
    const alertEnabled = productData.inventoryAlertEnabled !== false;
    const threshold = Number(productData.lowStockThreshold) || 3;
    const stock = Number(productData.stock) || 0;

    if (alertEnabled && stock <= threshold) {
      setTimeout(() => {
        showToast(
          stock === 0
            ? `⚠️ Out of Stock Alert: "${productData.name}" has 0 units remaining!`
            : `⚠️ Low Stock Alert: "${productData.name}" has only ${stock} unit${stock === 1 ? '' : 's'} remaining (threshold: ${threshold})!`,
          'warning',
          { title: 'Inventory Alert Triggered' }
        );
      }, 500);
    }
  };

  // Stock update in inventory
  const handleUpdateStock = (productId: string, newStock: number) => {
    const p = products.find((prod) => prod.id === productId);
    const threshold = p?.lowStockThreshold ?? 3;
    const alertEnabled = p?.inventoryAlertEnabled !== false;

    updateProduct(productId, {
      stock: newStock,
      availability: newStock > 0 ? (newStock <= threshold ? 'low_stock' : 'in_stock') : 'out_of_stock',
    });
    showToast(`Stock updated for ${p?.name || 'item'}.`, 'success');

    if (alertEnabled && newStock <= threshold) {
      setTimeout(() => {
        showToast(
          newStock === 0
            ? `⚠️ Out of Stock Alert: "${p?.name || 'Item'}" inventory is at 0 units!`
            : `⚠️ Low Stock Alert: "${p?.name || 'Item'}" has dropped to ${newStock} units (threshold: ${threshold})!`,
          'warning',
          { title: 'Inventory Alert Triggered' }
        );
      }, 400);
    }
  };

  // Tab switch helper
  const handleSelectTab = (tab: AdminTab) => {
    if (tab === 'add-product') {
      setEditingProduct(null);
    }
    setActiveTab(tab);
  };

  // Derived counts for dashboard
  const pendingOrders = orders.filter((o) => o.status === 'Pending' || o.status === 'Confirmed').length;
  const pendingCustomizedOrders = (customizedOrders || []).filter((o) => o.status === 'Pending').length;
  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);

  const activeTabLabel = MOBILE_QUICK_TABS.find((t) => t.id === activeTab)?.label || 'Admin Control';

  return (
    <div className="min-h-screen bg-[#FBF9F6] text-[#211C1D] flex flex-col font-sans overflow-x-clip">
      {/* Top Header */}
      <AdminHeader
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onViewStore={() => navigate('home')}
        role={adminUser?.role || adminRole}
        adminEmail={adminUser?.email}
        onLogout={handleLogout}
        activeTabLabel={activeTabLabel}
      />

      {/* Mobile Quick Section Strip (all 19 sections reachable in 1 tap without hunting) */}
      <nav
        aria-label="Mobile Admin Sections"
        className="lg:hidden sticky top-[59px] sm:top-[63px] z-20 bg-white/95 backdrop-blur-sm border-b border-stone-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {MOBILE_QUICK_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#B91C1C] text-white shadow-2xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="flex-1 flex min-w-0">
        {/* Navigation Sidebar */}
        <AdminSidebar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          ordersCount={pendingOrders}
          customizedOrdersCount={pendingCustomizedOrders}
          productsCount={products.length}
          adminEmail={adminUser?.email}
          onLogout={handleLogout}
        />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 lg:pl-72 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'home' && (
            <DashboardHomeView
              onSelectTab={handleSelectTab}
              productsCount={products.length}
              ordersCount={orders.length}
              pendingOrdersCount={pendingOrders}
              totalRevenue={totalRevenue}
              orders={orders}
              products={products}
            />
          )}

          {activeTab === 'products' && (
            <AdminProductsView
              products={products}
              onAddNewProduct={() => {
                setEditingProduct(null);
                setActiveTab('add-product');
              }}
              onEditProduct={(p) => {
                setEditingProduct(p);
                setActiveTab('add-product');
              }}
              onDeleteProduct={handleDeleteProductRequest}
            />
          )}

          {activeTab === 'add-product' && (
            <CategoryAddProductView
              products={products}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProductRequest}
              initialEditingProduct={editingProduct}
              onCancelEdit={() => {
                setEditingProduct(null);
                setActiveTab('products');
              }}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersView
              orders={orders}
              onUpdateStatus={(id, status) => {
                updateOrderStatus(id, status);
                showToast(`Order status updated to ${status}.`, 'success');
              }}
            />
          )}

          {activeTab === 'customized-orders' && (
            <AdminCustomizedOrdersView />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesView
              categories={categories}
              onAddCategory={addCategory}
              onUpdateCategory={updateCategory}
              onDeleteCategory={handleDeleteCategoryRequest}
            />
          )}

          {activeTab === 'sale' && (
            <AdminSaleManagerView />
          )}

          {activeTab === 'size-charts' && (
            <AdminSizeChartsView />
          )}

          {activeTab === 'collections' && (
            <AdminCollectionsView />
          )}

          {activeTab === 'homepage' && (
            <AdminHomepageEditorView
              settings={storeSettings}
              onUpdateSettings={(up) => {
                updateStoreSettings(up);
                showToast('Homepage updated successfully.', 'success');
              }}
              products={products}
              onSelectTab={handleSelectTab}
            />
          )}

          {activeTab === 'banners' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
                <h2 className="font-serif text-2xl font-bold text-stone-900">
                  Hero Slider and Banner Management
                </h2>
                <p className="text-xs sm:text-sm text-stone-500 font-sans">
                  Easily manage all website banners: change pictures, edit text, preview, and show or hide banners with a single click.
                </p>
              </div>
              <HomepageBannerManager />
            </div>
          )}

          {activeTab === 'herbal-essence' && (
            <AdminHerbalEssenceView initialTab="section" />
          )}

          {activeTab === 'slides-cards' && (
            <AdminSlidesCardsManager />
          )}

          {activeTab === 'inventory' && (
            <AdminInventoryView
              products={products}
              onUpdateStock={handleUpdateStock}
            />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersView
              orders={orders}
              subscribers={subscribers}
            />
          )}

          {activeTab === 'coupons' && (
            <AdminOffersView
              coupons={coupons}
              onAddCoupon={addCoupon}
              onToggleActive={(c) => {
                toggleCouponActive(c);
                showToast('Coupon status updated.', 'info');
              }}
              onDeleteCoupon={handleDeleteCouponRequest}
            />
          )}

          {activeTab === 'reviews' && (
            <AdminReviewsView
              reviews={reviews}
              onToggleApproval={(id, app) => {
                updateReviewApproval(id, app);
                showToast(app ? 'Review approved and published.' : 'Review hidden.', 'info');
              }}
              onDeleteReview={handleDeleteReviewRequest}
            />
          )}

          {activeTab === 'reports' && (
            <AdminReportsView
              orders={orders}
              products={products}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsView
              settings={storeSettings}
              onUpdateSettings={(st) => {
                updateStoreSettings(st);
                showToast('Settings saved successfully.', 'success');
              }}
            />
          )}
        </main>
      </div>

      {/* Universal Safety Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModal.isOpen}
        title={deleteModal.title}
        itemName={deleteModal.itemName}
        message={deleteModal.message}
        onConfirm={deleteModal.onConfirm}
        onCancel={closeDeleteModal}
      />
    </div>
  );
};
