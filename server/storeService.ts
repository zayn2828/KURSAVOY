import fs from 'node:fs';
import path from 'node:path';
import appConfig from '../resources/config/app.config.json';
import {
  AuditLogObserver,
  CartItem,
  createDemoUsers,
  INITIAL_LOGS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  InventoryRepository,
  Language,
  LogEntry,
  LowStockAlert,
  LowStockAlertObserver,
  Order,
  OrderCustomerDetails,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PricingContext,
  ProductDTO,
  StoreSerializer,
  StoreSnapshot,
  SystemLogger,
  UserRole,
  validateEmail,
  validatePhone,
  validateSku,
  validateTaxId,
} from '../src/core/index';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.resolve(DATA_DIR, 'store.json');
const LOG_FILE = path.resolve(DATA_DIR, 'system.log');

if (!STORE_FILE.startsWith(DATA_DIR + path.sep) || !LOG_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Store and log paths must remain inside data directory');
}

/**
 * Shared Backend Data Layer:
 * Synchronizes state in real time between the Public Customer Storefront (port 3000)
 * and the Localhost-Only Admin & Operations Panel (port 3001), persisting to data/store.json.
 */
export class SharedStoreService {
  private readonly logger: SystemLogger;
  private readonly lowStockObserver: LowStockAlertObserver;
  private readonly repo: InventoryRepository;
  private readonly pricing: PricingContext;
  private readonly demoUsers = createDemoUsers();
  private orders: Order[] = [];

  constructor() {
    const initial = this.loadPersistedSnapshot();
    this.logger = new SystemLogger(initial.logs, 300, true);
    this.lowStockObserver = new LowStockAlertObserver();
    this.repo = new InventoryRepository(initial.products);
    this.lowStockObserver.syncFromProducts(this.repo.getAll());
    this.repo.subscribe(this.lowStockObserver);
    this.repo.subscribe(new AuditLogObserver(this.logger));
    this.pricing = new PricingContext(undefined, appConfig.vatRate);
    this.orders = initial.orders.map((record) => Order.fromRecord(record));
    this.persist();
  }

