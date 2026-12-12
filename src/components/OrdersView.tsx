import { FormEvent, useEffect, useState } from 'react';
import { Building2, Check, FileText, Printer, RotateCcw, User, X } from 'lucide-react';
import { formatCurrency, formatDate, Language, OrderRecord, OrderStatus, validateTaxId } from '../core';
import { TranslationDictionary } from '../i18n/translations';
import { BuyerType, CompanyProfile } from '../state/useStorefront';

interface OrdersViewProps {
  t: TranslationDictionary;
  language: Language;
  buyerType: BuyerType;
  onSelectBuyerType: (type: BuyerType) => void;
  companyProfile: CompanyProfile;
  onSaveCompanyProfile: (profile: CompanyProfile) => void;
  orders: OrderRecord[];
  onReorder: (order: OrderRecord) => void;
}

function statusClass(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.CONFIRMED:
      return 'text-emerald-700';
    case OrderStatus.SHIPPED:
      return 'text-neutral-950';
    case OrderStatus.CANCELLED:
      return 'text-red-600';
    case OrderStatus.PENDING:
    default:
      return 'text-amber-600';
  }
}

/**
 * Dedicated Orders & Account Page (Siparişlerim ve Hesap):
 * Combines the lightweight B2C/B2B Account Mode switcher & optional Company Profile
 * with order history, clean Order & Invoice summary modal, and one-click Re-order.
 */
