import { ShoppingBag } from 'lucide-react';
import titanzMarkUrl from '../../resources/icons/titanz-mark.svg';
import { StorefrontSection } from '../state/useStorefront';
import { TranslationDictionary } from '../i18n/translations';

interface StorefrontHeaderProps {
  t: TranslationDictionary;
  activeSection: StorefrontSection;
  onNavigate: (section: StorefrontSection) => void;
  cartPacks: number;
}

/**
 * Public Customer Storefront Header:
 * Strictly 3 zones (Brand Wordmark — 4-Page Customer Navigation — Cart CTA).
 * Contains ZERO Admin, Operator, or Warehouse links or role switchers.
 */
export function StorefrontHeader({
  t,
  activeSection,
  onNavigate,
  cartPacks,
}: StorefrontHeaderProps) {
  const navItems: Array<{ id: StorefrontSection; label: string }> = [
    { id: 'home', label: t.storefrontNav.home },
    { id: 'catalog', label: t.storefrontNav.catalog },
    { id: 'cart', label: t.storefrontNav.cart },
    { id: 'orders', label: t.storefrontNav.orders },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 cursor-pointer"
        >
          <img
            src={titanzMarkUrl}
            alt=""
            aria-hidden="true"
            className="w-7 h-7 rounded-sm shrink-0"
          />
          <span>
            Titanz <span className="text-orange-500">Ambalaj</span>
          </span>
        </button>

        {/* Zone 2: Multi-Page Customer Navigation Links */}
        <nav
          aria-label="Storefront navigation"
          className="hidden md:flex items-center gap-7 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500 ${
                  isActive
                    ? 'text-neutral-950 font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-orange-500'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Cart Action */}
        <button
          type="button"
          onClick={() => onNavigate('cart')}
          aria-label={`${t.storefrontNav.cartButton} ${cartPacks}`}
          className={`inline-flex items-center gap-2.5 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${
            activeSection === 'cart'
              ? 'bg-orange-500 text-white'
              : 'bg-neutral-950 text-white hover:bg-orange-500'
          }`}
        >
          <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.storefrontNav.cartButton}</span>
          <span
            className={`font-mono text-xs tabular-nums ${
              activeSection === 'cart' ? 'text-white' : 'text-orange-400'
            }`}
          >
            {cartPacks}
          </span>
        </button>
      </div>

      {/* Compact Mobile Navigation Row */}
      <nav
        aria-label="Mobile storefront navigation"
        className="md:hidden border-t border-neutral-200 px-4 py-2 flex items-center gap-4 overflow-x-auto bg-white"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-1 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-orange-500 text-neutral-950'
                  : 'border-transparent text-neutral-600'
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
