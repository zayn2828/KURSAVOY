import { LocalizedText, PricingTierInfo, ProductCategory, ProductDTO } from '../types';

/**
 * Abstract base class for all disposable catalog products in Titanz Ambalaj.
 *
 * Demonstrates OOP Abstraction, Encapsulation (guarded stock mutations),
 * Inheritance (concrete category subclasses), and Polymorphism (category-specific
 * compliance standards and storage guidelines).
 *
 * @abstract
 * @class BaseProduct
 */
export abstract class BaseProduct {
  public readonly id: string;
  public readonly sku: string;
  public name: LocalizedText;
  public description: LocalizedText;
  public readonly category: ProductCategory;
  public material: string;
  public sizeVolume: string;
  public color: string;
  public packQuantity: number;
  public cartonQuantity: number;
  public safetyRating: string;
  public retailPrice: number;
  public wholesalePrice: number;
  public wholesaleMinPacks: number;
  public wholesaleTier2Price: number;
  public wholesaleTier2MinPacks: number;
  private _stockCount: number;
  public lowStockThreshold: number;
  public imageUrl: string;

  /**
   * Initializes a product instance from a serializable `ProductDTO`.
   * Applies safe defaults for optional Tier 2 pricing and carton specs to retain
   * backward compatibility with older snapshots.
   *
   * @param {ProductDTO} dto - Product data transfer object.
   */
  constructor(dto: ProductDTO) {
    this.id = dto.id;
    this.sku = dto.sku;
    this.name = dto.name;
    this.description = dto.description;
    this.category = dto.category;
    this.material = dto.material;
    this.sizeVolume = dto.sizeVolume;
    this.color = dto.color;
    this.packQuantity = dto.packQuantity;
    this.cartonQuantity = dto.cartonQuantity && dto.cartonQuantity > 0 ? dto.cartonQuantity : 10;
    this.safetyRating = dto.safetyRating?.trim() || this.getDefaultSafetyRating();
    this.retailPrice = dto.retailPrice;
    this.wholesalePrice = dto.wholesalePrice;
    this.wholesaleMinPacks = dto.wholesaleMinPacks > 0 ? dto.wholesaleMinPacks : 10;
    this.wholesaleTier2MinPacks =
      dto.wholesaleTier2MinPacks && dto.wholesaleTier2MinPacks > this.wholesaleMinPacks
        ? dto.wholesaleTier2MinPacks
        : 50;
    this.wholesaleTier2Price =
      dto.wholesaleTier2Price && dto.wholesaleTier2Price > 0
        ? dto.wholesaleTier2Price
        : Number((dto.wholesalePrice * 0.88).toFixed(2));
    this._stockCount = Math.max(0, dto.stockCount);
    this.lowStockThreshold = Math.max(0, dto.lowStockThreshold);
    this.imageUrl = dto.imageUrl;
  }

  /**
   * Returns the current available stock measured in packs.
   * @returns {number} Non-negative pack count currently in warehouse.
   */
  public get stockCount(): number {
    return this._stockCount;
  }

  /**
   * Checks whether the product has reached or dropped below its reorder alert threshold.
   * @returns {boolean} True when stock is at or below `lowStockThreshold`.
   */
  public isLowStock(): boolean {
    return this._stockCount <= this.lowStockThreshold;
  }

  /**
   * Deducts confirmed order packs from available inventory.
   *
   * @param {number} packs - Positive integer number of packs to deduct.
   * @throws {Error} When `packs` is not positive or exceeds available warehouse stock.
   */
  public deductStock(packs: number): void {
    if (packs <= 0) {
      throw new Error('Deduction quantity must be positive');
    }
    if (packs > this._stockCount) {
      throw new Error(
        `Insufficient stock for ${this.sku}: requested ${packs}, available ${this._stockCount}`
      );
    }
    this._stockCount -= packs;
  }

  /**
   * Increases warehouse inventory by a positive pack count.
   *
   * @param {number} packs - Positive number of packs received into inventory.
   * @throws {Error} When `packs` is zero or negative.
   */
  public restock(packs: number): void {
    if (packs <= 0) {
      throw new Error('Restock quantity must be positive');
    }
    this._stockCount += packs;
  }

  /**
   * Sets warehouse stock directly during a manual stocktake adjustment.
   *
   * @param {number} newCount - New non-negative pack count.
   * @throws {Error} When `newCount` is negative.
   */
  public setStock(newCount: number): void {
    if (newCount < 0) {
      throw new Error('Stock count cannot be negative');
    }
    this._stockCount = Math.floor(newCount);
  }

  /**
   * Computes the 3-tier volume pricing schedule for this product
   * (Retail 1-9, Wholesale Tier 1 10-49, Wholesale Tier 2 50+).
   *
   * @param {number} [accountDiscountRate=0] - Optional B2B contract discount rate (e.g. 0.05).
   * @returns {PricingTierInfo[]} Ordered array of the three pricing brackets.
   */
  public getPricingTiers(accountDiscountRate = 0): PricingTierInfo[] {
    const tier1Min = this.wholesaleMinPacks;
    const tier2Min = this.wholesaleTier2MinPacks;
    const tier1Price = Number((this.wholesalePrice * (1 - accountDiscountRate)).toFixed(2));
    const tier2Price = Number((this.wholesaleTier2Price * (1 - accountDiscountRate)).toFixed(2));

    const calcSavings = (price: number): number => {
      if (this.retailPrice <= 0) return 0;
      return Math.max(0, Math.round(((this.retailPrice - price) / this.retailPrice) * 100));
    };

    return [
      {
        tier: 'retail',
        minPacks: 1,
        maxPacks: Math.max(1, tier1Min - 1),
        unitPrice: this.retailPrice,
        savingsPercent: 0,
      },
      {
        tier: 'wholesale',
        minPacks: tier1Min,
        maxPacks: Math.max(tier1Min, tier2Min - 1),
        unitPrice: tier1Price,
        savingsPercent: calcSavings(tier1Price),
      },
      {
        tier: 'wholesale_tier2',
        minPacks: tier2Min,
        maxPacks: null,
        unitPrice: tier2Price,
        savingsPercent: calcSavings(tier2Price),
      },
    ];
  }

