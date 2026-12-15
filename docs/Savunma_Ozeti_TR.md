# Savunma Hazırlık Özeti ve Hoca Soruları (Türkçe Kopya Kağıdı)

Bu dosya yalnızca **senin savunmaya hızlı hazırlanman** için Türkçe hazırlandı (teslim edeceğin resmi dosyalar: `Poyasnitelnaya_Zapiska_Titanz_Ambalaj.docx`, `Prezentatsiya_Titanz_Ambalaj.pptx`, `graphical/Graficheskaya_Chast_A4.pdf` ve `Doklad_Zashita.md`).

---

## 1. Savunma Öncesi Açık Olması Gereken 4 Şey
1. **PowerPoint:** `docs/Prezentatsiya_Titanz_Ambalaj.pptx`
2. **GitHub (Tarayıcıda 2 sekme):**
   - Ana sayfa: `https://github.com/zayn2828/KURSAVOY`
   - Dal grafiği: `https://github.com/zayn2828/KURSAVOY/network`
3. **VS Code Terminali:** `npm run dev` çalışır durumda + ikinci terminal sekmesinde `npm test` hazır.
4. **Canlı Site (Tarayıcıda 2 sekme):**
   - Müşteri Mağazası: `http://localhost:3000`
   - Yerel Admin Paneli: `http://localhost:3001`

---

## 2. Hocanın Sorma İhtimali En Yüksek 7 Soru ve Kısa Rusça Cevapları

### Soru 1: Git ve dallarla (branch) nasıl çalıştın? Kritik hata olursa ne yaparsın?
- **Rusça kısa cevap:**
  > «Используется стратегия GitFlow на GitHub. Главная ветка `main` хранит только стабильные релизы с тегами `v1.0.0`, `v1.1.0` и `v1.2.0`. Новый функционал разрабатывался в отдельных ветках `feature/*` и тестировался через `develop` и `release/v1.1.0`. В случае критической ошибки мы можем сразу откатиться на прошлую версию командой `git checkout v1.0.0` или `git revert`.»
- **Ekranda göster:** `https://github.com/zayn2828/KURSAVOY/network` veya terminalde `git log --graph --oneline --all --decorate`.

### Soru 2: Kodda hangi OOP ilkeleri ve hangi tasarım desenleri (Design Patterns) var?
- **Rusça kısa cevap:**
  > «Реализованы все 4 принципа ООП: абстрактные классы `BaseUser` и `BaseProduct`, инкапсуляция через `private` поля (`_stockCount`, `_status`), наследование (5 ролей и 4 категории товаров) и полиморфизм (расчёт скидок и стандарты качества). Применены 4 паттерна: **Factory** (`ProductFactory`), **Strategy** (`PricingStrategy` для 3-уровневых цен), **Repository** (`InventoryRepository`) и **Observer** (`LowStockAlertObserver`, `AuditLogObserver`).»

### Soru 3: Binary (ikili) serileştirme nasıl çalışıyor? Neden güvenli?
- **Rusça kısa cevap:**
  > «В классе `StoreSerializer` реализован бинарный формат `TTNZ` (.bin) с 14-байтным заголовком Big-Endian: 4 байта сигнатуры `TTNZ`, 2 байта версии, 4 байта длины и 4 байта контрольной суммы **FNV-1a**. Если файл повреждён хотя бы на 1 бит, контрольная сумма не совпадёт и система отклонит импорт — это также проверяется в Unit-тесте №7.»

### Soru 4: Yerelleştirme ve veri uluslararasılaştırması (`интернационализация данных`) nerede?
- **Rusça kısa cevap:**
  > «Интерфейс и каталог из 26 товаров переведены на 3 языка (EN, TR, RU) через внешние JSON-файлы в `resources/i18n/`. Интернационализация данных выполнена в `src/core/i18n/formatters.ts` с помощью `Intl.NumberFormat` и `Intl.DateTimeFormat`, которые автоматически меняют формат валюты, чисел и дат для `en-US`, `tr-TR` и `ru-RU`.»

### Soru 5: Kurulum paketi (установочный пакет) ve Docker nasıl çalışıyor?
- **Rusça kısa cevap:**
  > «Бизнес-логика вынесена в библиотеку `@titanz/core`. Команда `npm run package:dist` собирает её через `esbuild` и упаковывает с помощью `npm pack` в установочный пакет `release/titanz-core-1.0.0.tgz`. Для развёртывания всего приложения написан многоступенчатый `Dockerfile` (node:22-alpine) и `docker-compose.yml` с изоляцией админ-панели на `127.0.0.1:3001`.»

