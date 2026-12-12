import { UserRole } from '../types';

/**
 * Abstract base class representing every actor in Titanz Ambalaj.
 *
 * Demonstrates OOP Pillar 1 (Abstraction) and Pillar 2 (Encapsulation):
 * internal contact fields are private and updated only through validated methods.
 *
 * @abstract
 * @class BaseUser
 */
export abstract class BaseUser {
  private readonly _id: string;
  private _fullName: string;
  private _email: string;
  private _phone: string;

  /**
   * Creates a base user identity.
   *
   * @param {string} id - Unique actor identifier.
   * @param {string} fullName - Display name of the user.
   * @param {string} email - Contact email address.
   * @param {string} phone - Contact telephone number.
   */
  constructor(id: string, fullName: string, email: string, phone: string) {
    this._id = id;
    this._fullName = fullName;
    this._email = email;
    this._phone = phone;
  }

  /** @returns {string} Immutable user ID. */
  public get id(): string {
    return this._id;
  }

  /** @returns {string} Full name of the user. */
  public get fullName(): string {
    return this._fullName;
  }

  /** @returns {string} Primary email address. */
  public get email(): string {
    return this._email;
  }

  /** @returns {string} Primary phone number. */
  public get phone(): string {
    return this._phone;
  }

  /**
   * Validates and updates the user's contact details.
   *
   * @param {string} email - Non-empty email address.
   * @param {string} phone - Non-empty phone number.
   * @throws {Error} When email or phone is blank.
   */
  public updateContact(email: string, phone: string): void {
    if (!email.trim() || !phone.trim()) {
      throw new Error('Email and phone cannot be empty');
    }
    this._email = email.trim();
    this._phone = phone.trim();
  }

  /** @abstract @returns {UserRole} Role identifier for RBAC checks. */
  public abstract get role(): UserRole;

  /** @abstract @returns {string[]} List of permission scopes granted to this role. */
  public abstract getPermissions(): string[];

  /** @abstract @returns {number} Additional contract discount rate (0 to 1). */
  public abstract getAccountDiscountRate(): number;

  /** @abstract @returns {boolean} Whether checkout requires a corporate tax ID. */
  public abstract requiresTaxId(): boolean;

  /**
   * Checks whether this actor possesses a specific permission scope.
   *
   * @param {string} permission - Scope string such as `orders:confirm`.
   * @returns {boolean} True when permitted.
   */
  public hasPermission(permission: string): boolean {
    return this.getPermissions().includes(permission);
  }
}

/**
 * Concrete B2C retail shopper subclass extending `BaseUser`.
 * @class RetailCustomer
 * @extends BaseUser
 */
export class RetailCustomer extends BaseUser {
  private _defaultAddress: string;

  /**
   * @param {string} id - Unique customer ID.
   * @param {string} fullName - Shopper full name.
   * @param {string} email - Shopper email address.
   * @param {string} phone - Shopper phone number.
   * @param {string} defaultAddress - Default delivery address.
   */
  constructor(
    id: string,
    fullName: string,
    email: string,
    phone: string,
    defaultAddress: string
  ) {
    super(id, fullName, email, phone);
    this._defaultAddress = defaultAddress;
  }

  /** @returns {string} Default residential delivery address. */
  public get defaultAddress(): string {
    return this._defaultAddress;
  }

  public get role(): UserRole {
    return UserRole.RETAIL_CUSTOMER;
  }

  public getPermissions(): string[] {
    return ['catalog:browse', 'cart:checkout', 'orders:view_own', 'orders:reorder'];
  }

  public getAccountDiscountRate(): number {
    return 0;
  }

  public requiresTaxId(): boolean {
    return false;
  }
}

/**
 * Concrete B2B wholesale buyer subclass with corporate tax ID and 5% contract discount.
 * @class WholesaleCustomer
 * @extends BaseUser
 */
export class WholesaleCustomer extends BaseUser {
  private readonly _companyName: string;
  private readonly _taxId: string;
  private _defaultAddress: string;

  /**
   * @param {string} id - Unique business account ID.
   * @param {string} fullName - Procurement contact name.
   * @param {string} email - Corporate email address.
   * @param {string} phone - Corporate phone number.
   * @param {string} companyName - Registered legal company name.
   * @param {string} taxId - Verified corporate tax identifier.
   * @param {string} defaultAddress - Default warehouse/store delivery address.
   */
  constructor(
    id: string,
    fullName: string,
    email: string,
    phone: string,
    companyName: string,
    taxId: string,
    defaultAddress: string
  ) {
    super(id, fullName, email, phone);
    this._companyName = companyName;
    this._taxId = taxId;
    this._defaultAddress = defaultAddress;
  }

