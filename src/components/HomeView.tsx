import { useMemo, useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, Layers, Package, ShoppingBag, Truck } from 'lucide-react';
import { BaseProduct, ProductCategory, STORE_IMAGES } from '../core';
import { TranslationDictionary } from '../i18n/translations';
import { BuyerType, StorefrontSection } from '../state/useStorefront';

interface HomeViewProps {
  t: TranslationDictionary;
  buyerType: BuyerType;
  products: BaseProduct[];
  cartPacks: number;
  onNavigate: (section: StorefrontSection) => void;
  onOpenCategory: (category: ProductCategory) => void;
  onSelectBuyerType: (type: BuyerType) => void;
}

const FEATURED_CATEGORIES: ProductCategory[] = [
  ProductCategory.FOOD_CONTAINERS,
  ProductCategory.PAPER_CUPS,
  ProductCategory.MEDICAL_GLOVES,
  ProductCategory.HYGIENE_CLEANING,
  ProductCategory.PACKAGING,
  ProductCategory.TRASH_BAGS,
];

export function HomeView({
  t,
  buyerType,
  products,
  cartPacks,
  onNavigate,
  onOpenCategory,
  onSelectBuyerType,
}: HomeViewProps) {
  const [heroImageError, setHeroImageError] = useState(false);
  const isB2B = buyerType === 'B2B';

  const categoryCards = useMemo(() => {
    return FEATURED_CATEGORIES.map((category) => {
      const items = products.filter((p) => p.category === category);
      return {
        category,
        count: items.length,
        imageUrl: items[0]?.imageUrl ?? STORE_IMAGES.hero,
      };
    });
  }, [products]);

  return (
    <div className="bg-white">
      {/* Section 1: Architectural Split Hero */}
      <section className="border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wide text-orange-600 uppercase">
                  {t.hero.kicker}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-neutral-950 leading-[1.1] text-balance">
                  {t.hero.title}
                </h1>
                <p className="text-base text-neutral-600 leading-relaxed max-w-xl">
                  {t.hero.subtitle}
                </p>
              </div>

              {/* Active Corporate B2B Feedback Banner */}
              {isB2B && (
                <div
                  role="status"
                  className="p-4 bg-orange-50 border border-orange-200 rounded-md flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-5 h-5 text-orange-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-neutral-950">
                        {t.home.b2bBannerTitle}
                      </p>
                      <p className="text-xs text-neutral-700 leading-relaxed">
                        {t.home.b2bBannerBody}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('catalog')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{t.hero.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                {isB2B ? (
                  <button
                    type="button"
                    onClick={() => onSelectBuyerType('B2C')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-neutral-950 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t.hero.ctaSwitchBack}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectBuyerType('B2B')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-neutral-950 bg-white border border-neutral-300 hover:border-orange-500 hover:text-orange-600 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Building2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t.hero.ctaSecondary}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-neutral-200">
                <div>
                  <p className="text-sm font-bold text-neutral-950 tabular-nums">
                    {t.hero.statPacks}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-bold text-neutral-950 tabular-nums">
                    {t.hero.statDiscount}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-bold text-neutral-950 tabular-nums">
                    {t.hero.statDispatch}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="w-full h-full min-h-[260px] lg:min-h-[380px] rounded-lg overflow-hidden border border-neutral-200 bg-neutral-100">
                {heroImageError ? (
                  <div className="w-full h-full flex items-center justify-center text-neutral-500 text-sm font-medium">
                    Titanz Ambalaj
                  </div>
                ) : (
                  <img
                    src={STORE_IMAGES.hero}
                    alt="Titanz Ambalaj commercial disposable cups, food containers, and takeaway packaging"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageError(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Disposable Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-neutral-200">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">
              {t.home.categoriesHeading}
            </h2>
            <p className="text-sm text-neutral-600 max-w-2xl">{t.home.categoriesSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('catalog')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-neutral-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.hero.ctaPrimary}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categoryCards.map((item) => (
            <button
              key={item.category}
              type="button"
              onClick={() => onOpenCategory(item.category)}
              className="group text-left bg-white border border-neutral-200 rounded-lg overflow-hidden hover:border-neutral-950 transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col"
            >
              <div className="aspect-[16/10] w-full bg-neutral-100 overflow-hidden border-b border-neutral-200">
                <img
                  src={item.imageUrl}
                  alt={t.categories[item.category]}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-5 flex-1 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-neutral-950 group-hover:text-orange-600 transition-colors">
                    {t.categories[item.category]}
                  </h3>
                  <p className="text-xs font-mono text-neutral-500 tabular-nums">
                    {item.count} {t.home.skuCountLabel}
                  </p>
                </div>
                <span className="w-9 h-9 rounded-md border border-neutral-200 group-hover:bg-neutral-950 group-hover:border-neutral-950 group-hover:text-white inline-flex items-center justify-center text-neutral-700 transition-colors shrink-0">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: B2C & Bulk Order Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">
              {t.home.pricingHeading}
            </h2>
            <p className="text-sm text-neutral-600 max-w-2xl">{t.home.pricingSubtitle}</p>
          </div>
          {cartPacks > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('cart')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t.home.openCart} · {cartPacks}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white border border-neutral-200 rounded-lg space-y-3">
            <Package className="w-5 h-5 text-neutral-950" aria-hidden="true" />
            <h3 className="text-base font-bold text-neutral-950">{t.home.tierRetailTitle}</h3>
            <p className="text-sm text-neutral-600 leading-relaxed">{t.home.tierRetailDesc}</p>
          </div>

          <div
            className={`p-6 rounded-lg space-y-3 border ${
              isB2B ? 'bg-orange-50/70 border-orange-300' : 'bg-white border-neutral-200'
            }`}
          >
            <Layers className="w-5 h-5 text-orange-600" aria-hidden="true" />
            <h3 className="text-base font-bold text-neutral-950">{t.home.tierBulk1Title}</h3>
            <p className="text-sm text-neutral-600 leading-relaxed">{t.home.tierBulk1Desc}</p>
          </div>

          <div className="p-6 bg-neutral-950 text-white border border-neutral-950 rounded-lg space-y-3">
            <Truck className="w-5 h-5 text-orange-500" aria-hidden="true" />
            <h3 className="text-base font-bold text-white">{t.home.tierBulk2Title}</h3>
            <p className="text-sm text-neutral-300 leading-relaxed">{t.home.tierBulk2Desc}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
