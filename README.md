# Titanz Ambalaj — Separated Storefront & Local Admin Information System

**Titanz Ambalaj** is a B2C and B2B disposable packaging e-commerce platform built with two strictly separated web applications sharing a reusable TypeScript core library (`@titanz/core`), externalized application resources (`/resources/`), and local data persistence (`data/store.json`):

1. **Public Customer Storefront (`http://localhost:3000`)** — Multi-page shopping interface (**Home**, **Catalog**, **Cart & Checkout**, and **Orders & Account**) for Retail (B2C) and lightweight Corporate (B2B) buyers with 26 realistic SKUs, an interactive Product Detail Modal (technical specifications + 3-tier wholesale pricing), optional company details (zero paperwork/uploads), and one-click re-order. Contains zero admin or role-switcher controls.
2. **Local Admin & Operations Panel (`http://localhost:3001`)** — Separate localhost-only management console protected by password authentication, containing Order Queue, Warehouse & Catalog Manager, and Admin Analytics & System Tools.

---

## Quick Start (Beginner-Friendly)

### Option 1: Run Locally with Node.js (Node 20+ required)

```bash
# 1. Install dependencies
npm install

# 2. Start both the Public Storefront (port 3000) and Local Admin Panel (port 3001)
npm run dev
```

Now open both addresses in your browser:
- **Customer Storefront:** `http://localhost:3000`
- **Local Admin Panel:** `http://localhost:3001`

### First-Time Local Admin Login Setup
- When you open `http://localhost:3001` for the first time, the panel shows a **Create Local Admin Password** screen.
- Enter your username (default: `admin`) and choose any password of at least **8 characters**. Your password is stored locally as a salted `scrypt` hash in `data/admin-auth.json`.
- Optional: To pre-configure a passcode via environment variable instead, set `ADMIN_PASSCODE="your-strong-password"` in a local `.env` file before starting the server.

---

### Option 2: Run with Docker (Single Command)

```bash
docker compose up --build
```

Docker publishes:
- Storefront on `http://localhost:3000`
- Admin Panel strictly bound to your host loopback interface on `http://localhost:3001` (`127.0.0.1:3001`)
- Persistent shared data in `./data/store.json`

---

### Build Distributable `@titanz/core` Package & Run Unit Tests

```bash
# Run automated unit tests (node:test)
npm test

# Bundle and pack the reusable @titanz/core library into release/titanz-core-1.0.0.tgz
npm run package:dist
```

Unit tests verify:
- OOP `User` and `Product` inheritance/polymorphism and `Order` lifecycle transitions
- 26-SKU catalog completeness, unique SKUs, carton counts, safety ratings, and 3-tier pricing progression
- 3-tier Strategy Pattern pricing (`1–9` Retail, `10–49` Wholesale Tier 1, `50+` Wholesale Tier 2 + B2B 5% contract discount + live Product Modal previews)
- Repository & Observer automatic stock deduction, low-stock alerts, and product deletion
- Regex validation for email, phone number, tax ID, and product SKU
- JSON and custom `TTNZ` Binary serialization with FNV-1a checksum integrity
- External `/resources/config/app.config.json` & `/resources/i18n/tr.json` integrity with zero Russian/Cyrillic characters in Turkish (`TR`)

---

## Project Folder Structure

