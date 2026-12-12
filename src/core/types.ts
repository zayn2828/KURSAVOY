/**
 * Core domain enums and shared data transfer interfaces for Titanz Ambalaj.
 * Part of the reusable `@titanz/core` business logic library.
 *
 * @module @titanz/core/types
 */

/** Supported UI and catalog languages. */
export enum Language {
  TR = 'tr',
  EN = 'en',
  RU = 'ru',
}

/** Role identifiers used by the OOP `BaseUser` hierarchy and RBAC checks. */
export enum UserRole {
  RETAIL_CUSTOMER = 'retail_customer',
  WHOLESALE_CUSTOMER = 'wholesale_customer',
  OPERATOR = 'operator',
  WAREHOUSE_MANAGER = 'warehouse_manager',
  ADMIN = 'admin',
}

/** Disposable product categories carried by Titanz Ambalaj. */
export enum ProductCategory {
  FOOD_CONTAINERS = 'food_containers',
  PAPER_CUPS = 'paper_cups',
  MEDICAL_GLOVES = 'medical_gloves',
  HYGIENE_CLEANING = 'hygiene_cleaning',
  PACKAGING = 'packaging',
  TRASH_BAGS = 'trash_bags',
}

/** Lifecycle states for an order entity. */
export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  CANCELLED = 'cancelled',
}

/** Supported checkout payment methods. */
export enum PaymentMethod {
  CREDIT_CARD = 'credit_card',
  BANK_TRANSFER = 'bank_transfer',
  CASH_ON_DELIVERY = 'cash_on_delivery',
}

/** Severity levels for structured application logs. */
export enum LogLevel {
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  AUDIT = 'AUDIT',
}

/** Pricing tier applied to an individual order or cart line item. */
export type PricingTier = 'retail' | 'wholesale' | 'wholesale_tier2';

/** Localized string bundle for Turkish, English, and Russian. */
export interface LocalizedText {
  tr: string;
  en: string;
  ru: string;
}

/** Breakdown descriptor for one volume pricing bracket displayed in the catalog UI. */
export interface PricingTierInfo {
  tier: PricingTier;
  minPacks: number;
  maxPacks: number | null;
  unitPrice: number;
  savingsPercent: number;
}

/** Serializable Data Transfer Object representing a disposable product SKU. */
export interface ProductDTO {
  id: string;
  sku: string;
  name: LocalizedText;
  description: LocalizedText;
  category: ProductCategory;
  material: string;
  sizeVolume: string;
  color: string;
  packQuantity: number;
  /** Number of retail packs shipped per master wholesale carton/box. */
  cartonQuantity?: number;
  /** Temperature tolerance or food-safety / medical rating specification. */
  safetyRating?: string;
  retailPrice: number;
  wholesalePrice: number;
  wholesaleMinPacks: number;
  /** Unit pack price unlocked at wholesale Tier 2 volume (typically 50+ packs). */
  wholesaleTier2Price?: number;
  /** Minimum packs required to unlock Tier 2 wholesale pricing. */
  wholesaleTier2MinPacks?: number;
  stockCount: number;
  lowStockThreshold: number;
  imageUrl: string;
}

/** Shopping cart line item pairing a product ID with a requested pack count. */
export interface CartItem {
  productId: string;
  packs: number;
}

/** Evaluated line item produced by `PricingContext` using the active `PricingStrategy`. */
export interface PricedLineItem {
  productId: string;
  sku: string;
  name: LocalizedText;
  packs: number;
  packQuantity: number;
  unitPrice: number;
  retailUnitPrice: number;
  wholesaleUnitPrice: number;
  appliedTier: PricingTier;
  lineTotal: number;
  lineSavings: number;
}

/** Aggregated pricing totals including VAT and bulk discount savings. */
export interface PricingSummary {
  items: PricedLineItem[];
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  total: number;
  totalSavings: number;
  strategyName: string;
}

/** Customer contact, tax, and delivery details attached to an order. */
export interface OrderCustomerDetails {
  fullName: string;
  companyName?: string;
  email: string;
  phone: string;
  taxId?: string;
  deliveryAddress: string;
  deliveryTimeSlot: string;
}

/** Serializable record representing a placed customer order. */
export interface OrderRecord {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  confirmedAt?: string;
  customerType: 'B2C' | 'B2B';
  customer: OrderCustomerDetails;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: PricedLineItem[];
  subtotal: number;
  vatAmount: number;
  total: number;
  totalSavings: number;
}

/** Real-time alert emitted by `LowStockAlertObserver` when stock falls below threshold. */
export interface LowStockAlert {
  id: string;
  productId: string;
  sku: string;
  productName: LocalizedText;
  remainingStock: number;
  threshold: number;
  triggeredAt: string;
}

/** Structured audit/system log entry captured by `SystemLogger`. */
export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  module: string;
  action: string;
  message: string;
  metadata?: Record<string, string | number | boolean>;
}

/** Full serializable snapshot exported/imported in JSON or TTNZ binary format. */
export interface StoreSnapshot {
  schemaVersion: number;
  exportedAt: string;
  storeName: string;
  products: ProductDTO[];
  orders: OrderRecord[];
  logs: LogEntry[];
}
