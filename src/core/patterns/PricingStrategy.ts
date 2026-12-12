import { BaseProduct } from '../models/Product';
import { BaseUser } from '../models/User';
import { CartItem, PricedLineItem, PricingSummary, PricingTier, UserRole } from '../types';

/**
 * Design Pattern #1 — Strategy Pattern:
 * Decouples retail and tiered wholesale pricing algorithms from the storefront cart,
 * Product Detail Modal previews, and server-side checkout calculation.
 *
 * @interface PricingStrategy
 */
export interface PricingStrategy {
  /** Human-readable strategy identifier surfaced in diagnostics and receipts. */
  readonly name: string;

  /**
   * Calculates the effective unit price per pack and active tier for a single product line.
   *
   * @param {BaseProduct} product - Product being priced.
   * @param {number} packs - Requested quantity in packs.
   * @param {BaseUser} user - Active customer or operator entity.
   * @returns {{ unitPrice: number; appliedTier: PricingTier }} Evaluated unit price and tier.
   */
  calculateUnitPrice(
    product: BaseProduct,
    packs: number,
    user: BaseUser
  ): {
    unitPrice: number;
    appliedTier: PricingTier;
  };
}

/**
 * Standard retail pricing strategy that automatically upgrades high-quantity lines
 * into Wholesale Tier 1 (10-49 packs) or Wholesale Tier 2 (50+ packs).
 *
 * @class RetailPricingStrategy
 * @implements {PricingStrategy}
 */
export class RetailPricingStrategy implements PricingStrategy {
  public readonly name = 'RetailPricingStrategy';

  /**
   * Computes unit price for retail orders with automatic volume tier upgrades.
   *
   * @param {BaseProduct} product - Product entity.
   * @param {number} packs - Quantity in packs.
   * @param {BaseUser} _user - Active user (unused for standard retail baseline).
   * @returns {{ unitPrice: number; appliedTier: PricingTier }} Unit price and tier.
   */
  public calculateUnitPrice(
    product: BaseProduct,
    packs: number,
    _user: BaseUser
  ): { unitPrice: number; appliedTier: PricingTier } {
    if (packs >= product.wholesaleTier2MinPacks) {
      return {
        unitPrice: product.wholesaleTier2Price,
        appliedTier: 'wholesale_tier2',
      };
    }
    if (packs >= product.wholesaleMinPacks) {
      return {
        unitPrice: product.wholesalePrice,
        appliedTier: 'wholesale',
      };
    }
    return {
      unitPrice: product.retailPrice,
      appliedTier: 'retail',
    };
  }
}

/**
 * Wholesale pricing strategy for B2B accounts and bulk orders (10+ / 50+ packs).
 * Applies Tier 1 and Tier 2 wholesale brackets plus any verified B2B contract discount.
 *
 * @class WholesalePricingStrategy
 * @implements {PricingStrategy}
 */
export class WholesalePricingStrategy implements PricingStrategy {
  public readonly name = 'WholesalePricingStrategy';

  /**
   * Computes unit price for wholesale customers or bulk lines across all 3 tiers.
   *
   * @param {BaseProduct} product - Product entity.
   * @param {number} packs - Quantity in packs.
   * @param {BaseUser} user - Customer entity providing contract discount rates.
   * @returns {{ unitPrice: number; appliedTier: PricingTier }} Discounted unit price and tier.
   */
  public calculateUnitPrice(
    product: BaseProduct,
    packs: number,
    user: BaseUser
  ): { unitPrice: number; appliedTier: PricingTier } {
    const isWholesaleAccount = user.role === UserRole.WHOLESALE_CUSTOMER;
    const extraDiscount = packs >= product.wholesaleMinPacks ? user.getAccountDiscountRate() : 0;

    if (packs >= product.wholesaleTier2MinPacks) {
      const discounted = Number((product.wholesaleTier2Price * (1 - extraDiscount)).toFixed(2));
      return {
        unitPrice: discounted,
        appliedTier: 'wholesale_tier2',
      };
    }

    if (packs >= product.wholesaleMinPacks || isWholesaleAccount) {
      const discounted = Number((product.wholesalePrice * (1 - extraDiscount)).toFixed(2));
      return {
        unitPrice: discounted,
        appliedTier: 'wholesale',
      };
    }

    return {
      unitPrice: product.retailPrice,
      appliedTier: 'retail',
    };
  }
}

/**
 * Context class coordinating automatic Strategy selection, cart totals,
 * VAT calculation, and live single-product modal price previews.
 *
 * @class PricingContext
 */
export class PricingContext {
  private strategy: PricingStrategy;
  private readonly vatRate: number;

