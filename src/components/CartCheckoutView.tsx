import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  BaseUser,
  formatCurrency,
  Language,
  OrderCustomerDetails,
  OrderRecord,
  PaymentMethod,
  PricingSummary,
  RetailCustomer,
  validateEmail,
  validatePhone,
  validateTaxId,
  WholesaleCustomer,
} from '../core';
import { TranslationDictionary } from '../i18n/translations';
import { BuyerType, CompanyProfile } from '../state/useStorefront';

interface CartCheckoutViewProps {
  t: TranslationDictionary;
  language: Language;
  buyerType: BuyerType;
  onSelectBuyerType: (type: BuyerType) => void;
  companyProfile: CompanyProfile;
  currentUser: BaseUser;
  pricing: PricingSummary;
  onUpdatePacks: (productId: string, packs: number) => void;
  onRemoveItem: (productId: string) => void;
  onPlaceOrder: (
    customer: OrderCustomerDetails,
    paymentMethod: PaymentMethod,
    selectedBuyerType: BuyerType
  ) => Promise<OrderRecord>;
  onValidationError: (field: string, errorMessage: string) => void;
  onNavigateCatalog: () => void;
  onNavigateOrders: () => void;
}

const DELIVERY_SLOTS = ['09:00 - 12:00', '12:00 - 15:00', '15:00 - 18:00', '18:00 - 21:00'];

/**
 * Dedicated Cart & Checkout Page (Sepet ve Sipariş):
 * Full-page 2-column layout with automatic 3-tier pricing, B2C/B2B mode toggle,
 * and lightweight optional company details (zero file uploads or heavy compliance forms).
 */
