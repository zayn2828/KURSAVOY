import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  FileJson,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  BaseProduct,
  formatCurrency,
  formatDate,
  Language,
  LogEntry,
  LogLevel,
  LowStockAlert,
  OrderRecord,
  OrderStatus,
  ProductCategory,
  validateEmail,
  validatePhone,
  validateSku,
  validateTaxId,
  VALIDATION_PATTERNS,
} from '../core';
import { BinaryPreview } from '../state/useAdminStore';
import { TranslationDictionary } from '../i18n/translations';

interface AdminViewProps {
  t: TranslationDictionary;
  language: Language;
  products: BaseProduct[];
  orders: OrderRecord[];
  lowStockAlerts: LowStockAlert[];
  logs: LogEntry[];
  binaryPreview: BinaryPreview;
  onClearLogs: () => Promise<void>;
  onDownloadLogs: () => Promise<void>;
  onExportJson: () => Promise<void>;
  onExportBinary: () => Promise<void>;
  onImportJson: (rawJson: string) => Promise<{ ok: boolean; error?: string }>;
  onImportBinary: (bytes: ArrayBuffer) => Promise<{ ok: boolean; error?: string }>;
}

type AdminSubTab = 'overview' | 'logs' | 'serialization' | 'architecture' | 'validation';

export function AdminView({
  t,
  language,
  products,
  orders,
  lowStockAlerts,
  logs,
  binaryPreview,
  onClearLogs,
  onDownloadLogs,
  onExportJson,
  onExportBinary,
  onImportJson,
  onImportBinary,
}: AdminViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('overview');

  // Interactive Regex validator state
  const [emailInput, setEmailInput] = useState('orders@titanzambalaj.com');
  const [phoneInput, setPhoneInput] = useState('+905324451120');
  const [taxInput, setTaxInput] = useState('4829103746');
  const [skuInput, setSkuInput] = useState('TIT-FC-101');

  // Serialization feedback
  const [serialStatus, setSerialStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const binInputRef = useRef<HTMLInputElement | null>(null);

  const analytics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== OrderStatus.CANCELLED);
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const b2bRevenue = activeOrders
      .filter((o) => o.customerType === 'B2B')
      .reduce((sum, o) => sum + o.total, 0);
    const b2cRevenue = activeOrders
      .filter((o) => o.customerType === 'B2C')
      .reduce((sum, o) => sum + o.total, 0);

    const categoryTotals: Record<ProductCategory, number> = {
      [ProductCategory.FOOD_CONTAINERS]: 0,
      [ProductCategory.PAPER_CUPS]: 0,
      [ProductCategory.MEDICAL_GLOVES]: 0,
      [ProductCategory.HYGIENE_CLEANING]: 0,
      [ProductCategory.PACKAGING]: 0,
      [ProductCategory.TRASH_BAGS]: 0,
    };

    for (const order of activeOrders) {
      for (const item of order.items) {
        const prod = products.find((p) => p.id === item.productId);
        if (prod) {
          categoryTotals[prod.category] += item.lineTotal;
        }
      }
    }

    const maxCategoryVal = Math.max(1, ...Object.values(categoryTotals));
    const b2bPercent = totalRevenue > 0 ? Math.round((b2bRevenue / totalRevenue) * 100) : 0;
    const b2cPercent = totalRevenue > 0 ? 100 - b2bPercent : 0;

    return {
      totalRevenue,
      activeOrderCount: activeOrders.length,
      b2bRevenue,
      b2cRevenue,
      b2bPercent,
      b2cPercent,
      categoryTotals,
      maxCategoryVal,
    };
  }, [orders, products]);

  const emailRes = validateEmail(emailInput, language);
  const phoneRes = validatePhone(phoneInput, language);
  const taxRes = validateTaxId(taxInput, true, language);
  const skuRes = validateSku(skuInput, language);

  const handleImportJsonFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await onImportJson(text);
      if (result.ok) {
        setSerialStatus({ type: 'success', message: `${t.system.importSuccess} · JSON` });
      } else {
        setSerialStatus({
          type: 'error',
          message: `${t.system.importError} ${result.error ?? 'Invalid JSON'}`,
        });
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleImportBinaryFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const result = await onImportBinary(buffer);
      if (result.ok) {
        setSerialStatus({ type: 'success', message: `${t.system.importSuccess} · TTNZ Binary` });
      } else {
        setSerialStatus({
          type: 'error',
          message: `${t.system.importError} ${result.error ?? 'Invalid Binary'}`,
        });
      }
    } finally {
      e.target.value = '';
    }
  };

  const tabs: Array<{ id: AdminSubTab; label: string }> = [
    { id: 'overview', label: t.system.tabAnalytics },
    { id: 'logs', label: t.system.tabLogs },
    { id: 'serialization', label: t.system.tabSerialization },
    { id: 'architecture', label: t.system.tabArchitecture },
    { id: 'validation', label: t.system.tabValidation },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-950">{t.admin.heading}</h1>
        <p className="text-sm text-neutral-600 mt-1">{t.admin.subtitle}</p>
      </div>

      {/* Sub-navigation Tabs */}
      <div role="tablist" className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-neutral-950 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Sub-tab 1: Analytics Overview */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white border border-neutral-200 rounded-lg">
              <p className="text-xs font-semibold text-neutral-500">{t.admin.totalRevenue}</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-neutral-950 mt-2">
                {formatCurrency(analytics.totalRevenue, language)}
              </p>
            </div>
            <div className="p-5 bg-white border border-neutral-200 rounded-lg">
              <p className="text-xs font-semibold text-neutral-500">{t.admin.confirmedOrders}</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-neutral-950 mt-2">
                {analytics.activeOrderCount}
              </p>
            </div>
            <div className="p-5 bg-white border border-neutral-200 rounded-lg">
              <p className="text-xs font-semibold text-neutral-500">{t.admin.activeSkus}</p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-neutral-950 mt-2">
                {products.length}
              </p>
            </div>
            <div className="p-5 bg-white border border-neutral-200 rounded-lg">
              <p className="text-xs font-semibold text-neutral-500">{t.admin.lowStockSkus}</p>
              <p
                className={`text-2xl font-extrabold font-mono tabular-nums mt-2 ${
                  lowStockAlerts.length > 0 ? 'text-orange-600' : 'text-emerald-700'
                }`}
              >
                {lowStockAlerts.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 p-6 bg-white border border-neutral-200 rounded-lg space-y-5">
              <h2 className="text-base font-bold text-neutral-950">{t.admin.revenueByCategory}</h2>
              <div className="space-y-4">
                {Object.values(ProductCategory).map((category) => {
                  const amount = analytics.categoryTotals[category];
                  const widthPct = Math.max(2, Math.round((amount / analytics.maxCategoryVal) * 100));
                  return (
                    <div key={category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-neutral-800">{t.categories[category]}</span>
                        <span className="font-mono font-bold tabular-nums text-neutral-950">
                          {formatCurrency(amount, language)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-neutral-100 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-orange-500 transition-all duration-300"
                          style={{ width: `${amount > 0 ? widthPct : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 p-6 bg-white border border-neutral-200 rounded-lg space-y-5">
              <h2 className="text-base font-bold text-neutral-950">{t.admin.channelSplit}</h2>
              <div className="w-full h-4 bg-neutral-200 rounded-sm overflow-hidden flex">
                <div
                  className="h-full bg-neutral-950"
                  style={{ width: `${analytics.b2bPercent}%` }}
                />
                <div
                  className="h-full bg-orange-500"
                  style={{ width: `${analytics.b2cPercent}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-neutral-200">
                <div>
                  <p className="text-xs font-semibold text-neutral-600">{t.admin.b2bShare}</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-neutral-950 mt-1">
                    {formatCurrency(analytics.b2bRevenue, language)}
                  </p>
                  <p className="text-xs font-mono text-neutral-500 tabular-nums mt-0.5">
                    {analytics.b2bPercent}%
                  </p>
                </div>
                <div className="border-l border-neutral-200 pl-6">
                  <p className="text-xs font-semibold text-orange-600">{t.admin.b2cShare}</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-neutral-950 mt-1">
                    {formatCurrency(analytics.b2cRevenue, language)}
                  </p>
                  <p className="text-xs font-mono text-neutral-500 tabular-nums mt-0.5">
                    {analytics.b2cPercent}%
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 bg-white border border-neutral-200 rounded-lg space-y-4">
            <h2 className="text-base font-bold text-neutral-950">{t.admin.lowStockPriority}</h2>
            {lowStockAlerts.length === 0 ? (
              <p className="text-sm text-neutral-600">{t.admin.allStockHealthy}</p>
            ) : (
              <div className="divide-y divide-neutral-200">
                {lowStockAlerts.map((alert) => (
                  <div key={alert.id} className="py-3 flex items-center justify-between gap-4 text-sm">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-neutral-950">
                          {alert.productName[language]}
                        </p>
                        <p className="text-xs font-mono text-neutral-500">{alert.sku}</p>
                      </div>
                    </div>
                    <p className="font-mono text-xs font-bold tabular-nums text-amber-700">
                      {alert.remainingStock} / {alert.threshold} {t.cart.packs}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 2: Structured System Logs */}
      {subTab === 'logs' && (
        <div className="p-6 bg-white border border-neutral-200 rounded-lg space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-neutral-950">
              {t.system.logsTitle} · <span className="font-mono tabular-nums">{logs.length}</span>
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onDownloadLogs}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.system.downloadLogs}</span>
              </button>
              <button
                type="button"
                onClick={onClearLogs}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-neutral-700 border border-neutral-300 hover:border-neutral-950 rounded-md"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.system.clearLogs}</span>
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto border border-neutral-200 rounded-md bg-neutral-950 text-neutral-100 p-4 font-mono text-xs space-y-2">
            {logs.length === 0 ? (
              <p className="text-neutral-400">No log entries recorded.</p>
            ) : (
              logs.map((entry) => (
                <div key={entry.id} className="leading-relaxed border-b border-neutral-800 pb-1.5">
                  <span className="text-neutral-400">{formatDate(entry.timestamp, language, true)}</span>{' '}
                  <span
                    className={
                      entry.level === LogLevel.ERROR
                        ? 'text-red-400 font-bold'
                        : entry.level === LogLevel.WARN
                        ? 'text-amber-400 font-bold'
                        : entry.level === LogLevel.AUDIT
                        ? 'text-orange-400 font-bold'
                        : 'text-emerald-400 font-bold'
                    }
                  >
                    [{entry.level}]
                  </span>{' '}
                  <span className="text-neutral-300">
                    [{entry.module}:{entry.action}]
                  </span>{' '}
                  <span>{entry.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 3: JSON & Custom Binary Serialization */}
      {subTab === 'serialization' && (
        <div className="p-6 bg-white border border-neutral-200 rounded-lg space-y-6">
          <h2 className="text-base font-bold text-neutral-950">{t.system.serializationTitle}</h2>

          {serialStatus && (
            <div
              role="status"
              className={`p-3.5 rounded-md border text-xs font-semibold ${
                serialStatus.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {serialStatus.message}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-neutral-200">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-neutral-950">
                <FileJson className="w-4 h-4 text-orange-500" aria-hidden="true" />
                <span>JSON Format</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onExportJson}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-neutral-950 hover:bg-orange-500 rounded-md"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.system.exportJson}</span>
                </button>
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-900 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.system.importJson}</span>
                </button>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJsonFile}
                  className="sr-only"
                />
              </div>
            </div>

            <div className="space-y-3 md:border-l md:border-neutral-200 md:pl-8">
              <div className="flex items-center gap-2 text-sm font-bold text-neutral-950">
                <FileCode2 className="w-4 h-4 text-orange-500" aria-hidden="true" />
                <span>Custom TTNZ Binary Format</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onExportBinary}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-md"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.system.exportBinary}</span>
                </button>
                <button
                  type="button"
                  onClick={() => binInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-900 bg-white border border-neutral-300 hover:border-neutral-950 rounded-md"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.system.importBinary}</span>
                </button>
                <input
                  ref={binInputRef}
                  type="file"
                  accept=".bin,application/octet-stream"
                  onChange={handleImportBinaryFile}
                  className="sr-only"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-neutral-700">{t.system.binaryPreview}</span>
              <span className="font-mono tabular-nums text-neutral-500">
                {binaryPreview.byteLength} {t.system.bytesLabel}
              </span>
            </div>
            <div className="p-4 bg-neutral-950 text-orange-400 font-mono text-xs rounded-md overflow-x-auto">
              {binaryPreview.hex}
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 4: OOP & Design Patterns */}
      {subTab === 'architecture' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 bg-white border border-neutral-200 rounded-lg divide-y divide-neutral-200">
            <div className="pb-4">
              <h2 className="text-base font-bold text-neutral-950">{t.system.oopTitle}</h2>
            </div>
            <div className="py-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">User Hierarchy</p>
              <p className="font-mono text-xs font-bold text-neutral-950">
                BaseUser → RetailCustomer · WholesaleCustomer · OperatorUser · WarehouseManager · AdminUser
              </p>
              <p className="text-xs text-neutral-600">
                src/core/models/User.ts · Abstraction, Encapsulation, Inheritance, Polymorphism
              </p>
            </div>
            <div className="py-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">Product Hierarchy</p>
              <p className="font-mono text-xs font-bold text-neutral-950">
                BaseProduct → FoodContainerProduct · BeverageCupProduct · MedicalHygieneProduct · PackagingSupplyProduct
              </p>
              <p className="text-xs text-neutral-600">
                src/core/models/Product.ts · ProductFactory + polymorphic compliance standards
              </p>
            </div>
            <div className="pt-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">Order Aggregate</p>
              <p className="font-mono text-xs font-bold text-neutral-950">
                Order · Pending → Confirmed → Shipped / Cancelled
              </p>
              <p className="text-xs text-neutral-600">
                src/core/models/Order.ts · Encapsulated status transitions & immutable invoice lines
              </p>
            </div>
          </div>

          <div className="p-6 bg-white border border-neutral-200 rounded-lg divide-y divide-neutral-200">
            <div className="pb-4">
              <h2 className="text-base font-bold text-neutral-950">{t.system.patternsTitle}</h2>
            </div>
            <div className="py-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">{t.system.activeStrategy}</p>
              <p className="font-mono text-xs font-bold text-orange-600">
                PricingContext · Retail / Tier 1 10-49 / Tier 2 50+
              </p>
              <p className="text-xs text-neutral-600">
                src/core/patterns/PricingStrategy.ts · 3-tier Strategy pattern + live Product Modal previews
              </p>
            </div>
            <div className="py-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">{t.system.observerCount}</p>
              <p className="font-mono text-xs font-bold text-neutral-950">
                InventoryRepository · LowStockAlertObserver + AuditLogObserver
              </p>
              <p className="text-xs text-neutral-600">
                src/core/patterns/InventoryRepository.ts · Shared backend repository syncing Storefront and Local Admin
              </p>
            </div>
            <div className="py-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">Resources & Custom Library</p>
              <p className="font-mono text-xs font-bold text-neutral-950">
                /resources/i18n · /resources/config · packages/titanz-core
              </p>
              <p className="text-xs text-neutral-600">
                Full JSDoc across @titanz/core + npm run package:dist builds a distributable .tgz bundle
              </p>
            </div>
            <div className="pt-4 space-y-1">
              <p className="text-xs font-semibold text-neutral-500">Dual-Server Isolation</p>
              <p className="font-mono text-xs font-bold text-neutral-950">
                Storefront :3000 + Localhost Admin 127.0.0.1:3001
              </p>
              <p className="text-xs text-neutral-600">
                server.ts · Shared data/store.json persistence & memory-only Bearer admin auth
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 5: Interactive Regex Validator */}
      {subTab === 'validation' && (
        <div className="p-6 bg-white border border-neutral-200 rounded-lg space-y-5">
          <h2 className="text-base font-bold text-neutral-950">{t.system.validatorTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                id: 'regex-email',
                label: t.system.testEmail,
                pattern: VALIDATION_PATTERNS.email.source,
                value: emailInput,
                onChange: setEmailInput,
                result: emailRes,
              },
              {
                id: 'regex-phone',
                label: t.system.testPhone,
                pattern: VALIDATION_PATTERNS.phone.source,
                value: phoneInput,
                onChange: setPhoneInput,
                result: phoneRes,
              },
              {
                id: 'regex-tax',
                label: t.system.testTaxId,
                pattern: VALIDATION_PATTERNS.taxId.source,
                value: taxInput,
                onChange: setTaxInput,
                result: taxRes,
              },
              {
                id: 'regex-sku',
                label: t.system.testSku,
                pattern: VALIDATION_PATTERNS.sku.source,
                value: skuInput,
                onChange: setSkuInput,
                result: skuRes,
              },
            ].map((field) => (
              <div key={field.id} className="space-y-2 pb-4 border-b border-neutral-200 md:border-b-0">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={field.id} className="text-xs font-bold text-neutral-900">
                    {field.label}
                  </label>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      field.result.valid ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {field.result.valid ? (
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {field.result.valid ? t.system.validBadge : t.system.invalidBadge}
                  </span>
                </div>
                <input
                  id={field.id}
                  type="text"
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                />
                <p className="text-[11px] font-mono text-neutral-500 break-all">{field.pattern}</p>
                {!field.result.valid && field.result.error && (
                  <p className="text-xs text-red-600">{field.result.error}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