  /**
   * Creates a `PricingContext` with an initial strategy and VAT rate.
   *
   * @param {PricingStrategy} [strategy=new RetailPricingStrategy()] - Default strategy.
   * @param {number} [vatRate=0.2] - VAT rate as a decimal fraction (0.20 = 20%).
   */
  constructor(strategy: PricingStrategy = new RetailPricingStrategy(), vatRate = 0.2) {
    this.strategy = strategy;
    this.vatRate = vatRate;
  }

  /**
   * Replaces the active pricing strategy at runtime.
   * @param {PricingStrategy} strategy - Strategy instance to activate.
   */
  public setStrategy(strategy: PricingStrategy): void {
    this.strategy = strategy;
  }

  /**
   * Returns the identifier of the currently active pricing strategy.
   * @returns {string} Active strategy class name.
   */
  public getStrategyName(): string {
    return this.strategy.name;
  }

  /**
   * Automatically selects `WholesalePricingStrategy` when the user is a verified B2B buyer
   * or when any cart line meets the wholesale pack threshold; otherwise uses `RetailPricingStrategy`.
   *
   * @param {CartItem[]} cart - Current shopping cart lines.
   * @param {BaseProduct[]} products - Available catalog products.
   * @param {BaseUser} user - Active buyer entity.
   */
  public resolveAutomaticStrategy(cart: CartItem[], products: BaseProduct[], user: BaseUser): void {
    const hasBulkLine = cart.some((item) => {
      const product = products.find((p) => p.id === item.productId);
      return product ? item.packs >= product.wholesaleMinPacks : false;
    });

    if (user.role === UserRole.WHOLESALE_CUSTOMER || hasBulkLine) {
      this.setStrategy(new WholesalePricingStrategy());
    } else {
      this.setStrategy(new RetailPricingStrategy());
    }
  }

  /**
   * Evaluates a live single-product pricing preview for the Product Detail Modal.
   *
   * @param {BaseProduct} product - Selected product entity.
   * @param {number} packs - Requested pack quantity.
   * @param {BaseUser} user - Active customer entity.
   * @returns {PricedLineItem} Live evaluated line item including unit price and savings.
   */
  public previewProductLine(product: BaseProduct, packs: number, user: BaseUser): PricedLineItem {
    const safePacks = Math.max(1, Math.floor(packs));
    this.resolveAutomaticStrategy([{ productId: product.id, packs: safePacks }], [product], user);

    const { unitPrice, appliedTier } = this.strategy.calculateUnitPrice(product, safePacks, user);
    const lineTotal = Number((unitPrice * safePacks).toFixed(2));
    const retailBaseline = Number((product.retailPrice * safePacks).toFixed(2));
    const lineSavings = Number(Math.max(0, retailBaseline - lineTotal).toFixed(2));

    return {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      packs: safePacks,
      packQuantity: product.packQuantity,
      unitPrice,
      retailUnitPrice: product.retailPrice,
      wholesaleUnitPrice: product.wholesalePrice,
      appliedTier,
      lineTotal,
      lineSavings,
    };
  }

  /**
   * Calculates full cart line pricing, subtotal, VAT, grand total, and cumulative bulk savings.
   *
   * @param {CartItem[]} cart - Shopping cart line items.
   * @param {BaseProduct[]} products - Catalog product entities.
   * @param {BaseUser} user - Active customer entity.
   * @returns {PricingSummary} Complete pricing breakdown for checkout and invoices.
   */
  public calculateCart(
    cart: CartItem[],
    products: BaseProduct[],
    user: BaseUser
  ): PricingSummary {
    this.resolveAutomaticStrategy(cart, products, user);

    const items: PricedLineItem[] = [];
    let subtotal = 0;
    let totalSavings = 0;

    for (const cartItem of cart) {
      if (cartItem.packs <= 0) continue;
      const product = products.find((p) => p.id === cartItem.productId);
      if (!product) continue;

      const { unitPrice, appliedTier } = this.strategy.calculateUnitPrice(
        product,
        cartItem.packs,
        user
      );

      const lineTotal = Number((unitPrice * cartItem.packs).toFixed(2));
      const retailBaseline = Number((product.retailPrice * cartItem.packs).toFixed(2));
      const lineSavings = Number(Math.max(0, retailBaseline - lineTotal).toFixed(2));

      subtotal += lineTotal;
      totalSavings += lineSavings;

      items.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        packs: cartItem.packs,
        packQuantity: product.packQuantity,
        unitPrice,
        retailUnitPrice: product.retailPrice,
        wholesaleUnitPrice: product.wholesalePrice,
        appliedTier,
        lineTotal,
        lineSavings,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    totalSavings = Number(totalSavings.toFixed(2));
    const vatAmount = Number((subtotal * this.vatRate).toFixed(2));
    const total = Number((subtotal + vatAmount).toFixed(2));

    return {
      items,
      subtotal,
      vatRate: this.vatRate,
      vatAmount,
      total,
      totalSavings,
      strategyName: this.strategy.name,
    };
  }
}
