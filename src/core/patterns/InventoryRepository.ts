import { SystemLogger } from '../logging/Logger';
import { BaseProduct, ProductFactory } from '../models/Product';
import { LowStockAlert, ProductDTO } from '../types';

/**
 * Payload emitted to subscribed `InventoryObserver` instances whenever warehouse state changes.
 *
 * @interface InventoryEvent
 */
export interface InventoryEvent {
  type:
    | 'STOCK_DEDUCTED'
    | 'STOCK_RESTOCKED'
    | 'PRODUCT_ADDED'
    | 'PRODUCT_UPDATED'
    | 'PRODUCT_DELETED';
  product: BaseProduct;
  previousStock: number;
  newStock: number;
  reason: string;
}

/**
 * Design Pattern #2 — Observer Pattern:
 * Subscriber contract notified synchronously whenever inventory changes.
 *
 * @interface InventoryObserver
 */
export interface InventoryObserver {
  /**
   * Reacts to an inventory state transition event.
   * @param {InventoryEvent} event - Event details including before/after stock levels.
   */
  onInventoryChanged(event: InventoryEvent): void;
}

/**
 * Concrete observer maintaining real-time low-stock warning alerts when SKUs cross thresholds.
 *
 * @class LowStockAlertObserver
 * @implements {InventoryObserver}
 */
export class LowStockAlertObserver implements InventoryObserver {
  private alerts: LowStockAlert[] = [];

  /**
   * Updates or clears the alert entry for the affected product.
   * @param {InventoryEvent} event - Inventory mutation event.
   */
  public onInventoryChanged(event: InventoryEvent): void {
    const { product } = event;
    if (event.type === 'PRODUCT_DELETED') {
      this.alerts = this.alerts.filter((a) => a.productId !== product.id);
      return;
    }
    if (product.isLowStock()) {
      const existingIndex = this.alerts.findIndex((a) => a.productId === product.id);
      const alert: LowStockAlert = {
        id: `ALERT-${product.sku}`,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        remainingStock: product.stockCount,
        threshold: product.lowStockThreshold,
        triggeredAt: new Date().toISOString(),
      };
      if (existingIndex >= 0) {
        this.alerts[existingIndex] = alert;
      } else {
        this.alerts.unshift(alert);
      }
    } else {
      this.alerts = this.alerts.filter((a) => a.productId !== product.id);
    }
  }

  /**
   * Rebuilds the active alert collection from a full product snapshot.
   * @param {BaseProduct[]} products - Current warehouse product entities.
   */
  public syncFromProducts(products: BaseProduct[]): void {
    this.alerts = products
      .filter((product) => product.isLowStock())
      .map((product) => ({
        id: `ALERT-${product.sku}`,
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        remainingStock: product.stockCount,
        threshold: product.lowStockThreshold,
        triggeredAt: new Date().toISOString(),
      }));
  }

  /**
   * Returns a defensive copy of all active low-stock alerts.
   * @returns {LowStockAlert[]} Active low-stock alerts.
   */
  public getAlerts(): LowStockAlert[] {
    return [...this.alerts];
  }
}

/**
 * Concrete observer writing every stock mutation and low-stock warning to `SystemLogger`.
 *
 * @class AuditLogObserver
 * @implements {InventoryObserver}
 */
export class AuditLogObserver implements InventoryObserver {
  private readonly logger: SystemLogger;

  /**
   * @param {SystemLogger} logger - Structured logger receiving audit trails.
   */
  constructor(logger: SystemLogger) {
    this.logger = logger;
  }

  /**
   * Logs an `AUDIT` record for the stock change and a `WARN` entry if stock is low.
   * @param {InventoryEvent} event - Inventory mutation event.
   */
  public onInventoryChanged(event: InventoryEvent): void {
    this.logger.audit(
      'INVENTORY',
      event.type,
      `${event.product.sku} stock changed from ${event.previousStock} to ${event.newStock} · ${event.reason}`,
      {
        sku: event.product.sku,
        previousStock: event.previousStock,
        newStock: event.newStock,
      }
    );

    if (event.type !== 'PRODUCT_DELETED' && event.product.isLowStock()) {
      this.logger.warn(
        'INVENTORY',
        'LOW_STOCK_ALERT',
        `Low stock threshold reached for ${event.product.sku}: ${event.newStock} packs remaining`,
        {
          sku: event.product.sku,
          remainingStock: event.newStock,
          threshold: event.product.lowStockThreshold,
        }
      );
    }
  }
}

/**
 * Design Pattern #3 — Repository Pattern:
 * Encapsulates catalog storage, lookup, CRUD mutations, and atomic order stock deductions
 * while broadcasting events to registered `InventoryObserver` subscribers.
 *
 * @class InventoryRepository
 */
export class InventoryRepository {
  private products: Map<string, BaseProduct> = new Map();
  private observers: InventoryObserver[] = [];

  /**
   * Initializes the repository from a list of product DTOs via `ProductFactory`.
   * @param {ProductDTO[]} [initialProducts=[]] - Initial seed or persisted products.
   */
  constructor(initialProducts: ProductDTO[] = []) {
    for (const dto of initialProducts) {
      this.products.set(dto.id, ProductFactory.create(dto));
    }
  }

  /**
   * Registers an observer to receive all subsequent inventory mutation events.
   * @param {InventoryObserver} observer - Subscriber instance.
   */
  public subscribe(observer: InventoryObserver): void {
    if (!this.observers.includes(observer)) {
      this.observers.push(observer);
    }
  }