```text
titanz-ambalaj/
├── index.html                  # Public Storefront HTML entry (Port 3000)
├── admin.html                  # Local Admin Panel HTML entry (Port 3001)
├── server.ts                   # Dual-port Express + Vite server (3000 public, 127.0.0.1:3001 admin)
├── resources/                  # Externalized application resources
│   ├── config/app.config.json  # Store metadata, VAT rate, 3-tier thresholds, port config
│   ├── i18n/{en,tr,ru}.json    # Turkish, English, and Russian localization dictionaries
│   └── icons/titanz-mark.svg   # Brand mark SVG asset
├── packages/
│   └── titanz-core/            # Reusable @titanz/core installable library package
├── scripts/
│   └── build-package.mjs       # Builds and packs release/titanz-core-1.0.0.tgz
├── server/
│   ├── auth.ts                 # Localhost IP guard + scrypt password hashing + Bearer sessions
│   └── storeService.ts         # Shared backend store synced to data/store.json
├── src/
│   ├── core/                   # Reusable @titanz/core TypeScript source with full JSDoc
│   │   ├── models/             # User.ts, Product.ts, Order.ts (OOP classes)
│   │   ├── patterns/           # PricingStrategy.ts (3-Tier Strategy), InventoryRepository.ts (Repository + Observer)
│   │   ├── validation/         # validators.ts (Regex for email, phone, tax ID, SKU)
│   │   ├── logging/            # Logger.ts (structured audit log + .log export)
│   │   ├── serialization/      # StoreSerializer.ts (JSON + TTNZ Binary .bin)
│   │   ├── data/               # seedData.ts (26 realistic disposable SKUs + sample orders)
│   │   └── __tests__/          # core.test.ts (node:test unit tests)
│   ├── i18n/translations.ts    # Typed bridge loading /resources/i18n/*.json
│   ├── state/                  # useStorefront.ts and useAdminStore.ts
│   ├── App.tsx                 # Public Customer Storefront UI
│   ├── AdminApp.tsx            # Local Admin & Operations Panel UI
│   └── components/             # HomeView, StorefrontView, ProductDetailModal, CartCheckoutView, OrdersView, OperatorView, WarehouseView, AdminView
├── Dockerfile                  # Multi-stage production container
└── docker-compose.yml          # One-command container orchestration
```

---

## Coursework Technical Requirements Mapping

| Requirement | Implementation Location |
|---|---|
| **Git & Branching Strategy (GitFlow)** | `main` (stable releases tagged `v1.0.0`, `v1.1.0`), `develop` (integration), `feature/*` (`feature/i18n-data-formatting`, `feature/app-resources-and-logging`), and `release/*` (`release/v1.1.0`) |
| **OOP (Abstraction, Encapsulation, Inheritance, Polymorphism)** | `src/core/models/User.ts`, `src/core/models/Product.ts`, `src/core/models/Order.ts` |
| **Strategy Pattern (3-Tier Pricing)** | `src/core/patterns/PricingStrategy.ts` (`RetailPricingStrategy`, `WholesalePricingStrategy`, `PricingContext`) |
| **Repository & Observer Patterns** | `src/core/patterns/InventoryRepository.ts` (`InventoryRepository`, `LowStockAlertObserver`, `AuditLogObserver`) |
| **Code Documentation (JSDoc)** | Complete `@class`, `@param`, `@returns`, `@throws` comments across `src/core/` |
| **Application Resources** | `resources/i18n/*.json`, `resources/config/app.config.json` (wired into `server.ts`, `storeService.ts`, `useStorefront.ts`), `resources/icons/titanz-mark.svg` (favicon & header brand mark) |
| **Localization & Data Internationalization** | `resources/i18n/{en,tr,ru}.json` + `src/core/i18n/formatters.ts` (`Intl.NumberFormat` & `Intl.DateTimeFormat` for `en-US`, `tr-TR`, `ru-RU`) |
| **Custom Library & Distributable Packaging** | `packages/titanz-core/` + `scripts/build-package.mjs` (`npm run package:dist`) + `Dockerfile` & `docker-compose.yml` |
| **Regex Validation** | `src/core/validation/validators.ts` (email, phone, tax ID, SKU) |
| **Structured Logging** | `src/core/logging/Logger.ts` + persistent `data/system.log` + downloadable `.log` inside Local Admin Panel |
| **JSON & Binary Serialization** | `src/core/serialization/StoreSerializer.ts` (JSON + custom `TTNZ` binary header + FNV-1a checksum) |
| **Automated Unit Tests** | `src/core/__tests__/core.test.ts` (`npm test` — 9/9 passing) |
