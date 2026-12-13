import React from 'react';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingBag,
  Layers,
  Monitor,
  Megaphone,
  Boxes,
  Users,
  Tag,
  Star,
  Settings,
  BarChart3,
  X,
  Store,
  Droplets,
  Sparkles,
  Ruler,
  Scissors,
  SlidersHorizontal,
  LogOut,
  ShieldCheck,
  Grid,
} from 'lucide-react';

export type AdminTab =
  | 'home'
  | 'products'
  | 'add-product'
  | 'orders'
  | 'customized-orders'
  | 'categories'
  | 'sale'
  | 'size-charts'
  | 'collections'
  | 'homepage'
  | 'banners'
  | 'herbal-essence'
  | 'slides-cards'
  | 'inventory'
  | 'customers'
  | 'coupons'
  | 'reviews'
  | 'settings'
  | 'reports';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  isOpen: boolean;
  onClose: () => void;
  ordersCount?: number;
  productsCount?: number;
  customizedOrdersCount?: number;
  adminEmail?: string;
  onLogout?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpen,
  onClose,
  ordersCount = 0,
  productsCount = 0,
  customizedOrdersCount = 0,
  adminEmail,
  onLogout,
}) => {
  const navItems = [
    {
      id: 'home' as AdminTab,
      label: 'Home Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'products' as AdminTab,
      label: 'Products',
      icon: Package,
      count: productsCount,
    },
    {
      id: 'add-product' as AdminTab,
      label: 'Add New Product',
      icon: PlusCircle,
    },
    {
      id: 'orders' as AdminTab,
      label: 'Orders',
      icon: ShoppingBag,
      count: ordersCount,
    },
    {
      id: 'customized-orders' as AdminTab,
      label: 'Customized Orders',
      icon: Scissors,
      count: customizedOrdersCount,
    },
    {
      id: 'categories' as AdminTab,
      label: 'Categories',
      icon: Layers,
    },
    {
      id: 'sale' as AdminTab,
      label: 'SALE',
      icon: Sparkles,
    },
    {
      id: 'collections' as AdminTab,
      label: 'Explore Collections',
      icon: Grid,
    },
    {
      id: 'size-charts' as AdminTab,
      label: 'Size Charts',
      icon: Ruler,
    },
    {
      id: 'homepage' as AdminTab,
      label: 'Homepage Visuals',
      icon: Monitor,
    },
    {
      id: 'banners' as AdminTab,
      label: 'Hero Slider & Banners',
      icon: Megaphone,
    },
    {
      id: 'herbal-essence' as AdminTab,
      label: 'Herbal Essence Media',
      icon: Droplets,
    },
    {
      id: 'slides-cards' as AdminTab,
      label: 'Slides / Cards Management',
      icon: SlidersHorizontal,
    },
    {
      id: 'inventory' as AdminTab,
      label: 'Inventory Stock',
      icon: Boxes,
    },
    {
      id: 'customers' as AdminTab,
      label: 'Customers',
      icon: Users,
    },
    {
      id: 'coupons' as AdminTab,
      label: 'Offers & Coupons',
      icon: Tag,
    },
    {
      id: 'reviews' as AdminTab,
      label: 'Customer Reviews',
      icon: Star,
    },
    {
      id: 'reports' as AdminTab,
      label: 'Reports & Sales',
      icon: BarChart3,
    },
    {
      id: 'settings' as AdminTab,
      label: 'Website Settings',
      icon: Settings,
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-2xs lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white border-r border-stone-200 flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header of Sidebar */}
        <div className="p-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#B91C1C] text-white flex items-center justify-center font-serif font-bold text-lg shadow-sm">
              R
            </div>
            <div>
              <h2 className="font-serif font-bold text-stone-900 text-sm leading-tight">
                ROSHI'S
              </h2>
              <p className="text-[11px] text-stone-500 font-sans">
                Admin Control Center
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-left font-medium text-xs sm:text-sm transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#B91C1C] text-white shadow-xs font-semibold'
                    : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-white'
                        : 'text-stone-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-stone-100 text-stone-600'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Storefront & Admin Session Box */}
        <div className="p-3 border-t border-stone-200 space-y-2">
          {onLogout && (
            <div className="p-2.5 bg-stone-900 text-stone-200 rounded-xl">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C9AA72]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Session</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 font-bold">ACTIVE</span>
              </div>
              {adminEmail && (
                <p className="text-[11px] text-stone-300 truncate font-mono mb-2">
                  {adminEmail}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[#B91C1C] hover:bg-[#881313] text-white text-[11px] font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock Portal / Sign Out</span>
              </button>
            </div>
          )}

          <div className="p-2.5 bg-[#F5EFE6] rounded-xl flex items-center gap-3">
            <Store className="w-4 h-4 text-[#B91C1C] shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-stone-900 truncate">
                Roshi's Fashion
              </p>
              <p className="text-[10px] text-stone-600 truncate">
                Live Store Online
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