  /** @returns {string} Registered business name. */
  public get companyName(): string {
    return this._companyName;
  }

  /** @returns {string} Corporate tax identification number. */
  public get taxId(): string {
    return this._taxId;
  }

  /** @returns {string} Primary commercial delivery address. */
  public get defaultAddress(): string {
    return this._defaultAddress;
  }

  public get role(): UserRole {
    return UserRole.WHOLESALE_CUSTOMER;
  }

  public getPermissions(): string[] {
    return [
      'catalog:browse',
      'cart:checkout',
      'pricing:wholesale_tier',
      'orders:view_own',
      'orders:invoice_b2b',
      'orders:reorder',
    ];
  }

  public getAccountDiscountRate(): number {
    return 0.05;
  }

  public requiresTaxId(): boolean {
    return true;
  }
}

/**
 * Internal fulfillment operator responsible for validating, confirming, and shipping orders.
 * @class OperatorUser
 * @extends BaseUser
 */
export class OperatorUser extends BaseUser {
  private readonly _shiftCode: string;

  /**
   * @param {string} id - Staff identifier.
   * @param {string} fullName - Operator full name.
   * @param {string} email - Internal staff email.
   * @param {string} phone - Internal contact number.
   * @param {string} shiftCode - Assigned dispatch shift code.
   */
  constructor(
    id: string,
    fullName: string,
    email: string,
    phone: string,
    shiftCode: string
  ) {
    super(id, fullName, email, phone);
    this._shiftCode = shiftCode;
  }

  /** @returns {string} Operator shift identifier. */
  public get shiftCode(): string {
    return this._shiftCode;
  }

  public get role(): UserRole {
    return UserRole.OPERATOR;
  }

  public getPermissions(): string[] {
    return ['orders:view_all', 'orders:confirm', 'orders:ship', 'orders:cancel'];
  }

  public getAccountDiscountRate(): number {
    return 0;
  }

  public requiresTaxId(): boolean {
    return false;
  }
}

/**
 * Internal warehouse manager responsible for catalog SKUs, restocking, and inventory thresholds.
 * @class WarehouseManagerUser
 * @extends BaseUser
 */
export class WarehouseManagerUser extends BaseUser {
  private readonly _warehouseZone: string;

  /**
   * @param {string} id - Staff identifier.
   * @param {string} fullName - Manager full name.
   * @param {string} email - Internal staff email.
   * @param {string} phone - Internal contact number.
   * @param {string} warehouseZone - Assigned warehouse zone identifier.
   */
  constructor(
    id: string,
    fullName: string,
    email: string,
    phone: string,
    warehouseZone: string
  ) {
    super(id, fullName, email, phone);
    this._warehouseZone = warehouseZone;
  }

  /** @returns {string} Warehouse zone managed by this user. */
  public get warehouseZone(): string {
    return this._warehouseZone;
  }

  public get role(): UserRole {
    return UserRole.WAREHOUSE_MANAGER;
  }

  public getPermissions(): string[] {
    return [
      'inventory:view',
      'inventory:create_product',
      'inventory:edit_product',
      'inventory:adjust_stock',
      'alerts:view_low_stock',
    ];
  }

  public getAccountDiscountRate(): number {
    return 0;
  }

  public requiresTaxId(): boolean {
    return false;
  }
}

/**
 * System administrator with full analytics, audit logging, and JSON/Binary serialization access.
 * @class AdminUser
 * @extends BaseUser
 */
export class AdminUser extends BaseUser {
  private readonly _department: string;

  /**
   * @param {string} id - Staff identifier.
   * @param {string} fullName - Administrator full name.
   * @param {string} email - Internal staff email.
   * @param {string} phone - Internal contact number.
   * @param {string} department - Organizational department name.
   */
  constructor(
    id: string,
    fullName: string,
    email: string,
    phone: string,
    department: string
  ) {
    super(id, fullName, email, phone);
    this._department = department;
  }

  /** @returns {string} Administrative department. */
  public get department(): string {
    return this._department;
  }

  public get role(): UserRole {
    return UserRole.ADMIN;
  }

  public getPermissions(): string[] {
    return [
      'analytics:view_revenue',
      'analytics:view_stock',
      'orders:view_all',
      'inventory:view',
      'system:export_data',
      'system:view_logs',
    ];
  }

  public getAccountDiscountRate(): number {
    return 0;
  }

  public requiresTaxId(): boolean {
    return false;
  }
}
