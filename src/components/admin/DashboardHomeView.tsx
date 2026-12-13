import React from 'react';
import {
  Package,
  PlusCircle,
  ShoppingBag,
  Users,
  Layers,
  Boxes,
  Monitor,
  Megaphone,
  Tag,
  Star,
  Settings,
  BarChart3,
  TrendingUp,
  Clock,
  Sparkles,
  ArrowRight,
  Ruler,
  Scissors,
  Droplets,
  Grid,
  SlidersHorizontal,
} from 'lucide-react';
import { AdminTab } from './AdminSidebar';
import { Order, Product } from '../../types';
import { SalesTrendsChart } from './SalesTrendsChart';

interface DashboardHomeViewProps {
  onSelectTab: (tab: AdminTab) => void;
  productsCount: number;
  ordersCount: number;
  pendingOrdersCount: number;
  totalRevenue: number;
  orders?: Order[];
  products?: Product[];
}

export const DashboardHomeView: React.FC<DashboardHomeViewProps> = ({
  onSelectTab,
  productsCount,
  ordersCount,
  pendingOrdersCount,
  totalRevenue,
  orders = [],
  products = [],
}) => {
  const cards = [
    {
      tab: 'products' as AdminTab,
      title: 'Products',
      desc: 'View, search, edit, or delete items in your store',
      icon: Package,
      badge: `${productsCount} Total`,
      bgColor: 'bg-blue-50',
      iconColor: 'text-blue-600',
      borderColor: 'hover:border-blue-300',
    },
    {
      tab: 'add-product' as AdminTab,
      title: 'Add Product',
      desc: 'Add a new dress, suit, or item step-by-step',
      icon: PlusCircle,
      badge: 'Quick Add',
      bgColor: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      borderColor: 'hover:border-emerald-300',
      highlight: true,
    },
    {
      tab: 'orders' as AdminTab,
      title: 'Orders',
      desc: 'See customer orders, shipping status, and payments',
      icon: ShoppingBag,
      badge: pendingOrdersCount > 0 ? `${pendingOrdersCount} New` : `${ordersCount} Total`,
      bgColor: 'bg-amber-50',
      iconColor: 'text-amber-600',
      borderColor: 'hover:border-amber-300',
    },
    {
      tab: 'customized-orders' as AdminTab,
      title: 'Customized Orders',
      desc: 'Review Men Wear & bespoke measurements with article photos & WhatsApp contact',
      icon: Scissors,
      badge: 'Atelier Tailoring',
      bgColor: 'bg-rose-50',
      iconColor: 'text-[#B91C1C]',
      borderColor: 'hover:border-rose-300',
    },
    {
      tab: 'categories' as AdminTab,
      title: 'Categories',
      desc: 'Organize Men, Women, Western Wear, Kids, Hair Care & Accessories',
      icon: Layers,
      badge: 'Organize',
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-600',
      borderColor: 'hover:border-purple-300',
    },
    {
      tab: 'sale' as AdminTab,
      title: 'SALE Manager',
      desc: 'Control seasonal SALE badges, discount banners & promotional offers',
      icon: Sparkles,
      badge: 'Promotions',
      bgColor: 'bg-red-50',
      iconColor: 'text-[#B91C1C]',
      borderColor: 'hover:border-red-300',
    },
    {
      tab: 'collections' as AdminTab,
      title: 'Explore Collections',
      desc: 'Manage homepage collection showcase images, titles & ordering',
      icon: Grid,
      badge: 'Showcase',
      bgColor: 'bg-violet-50',
      iconColor: 'text-violet-600',
      borderColor: 'hover:border-violet-300',
    },
    {
      tab: 'size-charts' as AdminTab,
      title: 'Size Charts',
      desc: 'Manage category-wise size charts, custom measurements & Atelier options',
      icon: Ruler,
      badge: 'Tailoring',
      bgColor: 'bg-rose-50',
      iconColor: 'text-rose-700',
      borderColor: 'hover:border-rose-300',
    },
    {
      tab: 'homepage' as AdminTab,
      title: 'Homepage',
      desc: 'Visual editor for logo, main banner, text & featured items',
      icon: Monitor,
      badge: 'Visual Editor',
      bgColor: 'bg-rose-50',
      iconColor: 'text-rose-600',
      borderColor: 'hover:border-rose-300',
    },
    {
      tab: 'banners' as AdminTab,
      title: 'Ad Slider / Banners',
      desc: 'Upload 7–8+ mobile hero ad slides, images, headings & auto-play order',
      icon: Megaphone,
      badge: 'Mobile Hero',
      bgColor: 'bg-orange-50',
      iconColor: 'text-orange-600',
      borderColor: 'hover:border-orange-300',
    },
    {
      tab: 'herbal-essence' as AdminTab,
      title: 'Herbal Essence Media',
      desc: 'Upload Hair Care product photos & videos across all 6 subcategories',
      icon: Droplets,
      badge: 'Hair Care',
      bgColor: 'bg-emerald-50',
      iconColor: 'text-emerald-700',
      borderColor: 'hover:border-emerald-300',
    },
    {
      tab: 'slides-cards' as AdminTab,
      title: 'Slides / Cards Manager',
      desc: 'Upload category cards, section slides, banners & accessories visuals',
      icon: SlidersHorizontal,
      badge: 'All Visuals',
      bgColor: 'bg-amber-50',
      iconColor: 'text-amber-700',
      borderColor: 'hover:border-amber-300',
    },
    {
      tab: 'inventory' as AdminTab,
      title: 'Inventory',
      desc: 'Check available stock and update quantities in 1 click',
      icon: Boxes,
      badge: 'Stock Levels',
      bgColor: 'bg-cyan-50',
      iconColor: 'text-cyan-600',
      borderColor: 'hover:border-cyan-300',
    },
    {
      tab: 'customers' as AdminTab,
      title: 'Customers',
      desc: 'View customer names, delivery addresses & email list',
      icon: Users,
      badge: 'People',
      bgColor: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      borderColor: 'hover:border-indigo-300',
    },
    {
      tab: 'coupons' as AdminTab,
      title: 'Offers & Coupons',
      desc: 'Create discount vouchers, sale codes & promotions',
      icon: Tag,
      badge: 'Discounts',
      bgColor: 'bg-yellow-50',
      iconColor: 'text-yellow-700',
      borderColor: 'hover:border-yellow-300',
    },
    {
      tab: 'reviews' as AdminTab,
      title: 'Reviews',
      desc: 'Read customer star ratings, approve or remove reviews',
      icon: Star,
      badge: 'Feedback',
      bgColor: 'bg-pink-50',
      iconColor: 'text-pink-600',
      borderColor: 'hover:border-pink-300',
    },
    {
      tab: 'reports' as AdminTab,
      title: 'Reports',
      desc: 'Simple sales charts, revenue & best-selling items',
      icon: BarChart3,
      badge: 'Summary',
      bgColor: 'bg-teal-50',
      iconColor: 'text-teal-600',
      borderColor: 'hover:border-teal-300',
    },
    {
      tab: 'settings' as AdminTab,
      title: 'Website Settings',
      desc: 'Store phone, WhatsApp, address, delivery fees & payment',
      icon: Settings,
      badge: 'Store Info',
      bgColor: 'bg-stone-100',
      iconColor: 'text-stone-700',
      borderColor: 'hover:border-stone-400',
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-150">
      {/* Friendly Welcome Banner */}
      <div className="bg-gradient-to-r from-[#211C1D] via-[#4A0E17] to-[#7F1D1D] rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/15 rounded-full text-xs font-semibold uppercase tracking-wider text-amber-300 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Simple Visual Control Panel</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight mb-2">
            Welcome to ROSHI'S Store Manager
          </h1>
          <p className="text-sm sm:text-base text-stone-200 leading-relaxed font-sans">
            Choose any option below to change products, view orders, edit the homepage, or update store settings. Everything is fast and easy!
          </p>
        </div>

        {/* 4 Simple Store Health Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/15">
          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-xs">
            <span className="text-[11px] text-stone-300 block uppercase font-medium">
              Total Products
            </span>
            <span className="text-xl sm:text-2xl font-bold text-white font-serif">
              {productsCount}
            </span>
          </div>

          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-xs">
            <span className="text-[11px] text-stone-300 block uppercase font-medium">
              Orders Waiting
            </span>
            <span className="text-xl sm:text-2xl font-bold text-amber-300 font-serif">
              {pendingOrdersCount}
            </span>
          </div>

          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-xs">
            <span className="text-[11px] text-stone-300 block uppercase font-medium">
              Total Orders
            </span>
            <span className="text-xl sm:text-2xl font-bold text-white font-serif">
              {ordersCount}
            </span>
          </div>

          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-xs">
            <span className="text-[11px] text-stone-300 block uppercase font-medium">
              Total Sales
            </span>
            <span className="text-lg sm:text-xl font-bold text-emerald-300 font-serif">
              PKR {totalRevenue.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Visual Sales Trends Chart using Recharts */}
      <SalesTrendsChart orders={orders} products={products} />

      {/* Main Options: Large Graphical Buttons Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              What would you like to do?
            </h2>
            <p className="text-xs sm:text-sm text-stone-500">
              Click any section below to manage your store
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <button
                key={card.tab}
                onClick={() => onSelectTab(card.tab)}
                className={`group p-5 sm:p-6 bg-white rounded-2xl border border-stone-200 ${card.borderColor} shadow-xs hover:shadow-lg transition-all text-left flex flex-col justify-between transform hover:-translate-y-0.5 relative overflow-hidden`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-xl ${card.bgColor} ${card.iconColor} flex items-center justify-center transition-transform group-hover:scale-110`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>

                    <span className="text-[11px] font-bold px-2.5 py-1 bg-stone-100 text-stone-700 rounded-full group-hover:bg-[#B91C1C] group-hover:text-white transition-colors">
                      {card.badge}
                    </span>
                  </div>

                  <h3 className="font-serif font-bold text-stone-900 text-lg sm:text-xl mb-1 group-hover:text-[#B91C1C] transition-colors">
                    {card.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed font-sans mb-4">
                    {card.desc}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs font-semibold text-stone-700 group-hover:text-[#B91C1C] transition-colors">
                  <span>Open {card.title}</span>
                  <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