  /**
   * Dispatches an `InventoryEvent` to all registered observers.
   * @private
   * @param {InventoryEvent} event - Event payload.
   */
  private notify(event: InventoryEvent): void {
    for (const observer of this.observers) {
      observer.onInventoryChanged(event);
    }
  }

  /** @returns {BaseProduct[]} All catalog product entities. */
  public getAll(): BaseProduct[] {
    return Array.from(this.products.values());
  }

  /** @returns {ProductDTO[]} All catalog products serialized as plain DTOs. */
  public getAllDTOs(): ProductDTO[] {
    return this.getAll().map((product) => product.toDTO());
  }

  /**
   * Looks up a product by its internal ID.
   * @param {string} id - Product ID.
   * @returns {BaseProduct | undefined} Matching product entity if present.
   */
  public findById(id: string): BaseProduct | undefined {
    return this.products.get(id);
  }

  /**
   * Looks up a product by its case-insensitive SKU code.
   * @param {string} sku - SKU code such as `TIT-FC-101`.
   * @returns {BaseProduct | undefined} Matching product entity if present.
   */
  public findBySku(sku: string): BaseProduct | undefined {
    return this.getAll().find((p) => p.sku.toUpperCase() === sku.toUpperCase());
  }

  /**
   * Adds a new product to the repository and notifies observers.
   * @param {ProductDTO} dto - New product definition.
   * @returns {BaseProduct} Created product entity.
   */
  public addProduct(dto: ProductDTO): BaseProduct {
    const product = ProductFactory.create(dto);
    this.products.set(product.id, product);
    this.notify({
      type: 'PRODUCT_ADDED',
      product,
      previousStock: 0,
      newStock: product.stockCount,
      reason: 'New product added to catalog',
    });
    return product;
  }

  /**
   * Replaces an existing product entry and notifies observers of any stock delta.
   * @param {ProductDTO} dto - Updated product definition.
   * @returns {BaseProduct} Updated product entity.
   */
  public updateProduct(dto: ProductDTO): BaseProduct {
    const existing = this.products.get(dto.id);
    const previousStock = existing ? existing.stockCount : 0;
    const updated = ProductFactory.create(dto);
    this.products.set(updated.id, updated);
    this.notify({
      type: 'PRODUCT_UPDATED',
      product: updated,
      previousStock,
      newStock: updated.stockCount,
      reason: 'Catalog entry updated',
    });
    return updated;
  }

  /**
   * Removes a product from the catalog and clears its alerts via observers.
   * @param {string} productId - Product ID to delete.
   * @returns {boolean} True when a product was deleted.
   */
  public deleteProduct(productId: string): boolean {
    const existing = this.products.get(productId);
    if (!existing) return false;
    this.products.delete(productId);
    this.notify({
      type: 'PRODUCT_DELETED',
      product: existing,
      previousStock: existing.stockCount,
      newStock: 0,
      reason: 'Product removed from catalog',
    });
    return true;
  }

  /**
   * Adjusts product stock by a positive (restock) or negative (deduction) delta.
   *
   * @param {string} productId - Target product ID.
   * @param {number} delta - Pack change (negative deducts, positive restocks).
   * @param {string} reason - Human-readable audit reason.
   * @returns {BaseProduct} Updated product entity.
   * @throws {Error} When the product does not exist or stock would become negative.
   */
  public adjustStock(productId: string, delta: number, reason: string): BaseProduct {
    const product = this.products.get(productId);
    if (!product) {
      throw new Error(`Product ${productId} not found`);
    }
    const previousStock = product.stockCount;
    if (delta < 0) {
      product.deductStock(Math.abs(delta));
      this.notify({
        type: 'STOCK_DEDUCTED',
        product,
        previousStock,
        newStock: product.stockCount,
        reason,
      });
    } else if (delta > 0) {
      product.restock(delta);
      this.notify({
        type: 'STOCK_RESTOCKED',
        product,
        previousStock,
        newStock: product.stockCount,
        reason,
      });
    }
    return product;
  }

  /**
   * Atomically validates stock availability for every line in an order before deducting stock.
   *
   * @param {Array<{ productId: string; packs: number }>} lines - Order line quantities.
   * @param {string} orderId - Confirmed order identifier for audit logs.
   * @throws {Error} When any product is missing or lacks sufficient stock.
   */
  public deductForOrder(
    lines: Array<{ productId: string; packs: number }>,
    orderId: string
  ): void {
    for (const line of lines) {
      const product = this.products.get(line.productId);
      if (!product) {
        throw new Error(`Product ${line.productId} not found in warehouse`);
      }
      if (product.stockCount < line.packs) {
        throw new Error(
          `Insufficient stock for ${product.sku}: requested ${line.packs}, available ${product.stockCount}`
        );
      }
    }

    for (const line of lines) {
      this.adjustStock(line.productId, -line.packs, `Order ${orderId} confirmed`);
    }
  }

  /**
   * Replaces the entire catalog from an imported snapshot without emitting per-row events.
   * @param {ProductDTO[]} dtos - Snapshot product records.
   */
  public replaceAll(dtos: ProductDTO[]): void {
    this.products.clear();
    for (const dto of dtos) {
      this.products.set(dto.id, ProductFactory.create(dto));
    }
  }
}
