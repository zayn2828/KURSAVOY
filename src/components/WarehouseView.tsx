import { FormEvent, useState } from 'react';
import { AlertTriangle, Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  BaseProduct,
  formatCurrency,
  Language,
  LowStockAlert,
  ProductCategory,
  ProductDTO,
  STORE_IMAGES,
  validateSku,
} from '../core';
import { TranslationDictionary } from '../i18n/translations';

interface WarehouseViewProps {
  t: TranslationDictionary;
  language: Language;
  products: BaseProduct[];
  lowStockAlerts: LowStockAlert[];
  onAdjustStock: (
    productId: string,
    delta: number,
    reason: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveProduct: (dto: ProductDTO, isEdit: boolean) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProduct: (productId: string) => Promise<{ ok: boolean; error?: string }>;
}

function defaultImageForCategory(category: ProductCategory): string {
  switch (category) {
    case ProductCategory.FOOD_CONTAINERS:
      return STORE_IMAGES.foodContainers;
    case ProductCategory.PAPER_CUPS:
      return STORE_IMAGES.paperCups;
    case ProductCategory.MEDICAL_GLOVES:
      return STORE_IMAGES.medicalGloves;
    case ProductCategory.HYGIENE_CLEANING:
      return STORE_IMAGES.hygieneCleaning;
    case ProductCategory.PACKAGING:
    case ProductCategory.TRASH_BAGS:
    default:
      return STORE_IMAGES.packagingBags;
  }
}

export function WarehouseView({
  t,
  language,
  products,
  lowStockAlerts,
  onAdjustStock,
  onSaveProduct,
  onDeleteProduct,
}: WarehouseViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sku, setSku] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameTr, setNameTr] = useState('');
  const [nameRu, setNameRu] = useState('');
  const [category, setCategory] = useState<ProductCategory>(ProductCategory.FOOD_CONTAINERS);
  const [material, setMaterial] = useState('PP');
  const [sizeVolume, setSizeVolume] = useState('500 ml');
  const [color, setColor] = useState('Black');
  const [packQuantity, setPackQuantity] = useState(50);
  const [cartonQuantity, setCartonQuantity] = useState(10);
  const [safetyRating, setSafetyRating] = useState('Food-Contact Safe');
  const [retailPrice, setRetailPrice] = useState(14.5);
  const [wholesalePrice, setWholesalePrice] = useState(11.0);
  const [wholesaleTier2Price, setWholesaleTier2Price] = useState(9.6);
  const [stockCount, setStockCount] = useState(40);
  const [lowStockThreshold, setLowStockThreshold] = useState(15);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Inline delete confirmation (zero browser confirm dialogs)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingId(null);
    setSku('TIT-PK-701');
    setNameEn('');
    setNameTr('');
    setNameRu('');
    setCategory(ProductCategory.PACKAGING);
    setMaterial('Kraft Board');
    setSizeVolume('800 ml');
    setColor('Natural Kraft');
    setPackQuantity(50);
    setCartonQuantity(10);
    setSafetyRating('Commercial Grade · Food Safe');
    setRetailPrice(15.0);
    setWholesalePrice(11.5);
    setWholesaleTier2Price(9.9);
    setStockCount(40);
    setLowStockThreshold(15);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: BaseProduct) => {
    setEditingId(product.id);
    setSku(product.sku);
    setNameEn(product.name.en);
    setNameTr(product.name.tr);
    setNameRu(product.name.ru);
    setCategory(product.category);
    setMaterial(product.material);
    setSizeVolume(product.sizeVolume);
    setColor(product.color);
    setPackQuantity(product.packQuantity);
    setCartonQuantity(product.cartonQuantity);
    setSafetyRating(product.safetyRating);
    setRetailPrice(product.retailPrice);
    setWholesalePrice(product.wholesalePrice);
    setWholesaleTier2Price(product.wholesaleTier2Price);
    setStockCount(product.stockCount);
    setLowStockThreshold(product.lowStockThreshold);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const skuCheck = validateSku(sku, language);
    if (!skuCheck.valid) {
      setFormError(skuCheck.error ?? 'Invalid SKU');
      return;
    }

    if (!nameEn.trim() && !nameTr.trim()) {
      setFormError(
        language === Language.TR
          ? 'En az bir ürün adı girilmelidir.'
          : 'At least one product name is required.'
      );
      return;
    }

    const fallbackName = nameEn.trim() || nameTr.trim() || nameRu.trim();
    const dto: ProductDTO = {
      id: editingId ?? `prod-${Date.now()}`,
      sku: sku.trim().toUpperCase(),
      name: {
        en: nameEn.trim() || fallbackName,
        tr: nameTr.trim() || fallbackName,
        ru: nameRu.trim() || fallbackName,
      },
      description: {
        en: `${material} · ${sizeVolume} · ${color}`,
        tr: `${material} · ${sizeVolume} · ${color}`,
        ru: `${material} · ${sizeVolume} · ${color}`,
      },
      category,
      material: material.trim() || 'PP',
      sizeVolume: sizeVolume.trim() || 'Standard',
      color: color.trim() || 'Neutral',
      packQuantity: Math.max(1, Number(packQuantity) || 50),
      cartonQuantity: Math.max(1, Number(cartonQuantity) || 10),
      safetyRating: safetyRating.trim() || 'Commercial Grade',
      retailPrice: Math.max(0.5, Number(retailPrice) || 10),
      wholesalePrice: Math.max(0.5, Number(wholesalePrice) || 8),
      wholesaleMinPacks: 10,
      wholesaleTier2Price: Math.max(0.5, Number(wholesaleTier2Price) || 7),
      wholesaleTier2MinPacks: 50,
      stockCount: Math.max(0, Number(stockCount) || 0),
      lowStockThreshold: Math.max(1, Number(lowStockThreshold) || 10),
      imageUrl: defaultImageForCategory(category),
    };

    setSaving(true);
    try {
      const result = await onSaveProduct(dto, Boolean(editingId));
      if (!result.ok) {
        setFormError(result.error || 'Unable to save product.');
        return;
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStockStep = async (productId: string, delta: number, reason: string) => {
    setBusyProductId(productId);
    setActionError(null);
    try {
      const res = await onAdjustStock(productId, delta, reason);
      if (!res.ok) {
        setActionError(res.error || 'Unable to update stock.');
      }
    } finally {
      setBusyProductId(null);
    }
  };

  const handleConfirmDelete = async (productId: string) => {
    setBusyProductId(productId);
    setActionError(null);
    try {
      const res = await onDeleteProduct(productId);
      if (!res.ok) {
        setActionError(res.error || 'Unable to delete product.');
      } else {
        setConfirmDeleteId(null);
      }
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
            {t.warehouse.heading}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">{t.warehouse.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{t.warehouse.addProduct}</span>
        </button>
      </div>

      {actionError && (
        <div role="alert" className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 font-medium">
          {actionError}
        </div>
      )}

      {/* Low-Stock Alert Banner triggered by Observer Pattern */}
      {lowStockAlerts.length > 0 && (
        <div
          role="alert"
          className="p-4 bg-amber-50 border border-amber-300 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                {t.warehouse.lowStockBanner} · {lowStockAlerts.length}
              </p>
              <p className="text-xs text-amber-900 mt-0.5 font-mono">
                {lowStockAlerts
                  .map((a) => `${a.sku} · ${a.remainingStock}/${a.threshold}`)
                  .join(' / ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Inventory Table */}
      <div className="overflow-x-auto border border-neutral-200 rounded-lg bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-semibold text-neutral-600">
              <th className="py-3 px-4">{t.warehouse.sku}</th>
              <th className="py-3 px-4">{t.warehouse.product}</th>
              <th className="py-3 px-4">{t.warehouse.specs}</th>
              <th className="py-3 px-4 text-right">{t.warehouse.pricing}</th>
              <th className="py-3 px-4 text-right">{t.warehouse.stock}</th>
              <th className="py-3 px-4 text-right">{t.warehouse.threshold}</th>
              <th className="py-3 px-4 text-right">{t.warehouse.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {products.map((product) => {
              const isLow = product.isLowStock();
              const busy = busyProductId === product.id;
              const confirmingDelete = confirmDeleteId === product.id;
              return (
                <tr key={product.id} className="hover:bg-neutral-50">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-neutral-950 whitespace-nowrap">
                    {product.sku}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-neutral-950">{product.name[language]}</p>
                    <p className="text-xs text-neutral-500">{product.getComplianceStandard()}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-600">
                    {product.material} · {product.sizeVolume} · {product.packQuantity}{' '}
                    {t.catalog.pcsPerPack}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    <span className="font-semibold text-neutral-950">
                      {formatCurrency(product.retailPrice, language)}
                    </span>{' '}
                    /{' '}
                    <span className="text-orange-600 font-semibold">
                      {formatCurrency(product.wholesalePrice, language)}
                    </span>{' '}
                    /{' '}
                    <span className="text-neutral-700 font-semibold">
                      {formatCurrency(product.wholesaleTier2Price, language)}
                    </span>
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                      isLow ? 'text-amber-600' : 'text-neutral-950'
                    }`}
                  >
                    {product.stockCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-neutral-500">
                    {product.lowStockThreshold}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {confirmingDelete ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleConfirmDelete(product.id)}
                          aria-label={`Confirm delete ${product.sku}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.adminPortal.deleteProduct}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(null)}
                          aria-label={t.warehouse.cancel}
                          className="p-1.5 text-neutral-600 hover:text-neutral-950 border border-neutral-300 rounded"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleStockStep(product.id, 10, 'Warehouse manager restock +10')
                          }
                          aria-label={`Restock 10 packs for ${product.sku}`}
                          className="px-2.5 py-1.5 text-xs font-mono font-semibold text-emerald-700 border border-neutral-300 hover:border-emerald-600 rounded disabled:opacity-40"
                        >
                          {t.warehouse.restock10}
                        </button>
                        <button
                          type="button"
                          disabled={busy || product.stockCount < 5}
                          onClick={() =>
                            handleStockStep(product.id, -5, 'Warehouse manual adjustment -5')
                          }
                          aria-label={`Deduct 5 packs for ${product.sku}`}
                          className="px-2.5 py-1.5 text-xs font-mono font-semibold text-neutral-700 border border-neutral-300 hover:border-neutral-950 rounded disabled:opacity-40"
                        >
                          {t.warehouse.deduct5}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => openEditModal(product)}
                          aria-label={`${t.warehouse.edit} ${product.sku}`}
                          className="p-1.5 text-neutral-600 hover:text-neutral-950 border border-neutral-300 rounded"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(product.id)}
                          aria-label={`${t.adminPortal.deleteProduct} ${product.sku}`}
                          className="p-1.5 text-neutral-500 hover:text-red-600 hover:border-red-400 border border-neutral-300 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? t.warehouse.editProduct : t.warehouse.addProduct}
        >
          <div className="bg-white border border-neutral-200 rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-neutral-950">
                {editingId ? t.warehouse.editProduct : t.warehouse.addProduct}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t.warehouse.cancel}
                className="p-2 text-neutral-500 hover:text-neutral-950"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-sku" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.sku}
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="TIT-PK-701"
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="prod-cat" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.category}
                  </label>
                  <select
                    id="prod-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  >
                    {Object.values(ProductCategory).map((c) => (
                      <option key={c} value={c}>
                        {t.categories[c]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formError && <p className="text-xs text-red-600 font-medium">{formError}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prod-name-en" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.nameEn}
                  </label>
                  <input
                    id="prod-name-en"
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label htmlFor="prod-name-tr" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.nameTr}
                  </label>
                  <input
                    id="prod-name-tr"
                    type="text"
                    value={nameTr}
                    onChange={(e) => setNameTr(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {language === Language.RU && (
                <div>
                  <label htmlFor="prod-name-ru" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.nameRu}
                  </label>
                  <input
                    id="prod-name-ru"
                    type="text"
                    value={nameRu}
                    onChange={(e) => setNameRu(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prod-mat" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.material}
                  </label>
                  <input
                    id="prod-mat"
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-size" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.sizeVolume}
                  </label>
                  <input
                    id="prod-size"
                    type="text"
                    value={sizeVolume}
                    onChange={(e) => setSizeVolume(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-color" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.color}
                  </label>
                  <input
                    id="prod-color"
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="prod-pack" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.packQty}
                  </label>
                  <input
                    id="prod-pack"
                    type="number"
                    min={1}
                    value={packQuantity}
                    onChange={(e) => setPackQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-carton" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.cartonQtyLabel}
                  </label>
                  <input
                    id="prod-carton"
                    type="number"
                    min={1}
                    value={cartonQuantity}
                    onChange={(e) => setCartonQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-safety" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.safetyRatingLabel}
                  </label>
                  <input
                    id="prod-safety"
                    type="text"
                    value={safetyRating}
                    onChange={(e) => setSafetyRating(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label htmlFor="prod-ret" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.retailPriceLabel}
                  </label>
                  <input
                    id="prod-ret"
                    type="number"
                    step="0.1"
                    min={0.5}
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-wh" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.wholesalePriceLabel}
                  </label>
                  <input
                    id="prod-wh"
                    type="number"
                    step="0.1"
                    min={0.5}
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-wh2" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.wholesaleTier2PriceLabel}
                  </label>
                  <input
                    id="prod-wh2"
                    type="number"
                    step="0.1"
                    min={0.5}
                    value={wholesaleTier2Price}
                    onChange={(e) => setWholesaleTier2Price(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-stock" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.stockCountLabel}
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min={0}
                    value={stockCount}
                    onChange={(e) => setStockCount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="prod-threshold" className="block text-xs font-semibold text-neutral-700 mb-1">
                    {t.warehouse.lowThresholdLabel}
                  </label>
                  <input
                    id="prod-threshold"
                    type="number"
                    min={1}
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-700 border border-neutral-300 rounded-md hover:border-neutral-950"
                >
                  {t.warehouse.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 disabled:opacity-50 rounded-md"
                >
                  {t.warehouse.saveProduct}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
