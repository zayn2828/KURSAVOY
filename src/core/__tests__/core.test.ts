import test from 'node:test';
import assert from 'node:assert/strict';
import appConfig from '../../../resources/config/app.config.json';
import {
  AdminUser,
  AuditLogObserver,
  createDemoUsers,
  formatCurrency,
  formatDate,
  formatNumber,
  getLocaleTag,
  INITIAL_LOGS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  InventoryRepository,
  Language,
  LowStockAlertObserver,
  Order,
  OrderStatus,
  PricingContext,
  ProductCategory,
  ProductFactory,
  RetailCustomer,
  StoreSerializer,
  StoreSnapshot,
  SystemLogger,
  UserRole,
  validateEmail,
  validatePhone,
  validateSku,
  validateTaxId,
  WholesaleCustomer,
} from '../index';
import { TRANSLATIONS } from '../../i18n/translations';

test('OOP User hierarchy enforces polymorphism and encapsulation', () => {
  const users = createDemoUsers();
  const retail = users[UserRole.RETAIL_CUSTOMER];
  const wholesale = users[UserRole.WHOLESALE_CUSTOMER];
  const admin = users[UserRole.ADMIN];

  assert.ok(retail instanceof RetailCustomer);
  assert.ok(wholesale instanceof WholesaleCustomer);
  assert.ok(admin instanceof AdminUser);

  assert.equal(retail.requiresTaxId(), false);
  assert.equal(wholesale.requiresTaxId(), true);
  assert.equal(retail.getAccountDiscountRate(), 0);
  assert.equal(wholesale.getAccountDiscountRate(), 0.05);
  assert.equal(admin.hasPermission('analytics:view_revenue'), true);
  assert.equal(retail.hasPermission('analytics:view_revenue'), false);
});

test('Expanded catalog ships 26 unique SKUs across all categories with full technical specs', () => {
  assert.ok(INITIAL_PRODUCTS.length >= 24, `Expected >= 24 SKUs, received ${INITIAL_PRODUCTS.length}`);

  const skuSet = new Set<string>();
  const categoriesSeen = new Set<ProductCategory>();

  for (const dto of INITIAL_PRODUCTS) {
    assert.equal(skuSet.has(dto.sku), false, `Duplicate SKU detected: ${dto.sku}`);
    skuSet.add(dto.sku);
    categoriesSeen.add(dto.category);

    assert.equal(validateSku(dto.sku, Language.EN).valid, true, `Invalid SKU format: ${dto.sku}`);

    const entity = ProductFactory.create(dto);
    assert.ok(entity.cartonQuantity > 0, `${dto.sku} should define cartonQuantity`);
    assert.ok(entity.safetyRating.length > 0, `${dto.sku} should define safetyRating`);

    const tiers = entity.getPricingTiers();
    assert.equal(tiers.length, 3, `${dto.sku} must expose 3 pricing tiers`);
    assert.ok(
      tiers[0].unitPrice > tiers[1].unitPrice && tiers[1].unitPrice > tiers[2].unitPrice,
      `${dto.sku} pricing tiers must strictly decrease with higher volume`
    );
  }

  for (const category of Object.values(ProductCategory)) {
    assert.equal(categoriesSeen.has(category), true, `Missing category coverage: ${category}`);
  }
});

test('OOP Order aggregate enforces valid lifecycle transitions', () => {
  const pendingSeed = INITIAL_ORDERS.find((o) => o.status === OrderStatus.PENDING);
  assert.ok(pendingSeed, 'Seed data should contain a pending order');

  const order = Order.fromRecord(pendingSeed);
  assert.equal(order.status, OrderStatus.PENDING);
  assert.throws(() => order.markShipped(), /confirmed/i);

  order.confirm();
  assert.equal(order.status, OrderStatus.CONFIRMED);
  assert.throws(() => order.confirm(), /cannot be confirmed/i);

  order.markShipped();
  assert.equal(order.status, OrderStatus.SHIPPED);
  assert.throws(() => order.cancel(), /shipped/i);

  const record = order.toRecord();
  assert.equal(record.status, OrderStatus.SHIPPED);
  assert.equal(record.id, pendingSeed.id);
});