export function OrdersView({
  t,
  language,
  buyerType,
  onSelectBuyerType,
  companyProfile,
  onSaveCompanyProfile,
  orders,
  onReorder,
}: OrdersViewProps) {
  const [selectedInvoice, setSelectedInvoice] = useState<OrderRecord | null>(null);
  const [companyName, setCompanyName] = useState(companyProfile.companyName);
  const [taxId, setTaxId] = useState(companyProfile.taxId);
  const [deliveryAddress, setDeliveryAddress] = useState(companyProfile.deliveryAddress);
  const [taxError, setTaxError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const isB2B = buyerType === 'B2B';

  useEffect(() => {
    setCompanyName(companyProfile.companyName);
    setTaxId(companyProfile.taxId);
    setDeliveryAddress(companyProfile.deliveryAddress);
  }, [companyProfile]);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const check = validateTaxId(taxId, false, language);
    if (!check.valid) {
      setTaxError(check.error || 'Invalid code');
      return;
    }
    setTaxError(null);
    onSaveCompanyProfile({
      companyName,
      taxId,
      deliveryAddress,
    });
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Page Header */}
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950">
          {t.orders.heading}
        </h1>
        <p className="text-sm text-neutral-600 mt-1">{t.orders.subtitle}</p>
      </div>

      {/* Section 1: Account Mode & Lightweight Company Profile */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-950">{t.account.sectionTitle}</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Mode Toggle Card */}
          <div
            className={`lg:col-span-5 p-6 rounded-lg border flex flex-col justify-between gap-5 ${
              isB2B
                ? 'bg-orange-50/70 border-orange-300'
                : 'bg-neutral-50 border-neutral-200'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600">
                {isB2B ? (
                  <Building2 className="w-4 h-4 text-orange-600" aria-hidden="true" />
                ) : (
                  <User className="w-4 h-4 text-neutral-900" aria-hidden="true" />
                )}
                <span>{t.account.modeLabel}</span>
              </div>
              <p className="text-2xl font-extrabold text-neutral-950">
                {isB2B ? t.customerTypes.corporate : t.customerTypes.individual}
              </p>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {isB2B ? t.account.b2bDesc : t.account.b2cDesc}
              </p>
            </div>

            <div className="pt-2">
              {isB2B ? (
                <button
                  type="button"
                  onClick={() => onSelectBuyerType('B2C')}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-neutral-950 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors cursor-pointer"
                >
                  {t.customerTypes.switchToRetail}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectBuyerType('B2B')}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-md transition-colors cursor-pointer"
                >
                  {t.customerTypes.switchToCorporate}
                </button>
              )}
            </div>
          </div>

          {/* Optional Lightweight Company Profile Form (Zero File Uploads) */}
          <form
            onSubmit={handleSaveProfile}
            noValidate
            className="lg:col-span-7 p-6 bg-white border border-neutral-200 rounded-lg space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-neutral-950">
                {t.account.companyDetailsTitle}
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">{t.account.companyDetailsHint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-company-name"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  {t.cart.companyName}
                </label>
                <input
                  id="profile-company-name"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Horizon Hospitality Group"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-tax-code"
                  className="block text-xs font-semibold text-neutral-700 mb-1"
                >
                  {t.cart.taxId}
                </label>
                <input
                  id="profile-tax-code"
                  type="text"
                  value={taxId}
                  onChange={(e) => {
                    setTaxId(e.target.value);
                    if (taxError) setTaxError(null);
                  }}
                  placeholder="HHG-482910"
                  className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
                {taxError && <p className="text-xs text-red-600 mt-1">{taxError}</p>}
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-delivery-address"
                className="block text-xs font-semibold text-neutral-700 mb-1"
              >
                {t.cart.deliveryAddress}
              </label>
              <input
                id="profile-delivery-address"
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.account.profileSaved}
                </span>
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md transition-colors cursor-pointer"
              >
                {t.account.saveProfile}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Section 2: Order History Table */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-neutral-950">{t.orders.historyHeading}</h2>

        {orders.length === 0 ? (
          <div className="py-16 text-center border border-neutral-200 rounded-lg bg-neutral-50 text-sm text-neutral-600">
            {t.orders.empty}
          </div>
        ) : (
          <div className="overflow-x-auto border border-neutral-200 rounded-lg bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
                  <th className="py-3 px-4">{t.orders.orderId}</th>
                  <th className="py-3 px-4">{t.orders.date}</th>
                  <th className="py-3 px-4">{t.orders.customer}</th>
                  <th className="py-3 px-4">{t.orders.type}</th>
                  <th className="py-3 px-4">{t.orders.status}</th>
                  <th className="py-3 px-4 text-right">{t.orders.total}</th>
                  <th className="py-3 px-4 text-right">{t.orders.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-neutral-950 whitespace-nowrap">
                      {order.id}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-neutral-600 tabular-nums whitespace-nowrap">
                      {formatDate(order.createdAt, language)}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-neutral-950">
                        {order.customer.companyName || order.customer.fullName}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {order.customer.email}
                        {order.customer.taxId ? ` · ${t.orders.taxNumber} ${order.customer.taxId}` : ''}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold">
                      <span
                        className={
                          order.customerType === 'B2B' ? 'text-orange-600' : 'text-neutral-700'
                        }
                      >
                        {order.customerType}
                      </span>
                    </td>
                    <td className={`py-3.5 px-4 text-xs font-semibold ${statusClass(order.status)}`}>
                      {t.statuses[order.status]}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-neutral-950 whitespace-nowrap">
                      {formatCurrency(order.total, language)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(order)}
                          aria-label={`${t.orders.viewInvoice} ${order.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-900 border border-neutral-300 hover:border-neutral-950 rounded-md transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.orders.viewInvoice}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onReorder(order)}
                          aria-label={`${t.orders.reorder} ${order.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.orders.reorder}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Simple Order & Invoice Summary Modal */}
      {selectedInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.orders.invoiceTitle}
          onClick={() => setSelectedInvoice(null)}
        >
          <div
            className="bg-white border border-neutral-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-neutral-950">{t.orders.invoiceTitle}</h2>
                <p className="text-xs font-mono text-neutral-500">
                  {t.orders.invoiceNo}: {selectedInvoice.invoiceNumber} · {t.orders.orderId}:{' '}
                  {selectedInvoice.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                aria-label={t.orders.close}
                className="p-2 text-neutral-500 hover:text-neutral-950 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm pb-5 border-b border-neutral-200">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-neutral-500">{t.orders.billTo}</p>
                  <p className="font-bold text-neutral-950">
                    {selectedInvoice.customer.companyName || selectedInvoice.customer.fullName}
                  </p>
                  <p className="text-neutral-600">{selectedInvoice.customer.fullName}</p>
                  <p className="text-neutral-600 font-mono text-xs">
                    {selectedInvoice.customer.email}
                  </p>
                  <p className="text-neutral-600 font-mono text-xs">
                    {selectedInvoice.customer.phone}
                  </p>
                  {selectedInvoice.customer.taxId && (
                    <p className="text-neutral-950 font-mono text-xs font-semibold pt-1">
                      {t.orders.taxNumber}: {selectedInvoice.customer.taxId}
                    </p>
                  )}
                </div>

                <div className="space-y-1 sm:text-right">
                  <p className="text-xs font-semibold text-neutral-500">{t.orders.delivery}</p>
                  <p className="text-neutral-700">{selectedInvoice.customer.deliveryAddress}</p>
                  <p className="text-xs font-mono text-neutral-500">
                    {selectedInvoice.customer.deliveryTimeSlot}
                  </p>
                  <p className="text-xs font-semibold text-neutral-700 pt-2">
                    {t.orders.payment}: {t.payments[selectedInvoice.paymentMethod]}
                  </p>
                </div>
              </div>

              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs font-semibold text-neutral-500">
                    <th className="py-2">{t.orders.itemCol}</th>
                    <th className="py-2 text-right">{t.orders.qtyCol}</th>
                    <th className="py-2 text-right">{t.orders.unitCol}</th>
                    <th className="py-2 text-right">{t.orders.lineTotalCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {selectedInvoice.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="py-3">
                        <p className="font-semibold text-neutral-950">{item.name[language]}</p>
                        <p className="text-xs font-mono text-neutral-500">
                          {item.sku} · {item.appliedTier}
                        </p>
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums">{item.packs}</td>
                      <td className="py-3 text-right font-mono tabular-nums">
                        {formatCurrency(item.unitPrice, language)}
                      </td>
                      <td className="py-3 text-right font-mono font-semibold tabular-nums">
                        {formatCurrency(item.lineTotal, language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-neutral-200 pt-4 space-y-1.5 text-sm max-w-xs ml-auto">
                <div className="flex justify-between text-neutral-600">
                  <span>{t.cart.subtotal}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(selectedInvoice.subtotal, language)}
                  </span>
                </div>
                {selectedInvoice.totalSavings > 0 && (
                  <div className="flex justify-between text-orange-600 font-semibold">
                    <span>{t.cart.bulkSavings}</span>
                    <span className="font-mono tabular-nums">
                      -{formatCurrency(selectedInvoice.totalSavings, language)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-neutral-600">
                  <span>{t.cart.vat}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(selectedInvoice.vatAmount, language)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-neutral-950 pt-2 border-t border-neutral-200">
                  <span>{t.cart.total}</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(selectedInvoice.total, language)}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 flex items-center justify-end gap-3 bg-neutral-50">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-neutral-950 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.orders.printInvoice}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md cursor-pointer"
              >
                {t.orders.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
