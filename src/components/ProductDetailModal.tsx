import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Minus, Package, Plus, ShieldCheck, X } from 'lucide-react';
import {
  BaseProduct,
  BaseUser,
  formatCurrency,
  Language,
  PricingContext,
  PricingTier,
  UserRole,
} from '../core';
import { TranslationDictionary } from '../i18n/translations';
import { BuyerType } from '../state/useStorefront';

interface ProductDetailModalProps {
  product: BaseProduct | null;
  onClose: () => void;
  t: TranslationDictionary;
  language: Language;
  buyerType: BuyerType;
  currentUser: BaseUser;
  onAddToCart: (productId: string, packs: number) => void;
}

/**
 * Interactive Product Detail Modal displaying studio imagery, full technical specifications,
 * 3-tier wholesale volume pricing table, and a live quantity selector with real-time total preview.
 */
export function ProductDetailModal({
  product,
  onClose,
  t,
  language,
  buyerType,
  currentUser,
  onAddToCart,
}: ProductDetailModalProps) {
  const [packs, setPacks] = useState<number>(buyerType === 'B2B' ? 10 : 1);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  useEffect(() => {
    if (!product) return;
    const defaultPacks = buyerType === 'B2B' ? Math.min(10, Math.max(1, product.stockCount)) : 1;
    setPacks(defaultPacks);
    setAddedFeedback(false);
    setImgFailed(false);
  }, [product, buyerType]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  const pricingContext = useMemo(() => new PricingContext(), []);

  const previewLine = useMemo(() => {
    if (!product) return null;
    return pricingContext.previewProductLine(product, packs, currentUser);
  }, [pricingContext, product, packs, currentUser]);

  const pricingTiers = useMemo(() => {
    if (!product) return [];
    const contractDiscount =
      currentUser.role === UserRole.WHOLESALE_CUSTOMER ? currentUser.getAccountDiscountRate() : 0;
    return product.getPricingTiers(contractDiscount);
  }, [product, currentUser]);

  if (!product || !previewLine) return null;

  const isOut = product.stockCount <= 0;
  const isLow = !isOut && product.isLowStock();
  const maxOrderable = Math.max(1, product.stockCount);

  const tierLabel = (tier: PricingTier): string => {
    if (tier === 'wholesale_tier2') return t.productModal.tier2Name;
    if (tier === 'wholesale') return t.productModal.tier1Name;
    return t.productModal.retailTierName;
  };

  const handlePackChange = (nextVal: number) => {
    const clamped = Math.min(maxOrderable, Math.max(1, Math.floor(nextVal) || 1));
    setPacks(clamped);
    setAddedFeedback(false);
  };

  const handleConfirmAdd = () => {
    if (isOut) return;
    onAddToCart(product.id, packs);
    setAddedFeedback(true);
    window.setTimeout(() => {
      onClose();
    }, 550);
  };

  const specRows: Array<{ label: string; value: string }> = [
    { label: t.productModal.material, value: product.material },
    { label: t.productModal.dimensions, value: product.sizeVolume },
    { label: t.productModal.color, value: product.color },
    {
      label: t.productModal.packQuantity,
      value: `${product.packQuantity} ${t.catalog.pcsPerPack}`,
    },
    {
      label: t.productModal.cartonQuantity,
      value: `${product.cartonQuantity} ${t.productModal.packsPerCarton}`,
    },
    { label: t.productModal.safetyRating, value: product.safetyRating },
    { label: t.productModal.compliance, value: product.getComplianceStandard() },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-neutral-200 rounded-lg w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4 bg-white">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-mono font-bold text-neutral-950">{product.sku}</span>
            <span className="text-neutral-300" aria-hidden="true">
              |
            </span>
            <span className="font-semibold text-neutral-600">{t.categories[product.category]}</span>
            <span className="text-neutral-300" aria-hidden="true">
              |
            </span>
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                isOut ? 'text-red-600' : isLow ? 'text-amber-600' : 'text-emerald-700'
              }`}
            >
              {isLow && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
              {isOut
                ? t.catalog.outOfStock
                : isLow
                ? `${t.catalog.lowStock} · ${product.stockCount} ${t.cart.packs}`
                : `${t.catalog.inStock} · ${product.stockCount} ${t.cart.packs}`}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.productModal.closeModal}
            className="p-2 text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Two-Column Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Visual & Technical Specifications Table */}
            <div className="lg:col-span-5 space-y-5">
              <div className="aspect-[4/3] w-full rounded-md overflow-hidden border border-neutral-200 bg-neutral-100">
                {imgFailed ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-neutral-500">
                    <Package className="w-10 h-10 mb-2 text-neutral-400" aria-hidden="true" />
                    <span className="font-mono text-xs font-semibold text-neutral-600">
                      {product.sku}
                    </span>
                  </div>
                ) : (
                  <img
                    src={product.imageUrl}
                    alt={product.name[language]}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              <div className="border border-neutral-200 rounded-md overflow-hidden">
                <div className="px-4 py-2.5 bg-neutral-50 border-b border-neutral-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
                  <h3 className="text-xs font-bold tracking-wide text-neutral-950 uppercase">
                    {t.productModal.specificationsTitle}
                  </h3>
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <tbody className="divide-y divide-neutral-200">
                    {specRows.map((row) => (
                      <tr key={row.label}>
                        <th className="py-2.5 px-4 font-semibold text-neutral-600 bg-white w-2/5 align-top">
                          {row.label}
                        </th>
                        <td className="py-2.5 px-4 font-medium text-neutral-950 bg-white">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Column: Title, Tiered Pricing Table & Live Add-to-Cart Controls */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h2
                    id="product-modal-title"
                    className="text-2xl font-extrabold tracking-tight text-neutral-950 leading-snug"
                  >
                    {product.name[language]}
                  </h2>
                  <p className="text-sm text-neutral-600 leading-relaxed mt-2">
                    {product.description[language]}
                  </p>
                </div>

                {/* 3-Tier Wholesale Pricing Breakdown Table */}
                <div
                  className={`border rounded-md overflow-hidden ${
                    buyerType === 'B2B' ? 'border-orange-300' : 'border-neutral-200'
                  }`}
                >
                  <div
                    className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                      buyerType === 'B2B'
                        ? 'bg-orange-50 border-orange-200'
                        : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <h3 className="text-xs font-bold tracking-wide text-neutral-950 uppercase">
                      {t.productModal.tierPricingTitle}
                    </h3>
                    <div className="flex items-center gap-3">
                      {buyerType === 'B2B' && (
                        <span className="text-[11px] font-bold text-orange-700">
                          {t.productModal.b2bContractBadge}
                        </span>
                      )}
                      <span className="text-xs font-mono font-semibold text-orange-600">
                        {tierLabel(previewLine.appliedTier)}
                      </span>
                    </div>
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 bg-white text-neutral-500">
                        <th className="py-2.5 px-4 font-semibold">{t.productModal.tierHeader}</th>
                        <th className="py-2.5 px-4 font-semibold">
                          {t.productModal.packsRangeHeader}
                        </th>
                        <th className="py-2.5 px-4 font-semibold text-right">
                          {t.productModal.unitPriceHeader}
                        </th>
                        <th className="py-2.5 px-4 font-semibold text-right">
                          {t.productModal.savingsHeader}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {pricingTiers.map((tierInfo) => {
                        const isActive = previewLine.appliedTier === tierInfo.tier;
                        const rangeText =
                          tierInfo.maxPacks === null
                            ? `${tierInfo.minPacks}+ ${t.cart.packs}`
                            : `${tierInfo.minPacks}–${tierInfo.maxPacks} ${t.cart.packs}`;
                        return (
                          <tr
                            key={tierInfo.tier}
                            className={
                              isActive
                                ? 'bg-orange-50/90 text-neutral-950'
                                : 'bg-white text-neutral-700'
                            }
                          >
                            <td className="py-3 px-4 font-semibold">
                              <span>{tierLabel(tierInfo.tier)}</span>
                              {isActive && (
                                <span className="ml-2 text-[11px] font-bold text-orange-600">
                                  · {t.productModal.activeTier}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums">{rangeText}</td>
                            <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-neutral-950">
                              {formatCurrency(tierInfo.unitPrice, language)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                              {tierInfo.savingsPercent > 0 ? (
                                <span className="text-orange-600">-{tierInfo.savingsPercent}%</span>
                              ) : (
                                <span className="text-neutral-400">{t.productModal.standardRate}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Interactive Quantity Selector & Live Total Preview */}
              <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-md space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="modal-pack-quantity"
                      className="block text-xs font-bold text-neutral-800"
                    >
                      {t.productModal.quantityLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isOut || packs <= 1}
                        onClick={() => handlePackChange(packs - 1)}
                        aria-label="Decrease quantity"
                        className="w-9 h-9 inline-flex items-center justify-center bg-white border border-neutral-300 hover:border-neutral-950 disabled:opacity-40 rounded-md transition-colors"
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <input
                        id="modal-pack-quantity"
                        type="number"
                        min={1}
                        max={maxOrderable}
                        disabled={isOut}
                        value={packs}
                        onChange={(e) => handlePackChange(Number(e.target.value))}
                        className="w-24 h-9 px-3 text-center text-sm font-mono font-bold tabular-nums bg-white border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500 disabled:bg-neutral-100"
                      />
                      <button
                        type="button"
                        disabled={isOut || packs >= maxOrderable}
                        onClick={() => handlePackChange(packs + 1)}
                        aria-label="Increase quantity"
                        className="w-9 h-9 inline-flex items-center justify-center bg-white border border-neutral-300 hover:border-neutral-950 disabled:opacity-40 rounded-md transition-colors"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Quick Volume Presets */}
                  <div className="flex items-center gap-1.5 self-start sm:self-end">
                    {[1, 10, 50].map((preset) => {
                      const disabledPreset = isOut || preset > maxOrderable;
                      const selectedPreset = packs === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={disabledPreset}
                          onClick={() => handlePackChange(preset)}
                          className={`px-3 py-2 text-xs font-mono font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 ${
                            selectedPreset
                              ? 'bg-neutral-950 text-white border-neutral-950'
                              : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
                          }`}
                        >
                          {preset}×
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Line Total Breakdown */}
                <div className="pt-4 border-t border-neutral-200 flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-neutral-600">
                      {t.productModal.liveTotal}
                    </p>
                    <p className="text-xs font-mono text-neutral-500 tabular-nums">
                      {packs} × {formatCurrency(previewLine.unitPrice, language)} / {t.catalog.perPack}
                    </p>
                    {previewLine.lineSavings > 0 && (
                      <p className="text-xs font-mono font-semibold text-orange-600 tabular-nums">
                        {t.productModal.savingsApplied}: -{formatCurrency(previewLine.lineSavings, language)}
                      </p>
                    )}
                  </div>

                  <p className="text-3xl font-extrabold font-mono tabular-nums text-neutral-950">
                    {formatCurrency(previewLine.lineTotal, language)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isOut}
                  onClick={handleConfirmAdd}
                  className={`w-full py-3.5 px-6 text-sm font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors ${
                    isOut
                      ? 'bg-neutral-200 text-neutral-500 cursor-not-allowed'
                      : addedFeedback
                      ? 'bg-emerald-600 text-white'
                      : 'bg-orange-500 hover:bg-orange-600 text-white'
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>{t.catalog.added}</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {t.catalog.addToCart} · {formatCurrency(previewLine.lineTotal, language)}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