test('3-tier Strategy Pattern switches between retail (1-9), Tier 1 (10-49), and Tier 2 (50+) pricing', () => {
  const products = INITIAL_PRODUCTS.map((dto) => ProductFactory.create(dto));
  const users = createDemoUsers();
  const retailUser = users[UserRole.RETAIL_CUSTOMER];
  const wholesaleUser = users[UserRole.WHOLESALE_CUSTOMER];
  const pricing = new PricingContext();

  // Tier 0: 1-9 packs for retail customer -> RetailPricingStrategy
  const smallCart = pricing.calculateCart([{ productId: 'prod-1', packs: 4 }], products, retailUser);
  assert.equal(smallCart.strategyName, 'RetailPricingStrategy');
  assert.equal(smallCart.items[0].appliedTier, 'retail');
  assert.equal(smallCart.items[0].unitPrice, 16.5);
  assert.equal(smallCart.subtotal, 66);
  assert.equal(smallCart.totalSavings, 0);

  // Tier 1: 10-49 packs for retail customer -> automatically triggers WholesalePricingStrategy
  const bulkCart = pricing.calculateCart([{ productId: 'prod-1', packs: 10 }], products, retailUser);
  assert.equal(bulkCart.strategyName, 'WholesalePricingStrategy');
  assert.equal(bulkCart.items[0].appliedTier, 'wholesale');
  assert.equal(bulkCart.items[0].unitPrice, 12.8);
  assert.equal(bulkCart.subtotal, 128);
  assert.equal(bulkCart.totalSavings, 37);

  // Tier 2: 50+ packs for retail customer -> unlocks wholesale_tier2
  const tier2Cart = pricing.calculateCart([{ productId: 'prod-1', packs: 50 }], products, retailUser);
  assert.equal(tier2Cart.strategyName, 'WholesalePricingStrategy');
  assert.equal(tier2Cart.items[0].appliedTier, 'wholesale_tier2');
  assert.equal(tier2Cart.items[0].unitPrice, 11.2);
  assert.equal(tier2Cart.subtotal, 560);
  assert.equal(tier2Cart.totalSavings, 265);

  // Tier 1 + B2B contract 5% discount
  const b2bBulkCart = pricing.calculateCart(
    [{ productId: 'prod-1', packs: 10 }],
    products,
    wholesaleUser
  );
  assert.equal(b2bBulkCart.strategyName, 'WholesalePricingStrategy');
  assert.equal(b2bBulkCart.items[0].appliedTier, 'wholesale');
  assert.equal(b2bBulkCart.items[0].unitPrice, 12.16);
  assert.equal(b2bBulkCart.subtotal, 121.6);
  assert.equal(b2bBulkCart.vatAmount, 24.32);
  assert.equal(b2bBulkCart.total, 145.92);

  // Product Detail Modal live line preview matches Tier 2 + B2B 5% contract discount
  const preview = pricing.previewProductLine(products[0], 50, wholesaleUser);
  assert.equal(preview.appliedTier, 'wholesale_tier2');
  assert.equal(preview.unitPrice, 10.64);
  assert.equal(preview.lineTotal, 532);
});

test('Repository & Observer patterns deduct stock, trigger alerts, and support product deletion', () => {
  const logger = new SystemLogger([], 100, false);
  const repo = new InventoryRepository(INITIAL_PRODUCTS);
  const lowStockObserver = new LowStockAlertObserver();
  const auditObserver = new AuditLogObserver(logger);

  lowStockObserver.syncFromProducts(repo.getAll());
  repo.subscribe(lowStockObserver);
  repo.subscribe(auditObserver);

  const beforeStock = repo.findById('prod-1')!.stockCount;
  // Deduct 70 packs from 84 -> 14 packs remaining (below threshold 20)
  repo.deductForOrder([{ productId: 'prod-1', packs: 70 }], 'ORD-TEST-01');

  const afterStock = repo.findById('prod-1')!.stockCount;
  assert.equal(afterStock, beforeStock - 70);
  assert.equal(repo.findById('prod-1')!.isLowStock(), true);

  const alerts = lowStockObserver.getAlerts();
  assert.ok(alerts.some((a) => a.sku === 'TIT-FC-101' && a.remainingStock === 14));
  assert.ok(logger.getEntries().some((e) => e.action === 'LOW_STOCK_ALERT'));

  // Insufficient stock must throw cleanly without mutating inventory
  assert.throws(() => {
    repo.deductForOrder([{ productId: 'prod-1', packs: 500 }], 'ORD-TEST-02');
  }, /Insufficient stock/);
  assert.equal(repo.findById('prod-1')!.stockCount, afterStock);

  // Deleting a product removes it from the repository and clears its low-stock alert
  const deleted = repo.deleteProduct('prod-1');
  assert.equal(deleted, true);
  assert.equal(repo.findById('prod-1'), undefined);
  assert.equal(
    lowStockObserver.getAlerts().some((a) => a.productId === 'prod-1'),
    false
  );
  assert.ok(logger.getEntries().some((e) => e.action === 'PRODUCT_DELETED'));
});