### Soru 6: Güvenlik neden iki ayrı portla (`3000` ve `3001`) yapıldı?
- **Rusça kısa cevap:**
  > «Публичная витрина на порту 3000 полностью изолирована и возвращает `HTTP 403` на любые запросы к `/admin`. Админ-панель привязана только к `127.0.0.1:3001` (`requireLoopback`), а пароль хранится локально в виде солёного хэша `scrypt` с Bearer-сессиями на 8 часов.»

### Soru 7: Birim testler (Unit tests) neyi test ediyor?
- **Rusça kısa cevap:**
  > «В `src/core/__tests__/core.test.ts` написано 9 автоматических тестов на базе `node:test`. Они проверяют ООП, каталог, переходы статусов заказа, 3-уровневую стратегию цен, списание склада и алерты, Regex, JSON и TTNZ Binary с проверкой порчи байта, внешние ресурсы и `Intl`-форматтеры. Все 9 тестов проходят командой `npm test`.»

---

## 3. VS Code Savunma Hızlı Kod Navigasyonu (`Ctrl+P` Dosya / `Ctrl+G` Satır)

Hoca savunmada *"Kodu aç göster"* dediğinde VS Code'da **`Ctrl+P`** ile dosya adını, **`Ctrl+G`** ile satır numarasını yazıp saniyesinde açabilirsin:

| Hoca Konusu | VS Code Dosyası | Satır | Göstereceğin Yer |
|---|---|---|---|
| **OOP (Soyutlama, Kapsülleme, Kalıtım, Çok Biçimlilik)** | `src/core/models/User.ts` | `12` | `abstract class BaseUser`, `private` alanlar ve 5 rol alt sınıfı |
| **OOP Ürünler & Factory Deseni** | `src/core/models/Product.ts` | `13` / `302` | `abstract class BaseProduct` (`_stockCount`) ve `ProductFactory.create()` |
| **Sipariş Yaşam Döngüsü** | `src/core/models/Order.ts` | `1` | `PENDING → CONFIRMED → SHIPPED / CANCELLED` geçiş korumaları |
| **Strategy Deseni (3 Kademeli Fiyat)** | `src/core/patterns/PricingStrategy.ts` | `12` / `131` | `PricingStrategy`, `RetailPricingStrategy`, `WholesalePricingStrategy`, `PricingContext` |
| **Repository & Observer Desenleri** | `src/core/patterns/InventoryRepository.ts` | `29` / `158` | `InventoryObserver`, `LowStockAlertObserver`, `AuditLogObserver`, `InventoryRepository` |
| **JSDoc & HTML Dokümantasyon** | `scripts/generate-docs.mjs` & `docs/api/index.html` | `1` | `npm run docs` → 56 sembollü otomatik HTML API dokümantasyonu |
| **Uygulama Kaynakları (`resources/`)** | `resources/config/app.config.json` | `1` | Portlar (`3000/3001`), KDV (`0.2`), 3 kademeli eşikler + `resources/icons/titanz-mark.svg` |
| **Özel Kütüphane (`@titanz/core`)** | `packages/titanz-core/package.json` | `1` | Bağımlılıksız iş mantığı kütüphanesi + `scripts/build-package.mjs` (`npm run package:dist`) |
| **Loglama (`SystemLogger`)** | `src/core/logging/Logger.ts` | `10` | `INFO/WARN/ERROR/AUDIT` seviyeleri + `server/storeService.ts` (`data/system.log`) |
| **Binary (`TTNZ`) & JSON Serileştirme** | `src/core/serialization/StoreSerializer.ts` | `58` / `93` | 14-bayt Big-Endian `TTNZ` başlığı + FNV-1a 32-bit checksum doğrulama |
| **Yerelleştirme & `Intl` Formatlama** | `src/core/i18n/formatters.ts` | `1` | `Intl.NumberFormat` / `Intl.DateTimeFormat` (`en-US`, `tr-TR`, `ru-RU`) + `resources/i18n/*.json` |
| **Regex Doğrulama** | `src/core/validation/validators.ts` | `10` | `email`, `phone` (+normalizasyon), `taxId`, `sku` düzenli ifadeleri |
| **Çift Port Güvenlik & İzolasyon** | `server.ts` & `server/auth.ts` | `55` / `164` | `:3000` portunda `/admin` → HTTP 403; `:3001` portunda `requireLoopback` + `scrypt` |
| **Docker & Konteynerleştirme** | `Dockerfile` & `docker-compose.yml` | `1` | Çok aşamalı `node:22-alpine` build + `127.0.0.1:3001` izolasyonu |
| **Unit Testler (9/9)** | `src/core/__tests__/core.test.ts` | `1` | `npm test` — 9 otomatik test (tüm modüller + FNV-1a bozulma testi + `Intl`) |