export function CartCheckoutView({
  t,
  language,
  buyerType,
  onSelectBuyerType,
  companyProfile,
  currentUser,
  pricing,
  onUpdatePacks,
  onRemoveItem,
  onPlaceOrder,
  onValidationError,
  onNavigateCatalog,
  onNavigateOrders,
}: CartCheckoutViewProps) {
  const isB2B = buyerType === 'B2B';

  const [fullName, setFullName] = useState(currentUser.fullName);
  const [companyName, setCompanyName] = useState(isB2B ? companyProfile.companyName : '');
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone);
  const [taxId, setTaxId] = useState(isB2B ? companyProfile.taxId : '');
  const [deliveryAddress, setDeliveryAddress] = useState(
    isB2B && companyProfile.deliveryAddress
      ? companyProfile.deliveryAddress
      : currentUser instanceof WholesaleCustomer || currentUser instanceof RetailCustomer
      ? currentUser.defaultAddress
      : '450 Harbor Commerce Park, Suite 12'
  );
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState(DELIVERY_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    isB2B ? PaymentMethod.BANK_TRANSFER : PaymentMethod.CREDIT_CARD
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    setFullName(currentUser.fullName);
    setEmail(currentUser.email);
    setPhone(currentUser.phone);
    if (buyerType === 'B2B') {
      setCompanyName(companyProfile.companyName);
      setTaxId(companyProfile.taxId);
      setDeliveryAddress(
        companyProfile.deliveryAddress ||
          (currentUser instanceof WholesaleCustomer ? currentUser.defaultAddress : '')
      );
      setPaymentMethod(PaymentMethod.BANK_TRANSFER);
    } else {
      setCompanyName('');
      setTaxId('');
      setDeliveryAddress(
        currentUser instanceof RetailCustomer ? currentUser.defaultAddress : ''
      );
      setPaymentMethod(PaymentMethod.CREDIT_CARD);
    }
    setErrors({});
    setSubmitError(null);
  }, [currentUser, buyerType, companyProfile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const nextErrors: Record<string, string> = {};

    if (!fullName.trim()) {
      nextErrors.fullName =
        language === Language.TR
          ? 'Ad soyad zorunludur.'
          : language === Language.RU
          ? 'Введите ФИО.'
          : 'Full name is required.';
    }
    if (!deliveryAddress.trim()) {
      nextErrors.deliveryAddress =
        language === Language.TR
          ? 'Teslimat adresi zorunludur.'
          : language === Language.RU
          ? 'Введите адрес доставки.'
          : 'Delivery address is required.';
    }

    const emailRes = validateEmail(email, language);
    if (!emailRes.valid && emailRes.error) {
      nextErrors.email = emailRes.error;
      onValidationError('email', emailRes.error);
    }

    const phoneRes = validatePhone(phone, language);
    if (!phoneRes.valid && phoneRes.error) {
      nextErrors.phone = phoneRes.error;
      onValidationError('phone', phoneRes.error);
    }

    // Company / Tax Code is always optional in lightweight B2B mode, validated via regex when entered
    const taxRes = validateTaxId(taxId, false, language);
    if (!taxRes.valid && taxRes.error) {
      nextErrors.taxId = taxRes.error;
      onValidationError('taxId', taxRes.error);
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const order = await onPlaceOrder(
        {
          fullName: fullName.trim(),
          companyName: isB2B ? companyName.trim() || undefined : undefined,
          email: email.trim(),
          phone: phone.trim(),
          taxId: isB2B ? taxId.trim() || undefined : undefined,
          deliveryAddress: deliveryAddress.trim(),
          deliveryTimeSlot,
        },
        paymentMethod,
        buyerType
      );
      setPlacedOrder(order);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.cart.submitError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
            {t.cart.title}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">{t.cart.subtitle}</p>
        </div>
        <p className="text-xs font-mono text-neutral-600">
          {t.cart.pricingTier}:{' '}
          <span className="font-bold text-orange-600">{pricing.strategyName}</span>
        </p>
      </div>

      {/* Confirmation State */}
      {placedOrder ? (
        <div className="max-w-2xl mx-auto py-10 px-6 sm:px-10 border border-neutral-200 rounded-lg bg-white text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold text-neutral-950">
              {t.cart.orderSuccessTitle}
            </h2>
            <p className="text-sm text-neutral-600">{t.cart.orderSuccessBody}</p>
          </div>

          <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-md text-left text-xs font-mono space-y-2 max-w-md mx-auto">
            <div className="flex justify-between">
              <span className="text-neutral-500">{t.orders.orderId}</span>
              <strong className="text-neutral-950">{placedOrder.id}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">{t.orders.invoiceNo}</span>
              <strong className="text-neutral-950">{placedOrder.invoiceNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">{t.orders.type}</span>
              <strong className="text-orange-600">{placedOrder.customerType}</strong>
            </div>
            {placedOrder.customer.companyName && (
              <div className="flex justify-between">
                <span className="text-neutral-500">{t.cart.companyName}</span>
                <strong className="text-neutral-950">{placedOrder.customer.companyName}</strong>
              </div>
            )}
            {placedOrder.totalSavings > 0 && (
              <div className="flex justify-between text-orange-600">
                <span>{t.cart.bulkSavings}</span>
                <strong>-{formatCurrency(placedOrder.totalSavings, language)}</strong>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm">
              <span className="text-neutral-700 font-semibold">{t.orders.total}</span>
              <strong className="text-neutral-950">{formatCurrency(placedOrder.total, language)}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onNavigateOrders}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md transition-colors cursor-pointer"
            >
              {t.cart.viewOrders}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlacedOrder(null);
                onNavigateCatalog();
              }}
              className="px-5 py-2.5 text-sm font-semibold text-neutral-950 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors cursor-pointer"
            >
              {t.cart.continueShopping}
            </button>
          </div>
        </div>
      ) : pricing.items.length === 0 ? (
        <div className="py-16 px-6 text-center border border-neutral-200 rounded-lg bg-neutral-50 space-y-4">
          <ShoppingBag className="w-10 h-10 text-neutral-400 mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-neutral-950">{t.cart.emptyTitle}</h2>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">{t.cart.emptySubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-md transition-colors cursor-pointer"
          >
            <span>{t.cart.browseCatalog}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Cart Items + Price Totals */}
          <div className="lg:col-span-7 space-y-6">
            {isB2B && (
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-md flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs font-semibold text-orange-800">
                  <Building2 className="w-4 h-4 text-orange-600 shrink-0" aria-hidden="true" />
                  <span>{t.customerTypes.b2bActiveNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectBuyerType('B2C')}
                  className="text-xs font-semibold text-neutral-900 underline hover:text-orange-600 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.customerTypes.switchToRetail}
                </button>
              </div>
            )}

            <div className="border border-neutral-200 rounded-lg bg-white divide-y divide-neutral-200">
              {pricing.items.map((item) => (
                <div key={item.productId} className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-base font-bold text-neutral-950">{item.name[language]}</p>
                    <p className="text-xs text-neutral-500 font-mono">
                      {item.sku} ·{' '}
                      <span
                        className={
                          item.appliedTier === 'wholesale_tier2' ||
                          item.appliedTier === 'wholesale'
                            ? 'text-orange-600 font-semibold'
                            : 'text-neutral-600'
                        }
                      >
                        {item.appliedTier === 'wholesale_tier2'
                          ? t.cart.wholesaleTier2
                          : item.appliedTier === 'wholesale'
                          ? t.cart.wholesaleTier
                          : t.cart.retailTier}
                      </span>{' '}
                      · {formatCurrency(item.unitPrice, language)} / {t.catalog.perPack}
                    </p>
                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        aria-label={`Decrease packs for ${item.sku}`}
                        onClick={() => onUpdatePacks(item.productId, item.packs - 1)}
                        className="w-8 h-8 inline-flex items-center justify-center border border-neutral-300 rounded-md hover:border-neutral-950 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="w-12 text-center text-sm font-mono tabular-nums font-bold">
                        {item.packs}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase packs for ${item.sku}`}
                        onClick={() => onUpdatePacks(item.productId, item.packs + 1)}
                        className="w-8 h-8 inline-flex items-center justify-center border border-neutral-300 rounded-md hover:border-neutral-950 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`${t.cart.remove} ${item.sku}`}
                        onClick={() => onRemoveItem(item.productId)}
                        className="ml-3 text-xs text-neutral-500 hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.cart.remove}</span>
                      </button>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-base font-extrabold font-mono tabular-nums text-neutral-950">
                      {formatCurrency(item.lineTotal, language)}
                    </p>
                    {item.lineSavings > 0 && (
                      <p className="text-xs font-mono font-semibold tabular-nums text-orange-600 mt-0.5">
                        -{formatCurrency(item.lineSavings, language)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Totals Summary Card */}
            <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-lg space-y-2.5 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>{t.cart.subtotal}</span>
                <span className="font-mono tabular-nums">{formatCurrency(pricing.subtotal, language)}</span>
              </div>
              {pricing.totalSavings > 0 && (
                <div className="flex justify-between text-orange-600 font-semibold">
                  <span>{t.cart.bulkSavings}</span>
                  <span className="font-mono tabular-nums">
                    -{formatCurrency(pricing.totalSavings, language)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>{t.cart.vat}</span>
                <span className="font-mono tabular-nums">{formatCurrency(pricing.vatAmount, language)}</span>
              </div>
              <div className="flex justify-between text-lg font-extrabold text-neutral-950 pt-3 border-t border-neutral-200">
                <span>{t.cart.total}</span>
                <span className="font-mono tabular-nums">{formatCurrency(pricing.total, language)}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Delivery & Lightweight B2B/B2C Form */}
          <div className="lg:col-span-5 border border-neutral-200 rounded-lg bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200">
              <h2 className="text-base font-bold text-neutral-950">{t.cart.checkoutHeading}</h2>
              <div
                role="group"
                aria-label={t.cart.buyerType}
                className="inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectBuyerType('B2C')}
                  aria-pressed={!isB2B}
                  className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    !isB2B ? 'bg-neutral-950 text-white' : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {t.customerTypes.individual}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectBuyerType('B2B')}
                  aria-pressed={isB2B}
                  className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    isB2B ? 'bg-orange-500 text-white' : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {t.customerTypes.corporate}
                </button>
              </div>
            </div>

            {isB2B && (
              <p className="text-xs text-neutral-600 bg-orange-50/70 border border-orange-200 rounded-md p-3">
                {t.cart.b2bNote}
              </p>
            )}

            {submitError && (
              <p role="alert" className="text-xs text-red-600 font-semibold">
                {submitError}
              </p>
            )}

            <form id="checkout-form" onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  {t.cart.fullName}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
                {errors.fullName && (
                  <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>
                )}
              </div>

              {isB2B && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-company"
                      className="block text-xs font-semibold text-neutral-700 mb-1"
                    >
                      {t.cart.companyNameOptional}
                    </label>
                    <input
                      id="checkout-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Horizon Hospitality"
                      className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-tax"
                      className="block text-xs font-semibold text-neutral-700 mb-1"
                    >
                      {t.cart.taxIdOptional}
                    </label>
                    <input
                      id="checkout-tax"
                      type="text"
                      value={taxId}
                      onChange={(e) => setTaxId(e.target.value)}
                      placeholder="HHG-482910"
                      className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                    />
                    {errors.taxId && <p className="text-xs text-red-600 mt-1">{errors.taxId}</p>}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="checkout-email"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t.cart.email}
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                  {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t.cart.phone}
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                  {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                </div>
              </div>

              <div>
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  {t.cart.deliveryAddress}
                </label>
                <textarea
                  id="checkout-address"
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
                {errors.deliveryAddress && (
                  <p className="text-xs text-red-600 mt-1">{errors.deliveryAddress}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="checkout-slot"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t.cart.deliverySlot}
                  </label>
                  <select
                    id="checkout-slot"
                    value={deliveryTimeSlot}
                    onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="checkout-payment"
                    className="block text-xs font-semibold text-neutral-700 mb-1"
                  >
                    {t.cart.paymentMethod}
                  </label>
                  <select
                    id="checkout-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  >
                    {Object.values(PaymentMethod).map((method) => (
                      <option key={method} value={method}>
                        {t.payments[method]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                {submitting
                  ? t.cart.placingOrder
                  : `${t.cart.placeOrder} · ${formatCurrency(pricing.total, language)}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
