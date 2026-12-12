import {
  OrderCustomerDetails,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  PricedLineItem,
} from '../types';

/**
 * Encapsulated domain entity representing a B2C or B2B order.
 * Enforces valid lifecycle state transitions (`PENDING -> CONFIRMED -> SHIPPED` or `CANCELLED`)
 * and prevents invalid mutations.
 *
 * @class Order
 */
export class Order {
  public readonly id: string;
  public readonly invoiceNumber: string;
  public readonly createdAt: string;
  private _confirmedAt?: string;
  public readonly customerType: 'B2C' | 'B2B';
  public readonly customer: OrderCustomerDetails;
  public readonly paymentMethod: PaymentMethod;
  private _status: OrderStatus;
  public readonly items: PricedLineItem[];
  public readonly subtotal: number;
  public readonly vatAmount: number;
  public readonly total: number;
  public readonly totalSavings: number;

  /**
   * Constructs an `Order` domain entity from a serialized `OrderRecord`.
   *
   * @param {OrderRecord} record - Plain order record.
   */
  constructor(record: OrderRecord) {
    this.id = record.id;
    this.invoiceNumber = record.invoiceNumber;
    this.createdAt = record.createdAt;
    this._confirmedAt = record.confirmedAt;
    this.customerType = record.customerType;
    this.customer = { ...record.customer };
    this.paymentMethod = record.paymentMethod;
    this._status = record.status;
    this.items = record.items.map((item) => ({ ...item }));
    this.subtotal = record.subtotal;
    this.vatAmount = record.vatAmount;
    this.total = record.total;
    this.totalSavings = record.totalSavings;
  }

  /** @returns {OrderStatus} Current lifecycle status of the order. */
  public get status(): OrderStatus {
    return this._status;
  }

  /** @returns {string | undefined} ISO timestamp recorded when an operator confirmed the order. */
  public get confirmedAt(): string | undefined {
    return this._confirmedAt;
  }

  /**
   * Transitions a `PENDING` order into `CONFIRMED` and stamps `confirmedAt`.
   *
   * @throws {Error} When the order is not currently `PENDING`.
   */
  public confirm(): void {
    if (this._status !== OrderStatus.PENDING) {
      throw new Error(`Order ${this.id} cannot be confirmed from status ${this._status}`);
    }
    this._status = OrderStatus.CONFIRMED;
    this._confirmedAt = new Date().toISOString();
  }

  /**
   * Transitions a `CONFIRMED` order into `SHIPPED`.
   *
   * @throws {Error} When the order has not yet been confirmed.
   */
  public markShipped(): void {
    if (this._status !== OrderStatus.CONFIRMED) {
      throw new Error(`Order ${this.id} must be confirmed before shipping`);
    }
    this._status = OrderStatus.SHIPPED;
  }

  /**
   * Cancels an unshipped order.
   *
   * @throws {Error} When the order has already been shipped.
   */
  public cancel(): void {
    if (this._status === OrderStatus.SHIPPED) {
      throw new Error(`Shipped order ${this.id} cannot be cancelled`);
    }
    this._status = OrderStatus.CANCELLED;
  }

  /**
   * Serializes the order entity into a defensive copy of `OrderRecord`.
   *
   * @returns {OrderRecord} Plain JSON-safe order record.
   */
  public toRecord(): OrderRecord {
    return {
      id: this.id,
      invoiceNumber: this.invoiceNumber,
      createdAt: this.createdAt,
      confirmedAt: this._confirmedAt,
      customerType: this.customerType,
      customer: { ...this.customer },
      paymentMethod: this.paymentMethod,
      status: this._status,
      items: this.items.map((item) => ({ ...item })),
      subtotal: this.subtotal,
      vatAmount: this.vatAmount,
      total: this.total,
      totalSavings: this.totalSavings,
    };
  }

  /**
   * Rehydrates an `Order` domain entity from a serialized `OrderRecord`.
   *
   * @param {OrderRecord} record - Plain order record.
   * @returns {Order} Rehydrated `Order` instance.
   */
  public static fromRecord(record: OrderRecord): Order {
    return new Order(record);
  }
}
