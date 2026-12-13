import React from 'react';
import { Menu, ExternalLink, ShieldCheck, LogOut } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

interface AdminHeaderProps {
  onToggleSidebar: () => void;
  onViewStore: () => void;
  role: string;
  adminEmail?: string;
  onLogout?: () => void;
  activeTabLabel?: string;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onToggleSidebar,
  onViewStore,
  role,
  adminEmail,
  onLogout,
  activeTabLabel,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-stone-200 px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 shadow-2xs">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle Navigation Menu"
          className="lg:hidden min-h-[40px] min-w-[40px] p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="shrink-0">
            <BrandLogo variant="horizontal" size="sm" />
          </div>
          <div className="h-4 w-px bg-stone-300 hidden sm:block shrink-0" />
          <span className="text-xs uppercase tracking-widest text-[#B91C1C] font-bold hidden sm:inline-block truncate">
            {activeTabLabel || 'Store Control Center'}
          </span>
          {activeTabLabel && (
            <span className="sm:hidden text-[11px] font-bold text-[#B91C1C] truncate max-w-[115px]">
              {activeTabLabel}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Simple role badge */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-stone-100 text-stone-700 rounded-full text-xs font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-[#B91C1C]" />
          <span>{role}</span>
          {adminEmail && (
            <span className="text-stone-400 font-mono text-[11px] ml-1">
              ({adminEmail})
            </span>
          )}
        </div>

        {/* View Live Store Button */}
        <button
          onClick={onViewStore}
          className="min-h-[38px] flex items-center gap-1.5 py-1.5 px-2.5 sm:px-3.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] sm:text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer"
        >
          <span>Store</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>

        {/* Secure Logout Button */}
        {onLogout && (
          <button
            onClick={onLogout}
            title="Secure Sign Out and Lock Portal"
            className="min-h-[38px] flex items-center gap-1.5 py-1.5 px-2.5 sm:px-3.5 bg-[#B91C1C] hover:bg-[#881313] text-white text-[11px] sm:text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lock Portal</span>
          </button>
        )}
      </div>
    </header>
  );
};
