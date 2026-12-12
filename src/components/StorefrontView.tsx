import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Package,
  Plus,
  Search,
} from 'lucide-react';
import { BaseProduct, BaseUser, formatCurrency, Language, ProductCategory } from '../core';
import { TranslationDictionary } from '../i18n/translations';
import { BuyerType } from '../state/useStorefront';
import { ProductDetailModal } from './ProductDetailModal';

interface StorefrontViewProps {
  t: TranslationDictionary;
  language: Language;
  buyerType: BuyerType;
  currentUser: BaseUser;
  products: BaseProduct[];
  selectedCategory: ProductCategory | 'all';
  onSelectCategory: (category: ProductCategory | 'all') => void;
  onAddToCart: (productId: string, packs: number) => void;
  onSelectBuyerType: (type: BuyerType) => void;
}

const CATEGORIES: Array<ProductCategory | 'all'> = [
  'all',
  ProductCategory.FOOD_CONTAINERS,
  ProductCategory.PAPER_CUPS,
  ProductCategory.MEDICAL_GLOVES,
  ProductCategory.HYGIENE_CLEANING,
  ProductCategory.PACKAGING,
  ProductCategory.TRASH_BAGS,
];

function ProductImage({ src, alt, sku }: { src: string; alt: string; sku: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-neutral-100 flex flex-col items-center justify-center p-6 text-neutral-500">
        <Package className="w-8 h-8 mb-2 text-neutral-400" aria-hidden="true" />
        <span className="font-mono text-xs font-medium text-neutral-600">{sku}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  );
}

/**
 * Dedicated Catalog Page (Katalog):
 * Searchable and filterable disposable products grid with visible Corporate B2B wholesale highlights
 * and interactive Product Detail Modal on image or title click.
 */
