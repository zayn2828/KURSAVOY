# `@titanz/core`

Reusable zero-dependency business logic library extracted from **Titanz Ambalaj**.

## Included Modules

- **OOP Models:** `BaseUser` (`RetailCustomer`, `WholesaleCustomer`, `OperatorUser`, `WarehouseManagerUser`, `AdminUser`), `BaseProduct` (`FoodContainerProduct`, `BeverageCupProduct`, `MedicalHygieneProduct`, `PackagingSupplyProduct`, `ProductFactory`), and `Order`.
- **Design Patterns:** 3-tier `PricingContext` (`RetailPricingStrategy`, `WholesalePricingStrategy`) plus `InventoryRepository`, `LowStockAlertObserver`, and `AuditLogObserver`.
- **Validation, Logging & Serialization:** Regex validators (`validateEmail`, `validatePhone`, `validateTaxId`, `validateSku`), `SystemLogger`, and `StoreSerializer` (JSON & `TTNZ` binary `.bin` with FNV-1a checksum).

## Build & Pack Distributable Tarball

From the repository root:

```bash
npm run package:dist
```

This bundles `src/core/index.ts` into `packages/titanz-core/dist/index.js` and produces an installable `.tgz` archive in `release/`.