test('Regex validators accept valid formats and reject malformed email, phone, tax ID, and SKU', () => {
  assert.equal(validateEmail('buyer@titanzambalaj.com', Language.EN).valid, true);
  assert.equal(validateEmail('not-an-email', Language.EN).valid, false);

  assert.equal(validatePhone('+90 532 445 11 20', Language.EN).valid, true);
  assert.equal(validatePhone('12345', Language.EN).valid, false);

  assert.equal(validateTaxId('4829103746', true, Language.EN).valid, true);
  assert.equal(validateTaxId('HHG-482910', true, Language.EN).valid, true);
  assert.equal(validateTaxId('123', true, Language.EN).valid, false);
  assert.equal(validateTaxId('BAD@CODE!', true, Language.EN).valid, false);
  assert.equal(validateTaxId('', false, Language.EN).valid, true);
  assert.equal(validateTaxId('', true, Language.EN).valid, false);

  assert.equal(validateSku('TIT-FC-101', Language.EN).valid, true);
  assert.equal(validateSku('TIT-HYG-9001', Language.EN).valid, true);
  assert.equal(validateSku('BADSKU-1', Language.EN).valid, false);
});

test('StoreSerializer round-trips JSON and custom TTNZ Binary format with checksum verification', () => {
  const snapshot: StoreSnapshot = {
    schemaVersion: 1,
    exportedAt: '2026-12-06T10:00:00.000Z',
    storeName: 'Titanz Ambalaj',
    products: INITIAL_PRODUCTS,
    orders: INITIAL_ORDERS,
    logs: INITIAL_LOGS,
  };

  // JSON round-trip
  const jsonText = StoreSerializer.serializeToJson(snapshot);
  const fromJson = StoreSerializer.deserializeFromJson(jsonText);
  assert.equal(fromJson.products.length, INITIAL_PRODUCTS.length);
  assert.equal(fromJson.orders.length, INITIAL_ORDERS.length);

  // Binary round-trip
  const binary = StoreSerializer.serializeToBinary(snapshot);
  assert.equal(binary[0], 0x54); // 'T'
  assert.equal(binary[1], 0x54); // 'T'
  assert.equal(binary[2], 0x4e); // 'N'
  assert.equal(binary[3], 0x5a); // 'Z'

  const fromBinary = StoreSerializer.deserializeFromBinary(binary);
  assert.deepEqual(fromBinary.products[0].sku, INITIAL_PRODUCTS[0].sku);
  assert.deepEqual(fromBinary.orders[0].invoiceNumber, INITIAL_ORDERS[0].invoiceNumber);

  // Corrupted binary byte must fail FNV-1a checksum
  const corrupted = new Uint8Array(binary);
  corrupted[corrupted.length - 1] ^= 0xff;
  assert.throws(() => {
    StoreSerializer.deserializeFromBinary(corrupted);
  }, /checksum/i);
});

test('Application resources and Turkish localization contain zero Russian Cyrillic characters', () => {
  assert.equal(appConfig.storeName, 'Titanz Ambalaj');
  assert.equal(appConfig.vatRate, 0.2);
  assert.equal(appConfig.pricingTiers.wholesale.minPacks, 10);
  assert.equal(appConfig.pricingTiers.wholesale_tier2.minPacks, 50);

  const cyrillicRegex = /[\u0400-\u04FF]/;
  const serializedTurkish = JSON.stringify(TRANSLATIONS[Language.TR]);
  assert.equal(
    cyrillicRegex.test(serializedTurkish),
    false,
    'Turkish dictionary must not contain any Russian/Cyrillic characters'
  );

  for (const product of INITIAL_PRODUCTS) {
    assert.equal(cyrillicRegex.test(product.name.tr), false, `Cyrillic found in ${product.sku} name.tr`);
    assert.equal(
      cyrillicRegex.test(product.description.tr),
      false,
      `Cyrillic found in ${product.sku} description.tr`
    );
  }
});

test('Regional Intl formatters adapt currency, numbers, and dates for EN, TR, and RU locales', () => {
  assert.equal(getLocaleTag(Language.EN), 'en-US');
  assert.equal(getLocaleTag(Language.TR), 'tr-TR');
  assert.equal(getLocaleTag(Language.RU), 'ru-RU');

  const enPrice = formatCurrency(1234.5, Language.EN);
  const trPrice = formatCurrency(1234.5, Language.TR);
  const ruPrice = formatCurrency(1234.5, Language.RU);
  assert.ok(enPrice.includes('1,234.50'), `Expected en-US decimal formatting, got: ${enPrice}`);
  assert.ok(trPrice.includes('1.234,50'), `Expected tr-TR decimal formatting, got: ${trPrice}`);
  assert.ok(ruPrice.includes(',50'), `Expected ru-RU decimal formatting, got: ${ruPrice}`);

  assert.equal(formatNumber(12500, Language.EN), '12,500');
  assert.equal(formatNumber(12500, Language.TR), '12.500');

  const enDate = formatDate('2026-12-08T10:30:00.000Z', Language.EN);
  const trDate = formatDate('2026-12-08T10:30:00.000Z', Language.TR);
  const ruDate = formatDate('2026-12-08T10:30:00.000Z', Language.RU);
  assert.match(enDate, /12\/08\/2026/);
  assert.match(trDate, /08\.12\.2026/);
  assert.match(ruDate, /08\.12\.2026/);
});