export function StorefrontView({
  t,
  language,
  buyerType,
  currentUser,
  products,
  selectedCategory,
  onSelectCategory,
  onAddToCart,
  onSelectBuyerType,
}: StorefrontViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('all');
  const [selectedVolume, setSelectedVolume] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedPackQty, setSelectedPackQty] = useState<string>('all');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [packSelections, setPackSelections] = useState<Record<string, number>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const isB2B = buyerType === 'B2B';
  const b2bMultiplier = isB2B ? 1 - currentUser.getAccountDiscountRate() : 1;

  const selectedProduct = useMemo(
    () => (selectedProductId ? products.find((p) => p.id === selectedProductId) ?? null : null),
    [products, selectedProductId]
  );

  const filterOptions = useMemo(() => {
    const materials = Array.from(new Set(products.map((p) => p.material))).sort();
    const volumes = Array.from(new Set(products.map((p) => p.sizeVolume))).sort();
    const colors = Array.from(new Set(products.map((p) => p.color))).sort();
    const packQtys = Array.from(new Set(products.map((p) => p.packQuantity))).sort((a, b) => a - b);
    return { materials, volumes, colors, packQtys };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedMaterial !== 'all' && p.material !== selectedMaterial) return false;
      if (selectedVolume !== 'all' && p.sizeVolume !== selectedVolume) return false;
      if (selectedColor !== 'all' && p.color !== selectedColor) return false;
      if (selectedPackQty !== 'all' && String(p.packQuantity) !== selectedPackQty) return false;
      if (inStockOnly && p.stockCount <= 0) return false;
      if (!q) return true;
      return (
        p.name[language].toLowerCase().includes(q) ||
        p.description[language].toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q)
      );
    });
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedMaterial,
    selectedVolume,
    selectedColor,
    selectedPackQty,
    inStockOnly,
    language,
  ]);

  const resetAllFilters = () => {
    setSearchQuery('');
    onSelectCategory('all');
    setSelectedMaterial('all');
    setSelectedVolume('all');
    setSelectedColor('all');
    setSelectedPackQty('all');
    setInStockOnly(false);
  };

  const handleAdd = (product: BaseProduct) => {
    const qty = packSelections[product.id] ?? (isB2B ? 10 : 1);
    onAddToCart(product.id, qty);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <div className="bg-white">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
              {t.catalog.heading}
            </h1>
            <p className="text-sm text-neutral-600 mt-1">{t.catalog.wholesaleHint}</p>
          </div>
          <p className="text-sm font-mono tabular-nums text-neutral-600">
            {filteredProducts.length} {t.catalog.resultsCount}
          </p>
        </div>

        {/* Corporate B2B Active Strip on Catalog */}
        {isB2B && (
          <div className="mt-5 p-4 bg-orange-50 border border-orange-200 rounded-md flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-neutral-900">
              <Building2 className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
              <span className="font-semibold">{t.home.b2bBannerTitle}:</span>
              <span className="text-neutral-700">{t.customerTypes.b2bActiveNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectBuyerType('B2C')}
              className="px-3 py-1.5 text-xs font-semibold text-neutral-950 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.customerTypes.switchToRetail}
            </button>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto py-5">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-neutral-950 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {t.categories[category]}
              </button>
            );
          })}
        </div>

        {/* Search + Attribute Filters (Material, Volume/Size, Color, Pack Quantity, Stock) */}
        <div className="space-y-3 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="catalog-search" className="sr-only">
                {t.catalog.searchPlaceholder}
              </label>
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.catalog.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-neutral-300 rounded-md text-neutral-950 placeholder:text-neutral-400 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="material-filter" className="sr-only">
                {t.catalog.materialFilter}
              </label>
              <select
                id="material-filter"
                value={selectedMaterial}
                onChange={(e) => setSelectedMaterial(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-md text-neutral-950 focus:outline-none focus:border-orange-500"
              >
                <option value="all">{t.catalog.allMaterials}</option>
                {filterOptions.materials.map((mat) => (
                  <option key={mat} value={mat}>
                    {mat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="volume-filter" className="sr-only">
                {t.catalog.volumeFilter}
              </label>
              <select
                id="volume-filter"
                value={selectedVolume}
                onChange={(e) => setSelectedVolume(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-md text-neutral-950 focus:outline-none focus:border-orange-500"
              >
                <option value="all">{t.catalog.allVolumes}</option>
                {filterOptions.volumes.map((vol) => (
                  <option key={vol} value={vol}>
                    {vol}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div>
              <label htmlFor="color-filter" className="sr-only">
                {t.catalog.colorFilter}
              </label>
              <select
                id="color-filter"
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md text-neutral-950 focus:outline-none focus:border-orange-500"
              >
                <option value="all">{t.catalog.allColors}</option>
                {filterOptions.colors.map((clr) => (
                  <option key={clr} value={clr}>
                    {clr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="packqty-filter" className="sr-only">
                {t.catalog.packQtyFilter}
              </label>
              <select
                id="packqty-filter"
                value={selectedPackQty}
                onChange={(e) => setSelectedPackQty(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md text-neutral-950 focus:outline-none focus:border-orange-500"
              >
                <option value="all">{t.catalog.allPackQtys}</option>
                {filterOptions.packQtys.map((qty) => (
                  <option key={qty} value={String(qty)}>
                    {qty} {t.catalog.pcsPerPack}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center sm:justify-end">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-neutral-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 accent-orange-500 rounded border-neutral-300"
                />
                <span>{t.catalog.stockOnly}</span>
              </label>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="py-16 text-center border border-neutral-200 rounded-lg bg-neutral-50">
            <p className="text-sm text-neutral-600">{t.catalog.noProducts}</p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md transition-colors cursor-pointer"
            >
              {t.catalog.resetFilters}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const selectedPacks = packSelections[product.id] ?? (isB2B ? 10 : 1);
              const isOut = product.stockCount <= 0;
              const isLow = !isOut && product.isLowStock();
              const isAdded = recentlyAddedId === product.id;
              const b2bTier1Price = Number((product.wholesalePrice * b2bMultiplier).toFixed(2));
              const b2bTier2Price = Number((product.wholesaleTier2Price * b2bMultiplier).toFixed(2));

              return (
                <article
                  key={product.id}
                  className={`group flex flex-col bg-white border rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${
                    isB2B
                      ? 'border-orange-200 hover:border-orange-400'
                      : 'border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedProductId(product.id)}
                    aria-label={`${t.catalog.viewDetails} · ${product.name[language]}`}
                    className="block w-full aspect-[4/3] bg-neutral-100 overflow-hidden border-b border-neutral-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 cursor-pointer"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name[language]}
                      sku={product.sku}
                    />
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                        <span className="font-mono font-medium text-neutral-700">
                          {product.sku}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            isOut
                              ? 'text-red-600'
                              : isLow
                              ? 'text-amber-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {isLow && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
                          {isOut
                            ? t.catalog.outOfStock
                            : isLow
                            ? `${t.catalog.lowStock} · ${product.stockCount}`
                            : `${t.catalog.inStock} · ${product.stockCount}`}
                        </span>
                      </div>

                      <h2 className="text-base font-bold text-neutral-950 leading-snug">
                        <button
                          type="button"
                          onClick={() => setSelectedProductId(product.id)}
                          className="text-left hover:text-orange-600 transition-colors cursor-pointer focus:outline-none focus-visible:underline"
                        >
                          {product.name[language]}
                        </button>
                      </h2>

                      <p className="text-xs text-neutral-500">
                        {product.material} · {product.sizeVolume} · {product.color} ·{' '}
                        <span className="tabular-nums">
                          {product.packQuantity} {t.catalog.pcsPerPack}
                        </span>
                      </p>
                    </div>

                    <div className="space-y-4 pt-3 border-t border-neutral-100">
                      {isB2B ? (
                        <div className="p-3 bg-orange-50/80 border border-orange-200 rounded-md grid grid-cols-2 gap-3">
                          <div>
                            <span className="block text-[11px] font-semibold text-orange-700">
                              {t.catalog.b2bRateLabel}
                            </span>
                            <span className="text-base font-extrabold font-mono tabular-nums text-orange-600">
                              {formatCurrency(b2bTier1Price, language)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] font-medium text-neutral-600">
                              {t.catalog.b2bTier2Hint}
                            </span>
                            <span className="text-sm font-bold font-mono tabular-nums text-neutral-950">
                              {formatCurrency(b2bTier2Price, language)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="block text-[11px] font-medium text-neutral-500">
                              {t.catalog.retailPrice}
                            </span>
                            <span className="text-base font-bold font-mono tabular-nums text-neutral-950">
                              {formatCurrency(product.retailPrice, language)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="block text-[11px] font-medium text-orange-600">
                              {t.catalog.wholesalePrice}
                            </span>
                            <span className="text-base font-bold font-mono tabular-nums text-orange-600">
                              {formatCurrency(product.wholesalePrice, language)}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <label htmlFor={`qty-${product.id}`} className="sr-only">
                          {t.cart.packs} {product.sku}
                        </label>
                        <input
                          id={`qty-${product.id}`}
                          type="number"
                          min={1}
                          max={Math.max(1, product.stockCount)}
                          disabled={isOut}
                          value={selectedPacks}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            setPackSelections((prev) => ({ ...prev, [product.id]: val }));
                          }}
                          className="w-20 px-2.5 py-2 text-sm font-mono tabular-nums text-center border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500 disabled:bg-neutral-100"
                        />

                        <button
                          type="button"
                          disabled={isOut}
                          onClick={() => handleAdd(product)}
                          aria-label={`${t.catalog.addToCart} ${product.name[language]}`}
                          className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            isOut
                              ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                              : isAdded
                              ? 'bg-emerald-600 text-white'
                              : isB2B
                              ? 'bg-orange-500 text-white hover:bg-orange-600'
                              : 'bg-neutral-950 text-white hover:bg-orange-500'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-4 h-4" aria-hidden="true" />
                              <span>{t.catalog.added}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" aria-hidden="true" />
                              <span>{t.catalog.addToCart}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProductId(null)}
        t={t}
        language={language}
        buyerType={buyerType}
        currentUser={currentUser}
        onAddToCart={onAddToCart}
      />
    </div>
  );
}
