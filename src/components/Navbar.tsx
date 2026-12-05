import { ShoppingBag, User as UserIcon } from 'lucide-react';
import type { ActiveView } from '../types';
import { LOGO_IMAGE } from '../data/recipes';
import { useLanguage } from '../context/LanguageContext';
import { UI_TEXT } from '../i18n/translations';
import { LanguageToggle } from './LanguageToggle';

interface NavbarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  cartCount: number;
  onOpenCart: () => void;
  userDisplayName?: string | null;
  isSignedIn: boolean;
}

export function Navbar({
  activeView,
  onChangeView,
  cartCount,
  onOpenCart,
  userDisplayName,
  isSignedIn,
}: NavbarProps) {
  const { lang } = useLanguage();
  const t = UI_TEXT[lang];
  const firstName = (userDisplayName || t.navSignIn).trim().split(/\s+/)[0];

  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'recipes', label: t.navRecipes },
    { id: 'planner', label: t.navPlanner },
    { id: 'market', label: t.navMarket },
    { id: 'voice', label: t.navBot },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E2DC]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Single-line Brand lockup */}
        <button
          type="button"
          onClick={() => onChangeView('recipes')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B14] rounded-md cursor-pointer"
        >
          <img
            src={LOGO_IMAGE}
            alt="Recipe Explorer emblem"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-[#E5E2DC] shrink-0"
          />
          <span className="font-display text-base sm:text-lg font-semibold tracking-tight text-[#1C1510] whitespace-nowrap">
            {t.brandName}
          </span>
        </button>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B14] cursor-pointer ${
                  isActive
                    ? 'text-[#1C1510] font-semibold'
                    : 'text-[#63584F] hover:text-[#1C1510]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#C84B14]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: EN / తెలుగు Toggle Switch + Account + Cart */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageToggle compact />

          <button
            type="button"
            onClick={() => onChangeView('account')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'account'
                ? 'bg-[#1C1510] text-white border-[#1C1510]'
                : 'bg-[#FAFAF9] hover:bg-[#F3F2EE] text-[#1C1510] border-[#E5E2DC]'
            }`}
          >
            <UserIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{isSignedIn ? firstName : t.navSignIn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#C84B14] hover:bg-[#AD3E0E] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C84B14] cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t.navCart}</span>
            <span className="font-mono tabular-nums text-xs bg-white/20 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile single-row scrollable sub-nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto border-t border-[#F3F2EE]"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-[#F3F2EE] text-[#1C1510] font-semibold'
                  : 'text-[#63584F]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