  /**
   * Returns the regulatory compliance certification applicable to this product class.
   * @abstract
   * @returns {string} Compliance standard label.
   */
  public abstract getComplianceStandard(): string;

  /**
   * Returns recommended warehouse storage guidelines for this product class.
   * @abstract
   * @returns {string} Storage instruction string.
   */
  public abstract getStorageGuideline(): string;

  /**
   * Returns a category-appropriate fallback safety/temperature rating when omitted from a DTO.
   * @protected
   * @returns {string} Default safety specification.
   */
  protected abstract getDefaultSafetyRating(): string;

  /**
   * Serializes the encapsulated product entity back into a plain `ProductDTO`.
   * @returns {ProductDTO} Plain JSON-safe copy of this product.
   */
  public toDTO(): ProductDTO {
    return {
      id: this.id,
      sku: this.sku,
      name: { ...this.name },
      description: { ...this.description },
      category: this.category,
      material: this.material,
      sizeVolume: this.sizeVolume,
      color: this.color,
      packQuantity: this.packQuantity,
      cartonQuantity: this.cartonQuantity,
      safetyRating: this.safetyRating,
      retailPrice: this.retailPrice,
      wholesalePrice: this.wholesalePrice,
      wholesaleMinPacks: this.wholesaleMinPacks,
      wholesaleTier2Price: this.wholesaleTier2Price,
      wholesaleTier2MinPacks: this.wholesaleTier2MinPacks,
      stockCount: this._stockCount,
      lowStockThreshold: this.lowStockThreshold,
      imageUrl: this.imageUrl,
    };
  }
}

/**
 * Concrete product subclass for food-contact meal boxes, salad bowls, foil trays, and soup bowls.
 * @class FoodContainerProduct
 * @extends BaseProduct
 */
export class FoodContainerProduct extends BaseProduct {
  public getComplianceStandard(): string {
    return 'EU 10/2011 · BPA-Free Food Contact Safe';
  }

  public getStorageGuideline(): string {
    return 'Store dry between 5C and 35C away from direct heat';
  }

  protected getDefaultSafetyRating(): string {
    return '-20C to +110C · Microwave & Food-Contact Safe';
  }
}

/**
 * Concrete product subclass for hot/cold paper & PET beverage cups, lids, and stirrers.
 * @class BeverageCupProduct
 * @extends BaseProduct
 */
export class BeverageCupProduct extends BaseProduct {
  public getComplianceStandard(): string {
    return 'FSC Certified · EU Food Contact Compliant';
  }

  public getStorageGuideline(): string {
    return 'Keep sealed in moisture-free warehouse racks';
  }

  protected getDefaultSafetyRating(): string {
    return 'Up to +95C · Leak-Proof Food Grade';
  }
}

/**
 * Concrete product subclass for clinical PPE, medical gloves, masks, and commercial hygiene goods.
 * @class MedicalHygieneProduct
 * @extends BaseProduct
 */
export class MedicalHygieneProduct extends BaseProduct {
  public getComplianceStandard(): string {
    return 'EN 455 / ISO 13485 · Hygienic Grade';
  }

  public getStorageGuideline(): string {
    return 'Store sealed in cool, dust-free sterile shelving';
  }

  protected getDefaultSafetyRating(): string {
    return 'AQL 1.5 · Latex-Free & Powder-Free Certified';
  }
}

/**
 * Concrete product subclass for industrial packaging, bags, cutlery, films, and trash liners.
 * @class PackagingSupplyProduct
 * @extends BaseProduct
 */
export class PackagingSupplyProduct extends BaseProduct {
  public getComplianceStandard(): string {
    return 'ISO 9001 Heavy-Duty Commercial Standard';
  }

  public getStorageGuideline(): string {
    return 'Stack flat on dry pallets up to 1.8m height';
  }

  protected getDefaultSafetyRating(): string {
    return 'Tear-Resistant · Commercial Grade';
  }
}

/**
 * Polymorphic Factory creating the concrete `BaseProduct` subclass matching a DTO's category.
 * @class ProductFactory
 */
export class ProductFactory {
  /**
   * Instantiates the appropriate `BaseProduct` subclass for `dto.category`.
   *
   * @param {ProductDTO} dto - Raw product DTO.
   * @returns {BaseProduct} Concrete polymorphic product instance.
   */
  public static create(dto: ProductDTO): BaseProduct {
    switch (dto.category) {
      case ProductCategory.FOOD_CONTAINERS:
        return new FoodContainerProduct(dto);
      case ProductCategory.PAPER_CUPS:
        return new BeverageCupProduct(dto);
      case ProductCategory.MEDICAL_GLOVES:
      case ProductCategory.HYGIENE_CLEANING:
        return new MedicalHygieneProduct(dto);
      case ProductCategory.PACKAGING:
      case ProductCategory.TRASH_BAGS:
      default:
        return new PackagingSupplyProduct(dto);
    }
  }
}