  private loadPersistedSnapshot(): StoreSnapshot {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const text = fs.readFileSync(STORE_FILE, 'utf-8');
        return StoreSerializer.deserializeFromJson(text);
      }
    } catch {
      // Fall back to deterministic seed state
    }
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      storeName: appConfig.storeName,
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      logs: INITIAL_LOGS,
    };
  }

  private persist(): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const snapshot = this.buildSnapshot();
    fs.writeFileSync(STORE_FILE, StoreSerializer.serializeToJson(snapshot), 'utf-8');
    fs.writeFileSync(LOG_FILE, this.logger.exportAsLogFile(), 'utf-8');
  }

  public getProducts(): ProductDTO[] {
    return this.repo.getAllDTOs();
  }

  public getOrders(): OrderRecord[] {
    return this.orders.map((order) => order.toRecord());
  }

  public getLowStockAlerts(): LowStockAlert[] {
    return this.lowStockObserver.getAlerts();
  }

  public getLogs(): LogEntry[] {
    return this.logger.getEntries();
  }

  public recordValidationError(source: string, field: string, errorMessage: string): void {
    this.logger.warn(
      'VALIDATION',
      'REGEX_FAILED',
      `${source} validation failed on ${field}: ${errorMessage}`,
      { source, field }
    );
    this.persist();
  }

  public placeCustomerOrder(input: {
    customerType: 'B2C' | 'B2B';
    customer: OrderCustomerDetails;
    paymentMethod: PaymentMethod;
    cart: CartItem[];
    language?: Language;
  }): OrderRecord {
    const lang = input.language ?? Language.EN;
    const isB2B = input.customerType === 'B2B';

    if (!Array.isArray(input.cart) || input.cart.length === 0) {
      throw new Error('Cart cannot be empty.');
    }

    if (!input.customer?.fullName?.trim() || !input.customer?.deliveryAddress?.trim()) {
      throw new Error('Full name and delivery address are required.');
    }

    const emailCheck = validateEmail(input.customer.email ?? '', lang);
    if (!emailCheck.valid) {
      this.recordValidationError('STOREFRONT', 'email', emailCheck.error || 'Invalid email');
      throw new Error(emailCheck.error || 'Invalid email');
    }

    const phoneCheck = validatePhone(input.customer.phone ?? '', lang);
    if (!phoneCheck.valid) {
      this.recordValidationError('STOREFRONT', 'phone', phoneCheck.error || 'Invalid phone');
      throw new Error(phoneCheck.error || 'Invalid phone');
    }

    const taxCheck = validateTaxId(input.customer.taxId ?? '', false, lang);
    if (!taxCheck.valid) {
      this.recordValidationError('STOREFRONT', 'taxId', taxCheck.error || 'Invalid company code');
      throw new Error(taxCheck.error || 'Invalid company code');
    }

    // Validate stock availability before creating order
    for (const line of input.cart) {
      const product = this.repo.findById(line.productId);
      if (!product) {
        throw new Error(`Product ${line.productId} not found.`);
      }
      if (!Number.isInteger(line.packs) || line.packs <= 0) {
        throw new Error(`Invalid pack quantity for ${product.sku}.`);
      }
      if (line.packs > product.stockCount) {
        throw new Error(
          `Requested ${line.packs} packs of ${product.sku}, only ${product.stockCount} available.`
        );
      }
    }

    const userObj =
      isB2B
        ? this.demoUsers[UserRole.WHOLESALE_CUSTOMER]
        : this.demoUsers[UserRole.RETAIL_CUSTOMER];
    const summary = this.pricing.calculateCart(input.cart, this.repo.getAll(), userObj);

    const nextNumber = 1043 + this.orders.length;
    const orderId = `ORD-2026-${nextNumber}`;
    const order = new Order({
      id: orderId,
      invoiceNumber: `INV-TTZ-2026-${nextNumber}`,
      createdAt: new Date().toISOString(),
      customerType: isB2B ? 'B2B' : 'B2C',
      customer: {
        fullName: input.customer.fullName.trim(),
        companyName: input.customer.companyName?.trim() || undefined,
        email: input.customer.email.trim(),
        phone: input.customer.phone.trim(),
        taxId: input.customer.taxId?.trim() || undefined,
        deliveryAddress: input.customer.deliveryAddress.trim(),
        deliveryTimeSlot: input.customer.deliveryTimeSlot || '09:00 - 12:00',
      },
      paymentMethod: Object.values(PaymentMethod).includes(input.paymentMethod)
        ? input.paymentMethod
        : PaymentMethod.CREDIT_CARD,
      status: OrderStatus.PENDING,
      items: summary.items,
      subtotal: summary.subtotal,
      vatAmount: summary.vatAmount,
      total: summary.total,
      totalSavings: summary.totalSavings,
    });

    this.orders.unshift(order);
    this.logger.audit(
      'ORDER',
      'ORDER_PLACED',
      `Storefront order ${order.id} placed (${order.customerType}) totaling $${order.total.toFixed(2)} via ${summary.strategyName}`,
      {
        orderId: order.id,
        customerType: order.customerType,
        total: order.total,
      }
    );
    this.persist();
    return order.toRecord();
  }

  public confirmOrder(orderId: string, adminUsername: string): OrderRecord {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found.`);
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new Error(`Order ${orderId} is already ${order.status}.`);
    }

    // Deduct stock atomically via InventoryRepository + Observers
    this.repo.deductForOrder(
      order.items.map((item) => ({ productId: item.productId, packs: item.packs })),
      orderId
    );

    order.confirm();
    this.logger.audit(
      'ORDER',
      'ORDER_CONFIRMED',
      `Admin ${adminUsername} confirmed ${orderId}; warehouse stock deducted automatically.`,
      { orderId, adminUsername }
    );
    this.persist();
    return order.toRecord();
  }

  public updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    adminUsername: string
  ): OrderRecord {
    const order = this.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found.`);
    }

    if (status === OrderStatus.SHIPPED) {
      order.markShipped();
    } else if (status === OrderStatus.CANCELLED) {
      order.cancel();
    } else {
      throw new Error(`Unsupported status transition to ${status}.`);
    }

    this.logger.audit(
      'ORDER',
      'STATUS_UPDATED',
      `Admin ${adminUsername} marked ${orderId} as ${status}.`,
      { orderId, status }
    );
    this.persist();
    return order.toRecord();
  }

  public upsertProduct(dto: ProductDTO, isEdit: boolean, lang: Language = Language.EN): ProductDTO {
    const skuCheck = validateSku(dto.sku ?? '', lang);
    if (!skuCheck.valid) {
      this.recordValidationError('WAREHOUSE', 'sku', skuCheck.error || 'Invalid SKU');
      throw new Error(skuCheck.error || 'Invalid SKU');
    }

    const cleanDto: ProductDTO = {
      ...dto,
      sku: dto.sku.trim().toUpperCase(),
      packQuantity: Math.max(1, Math.floor(Number(dto.packQuantity) || 50)),
      retailPrice: Math.max(0.5, Number(dto.retailPrice) || 10),
      wholesalePrice: Math.max(0.5, Number(dto.wholesalePrice) || 8),
      wholesaleMinPacks: Math.max(2, Math.floor(Number(dto.wholesaleMinPacks) || 10)),
      stockCount: Math.max(0, Math.floor(Number(dto.stockCount) || 0)),
      lowStockThreshold: Math.max(1, Math.floor(Number(dto.lowStockThreshold) || 15)),
    };

    const saved = isEdit ? this.repo.updateProduct(cleanDto) : this.repo.addProduct(cleanDto);
    this.persist();
    return saved.toDTO();
  }

  public deleteProduct(productId: string, adminUsername: string): void {
    const deleted = this.repo.deleteProduct(productId);
    if (!deleted) {
      throw new Error(`Product ${productId} not found.`);
    }
    this.logger.audit(
      'INVENTORY',
      'PRODUCT_DELETED',
      `Admin ${adminUsername} deleted product ${productId}.`,
      { productId }
    );
    this.persist();
  }

  public adjustStock(productId: string, delta: number, reason: string): ProductDTO {
    const updated = this.repo.adjustStock(productId, delta, reason);
    this.persist();
    return updated.toDTO();
  }

  public clearLogs(): void {
    this.logger.clear();
    this.persist();
  }

  public exportLogFileText(): string {
    return this.logger.exportAsLogFile();
  }

  public buildSnapshot(): StoreSnapshot {
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      storeName: appConfig.storeName,
      products: this.repo.getAllDTOs(),
      orders: this.getOrders(),
      logs: this.logger.getEntries(),
    };
  }

  public exportJson(): string {
    const json = StoreSerializer.serializeToJson(this.buildSnapshot());
    this.logger.audit('SERIALIZATION', 'EXPORT_JSON', `Exported JSON snapshot (${json.length} chars)`);
    this.persist();
    return json;
  }

  public exportBinary(): Uint8Array {
    const binary = StoreSerializer.serializeToBinary(this.buildSnapshot());
    this.logger.audit(
      'SERIALIZATION',
      'EXPORT_BINARY',
      `Exported TTNZ Binary snapshot (${binary.byteLength} bytes)`
    );
    this.persist();
    return binary;
  }

  public importSnapshot(snapshot: StoreSnapshot, sourceFormat: 'JSON' | 'BINARY'): void {
    this.repo.replaceAll(snapshot.products);
    this.lowStockObserver.syncFromProducts(this.repo.getAll());
    this.orders = snapshot.orders.map((record) => Order.fromRecord(record));
    this.logger.replaceEntries(snapshot.logs);
    this.logger.audit(
      'SERIALIZATION',
      `IMPORT_${sourceFormat}`,
      `Imported ${snapshot.products.length} products and ${snapshot.orders.length} orders from ${sourceFormat}`
    );
    this.persist();
  }

  public logAdminAuth(action: string, message: string): void {
    this.logger.audit('AUTH', action, message);
    this.persist();
  }
}
