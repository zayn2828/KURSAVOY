# Yarınki Sözlü Savunma — VS Code Kod Açtırma Rehberi (Titanz Ambalaj)

Hoca yarın **"VS Code'u aç, şu kodu anlat"** dediğinde panik yapmadan doğrudan ilgili dosyayı **`Ctrl + P`** ile açıp **`Ctrl + G`** ile satıra gidebilir, altındaki **3 kısa Rusça cümleyi** okuyabilirsin.

---

## 1. Паттерн «Фабричный метод» (Factory Method)
- **VS Code kısayol:** `Ctrl+P` → `src/core/models/Product.ts` → `Ctrl+G` → `302`
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«Здесь реализован порождающий паттерн Фабричный метод — класс `ProductFactory` со статическим методом `create(dto)`.»*
  2. *«Он принимает данные товара из JSON, проверяет поле категории через `switch` и сам создаёт нужный подкласс: пищевой контейнер, стакан, медицинское изделие или упаковку.»*
  3. *«Возвращается единый абстрактный тип `BaseProduct`, поэтому витрина и сервер не зависят от конкретных классов товаров.»*
- **Türkçe anlamı:**
  1. Burada yaratıcı desen olan Fabrika Metodu (`ProductFactory.create`) var.
  2. JSON’dan gelen ürün verisinin kategorisini `switch` ile kontrol edip uygun alt sınıfı kendisi oluşturur.
  3. Dışarıya ortak soyut tip olan `BaseProduct` döner; böylece vitrin ve sunucu somut sınıflara bağımlı kalmaz.

---

## 2. Паттерн «Стратегия» (Strategy) — 3 Seviyeli Fiyat + B2B %5
- **VS Code kısayol:** `Ctrl+P` → `src/core/patterns/PricingStrategy.ts` → `Ctrl+G` → `12` (Strateji), `52` (`RetailPricingStrategy`), `131` (`PricingContext`)
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«Здесь реализован поведенческий паттерн Стратегия: интерфейс `PricingStrategy` задаёт метод `calculateUnitPrice`, а два класса — `RetailPricingStrategy` и `WholesalePricingStrategy` — реализуют розничный и оптовый расчёт.»*
  2. *«Контекст `PricingContext` в методе `resolveAutomaticStrategy` автоматически выбирает нужную стратегию в зависимости от режима B2C или B2B и количества упаковок (1–9, 10–49 или 50+).»*
  3. *«В оптовой стратегии дополнительно применяется контрактная скидка 5% через полиморфный метод `user.getAccountDiscountRate()`, затем считается НДС 20%.»*
- **Türkçe anlamı:**
  1. Burada Strateji deseni var: `PricingStrategy` arayüzü ve 2 strateji sınıfı (Perakende ve Toptan).
  2. `PricingContext` müşteri tipine (B2C/B2B) ve paket sayısına göre (1–9, 10–49, 50+) uygun stratejiyi otomatik seçer.
  3. Toptan stratejide B2B %5 indirim polimorfik metotla uygulanır, ardından %20 KDV hesaplanır.

---

## 3. Паттерн «Репозиторий» (Repository) — Atomik Stok Düşümü
- **VS Code kısayol:** `Ctrl+P` → `src/core/patterns/InventoryRepository.ts` → `Ctrl+G` → `158` (`InventoryRepository`), `260` (`deductForOrder`)
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«Класс `InventoryRepository` реализует паттерн Репозиторий и скрывает внутри коллекцию товаров `Map<string, BaseProduct>`.»*
  2. *«Все операции — поиск, добавление, удаление товара и списание остатков — идут только через методы репозитория.»*
  3. *«Метод `deductForOrder` работает атомарно в два этапа: сначала проверяет остатки по всем строкам заказа, и только если всего хватает — списывает склад, иначе выбрасывает ошибку и ничего не портит.»*
- **Türkçe anlamı:**
  1. `InventoryRepository` Repository desenini uygular ve ürün koleksiyonunu (`Map`) içeride gizler.
  2. Arama, ekleme, silme ve stok düşümü sadece bu sınıfın metotları üzerinden yapılır.
  3. `deductForOrder` iki aşamalı atomik çalışır: önce tüm kalemlerde stok var mı bakar, hepsi yeterliyse düşer; yoksa hata fırlatıp stoğu bozmaz.

---

## 4. Паттерн «Наблюдатель» (Observer) — Düşük Stok Uyarısı ve Log
- **VS Code kısayol:** `Ctrl+P` → `src/core/patterns/InventoryRepository.ts` → `Ctrl+G` → `29` (`InventoryObserver`), `50` (`LowStockAlertObserver`), `105` (`AuditLogObserver`)
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«В этом же файле реализован паттерн Наблюдатель через интерфейс `InventoryObserver` и методы `subscribe` и `notify` в репозитории.»*
  2. *«При любом изменении склада репозиторий рассылает событие `InventoryEvent` двум подписчикам: `LowStockAlertObserver` и `AuditLogObserver`.»*
  3. *«Первый автоматически создаёт предупреждение о низком остатке для панели склада, а второй записывает событие `AUDIT` и `WARN` в системный журнал.»*
- **Türkçe anlamı:**
  1. Aynı dosyada Observer deseni var: `InventoryObserver` arayüzü ve `subscribe`/`notify` metotları.
  2. Stok her değiştiğinde iki aboneye otomatik olay gönderilir: `LowStockAlertObserver` ve `AuditLogObserver`.
  3. İlki düşük stok uyarısını günceller, ikincisi olayı sistem loguna (`AUDIT`/`WARN`) yazar.

---

## 5. Принципы ООП (Абстракция, Инкапсуляция, Наследование, Полиморфизм)
- **VS Code kısayol:** `Ctrl+P` → `src/core/models/User.ts` → `Ctrl+G` → `12` (ve `src/core/models/Order.ts:16`)
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«Абстракция и наследование: есть абстрактный класс `BaseUser` и пять наследников ролей — `RetailCustomer`, `WholesaleCustomer`, `OperatorUser`, `WarehouseManagerUser` и `AdminUser`.»*
  2. *«Инкапсуляция: поля `_id`, `_email`, `_phone` и остаток `_stockCount` в товаре объявлены как `private`, их можно менять только через валидирующие методы.»*
  3. *«Полиморфизм: метод `getAccountDiscountRate()` у розничного клиента возвращает 0, а у оптового B2B — 0.05 (5%), без лишних `if/switch`.»*
- **Türkçe anlamı:**
  1. Soyutlama ve Kalıtım: `BaseUser` soyut sınıfından 5 rol sınıfı türer.
  2. Kapsülleme: `_email`, `_phone`, `_stockCount` gibi alanlar `private`’dır, sadece doğrulamalı metotlarla değiştirilir.
  3. Çok Biçimlilik: `getAccountDiscountRate()` perakendede `0`, B2B’de `0.05` (%5) döner.

---

## 6. Двоичная сериализация TTNZ + JSON и контроль FNV-1a
- **VS Code kısayol:** `Ctrl+P` → `src/core/serialization/StoreSerializer.ts` → `Ctrl+G` → `26` (`computeFnv1a32`), `93` (`serializeToBinary`), `124` (`deserializeFromBinary`)
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«Класс `StoreSerializer` сохраняет и загружает снимок магазина в двух форматах: текстовом JSON и авторском двоичном формате `TTNZ` (`.bin`).»*
  2. *«В бинарном кадре записывается 14-байтный заголовок Big-Endian через `DataView`: сигнатура `TTNZ`, версия `1`, длина данных и 32-битная контрольная сумма `FNV-1a`.»*
  3. *«Это уменьшает размер файла на 21,03% (с 42 686 до 33 708 байт) и гарантированно ловит повреждение даже одного бита при импорте.»*
- **Türkçe anlamı:**
  1. `StoreSerializer` mağaza yedeğini hem JSON hem de özel `TTNZ` (`.bin`) ikili formatında kaydeder/okur.
  2. İkili paketin başında `DataView` ile 14 baytlık başlık (`TTNZ` imzası, versiyon, uzunluk, FNV-1a sağlama toplamı) vardır.
  3. JSON’a göre %21,03 yer kazandırır ve tek bit bile bozulursa içe aktarmayı reddeder.

---

## 7. Регулярные выражения (RegEx) и локализация (Intl)
- **VS Code kısayol:** `Ctrl+P` → `src/core/validation/validators.ts` → `Ctrl+G` → `10` (RegEx) ve `src/core/i18n/formatters.ts` → `Ctrl+G` → `36` (Intl)
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«В `validators.ts` описаны 4 регулярных выражения: для проверки Email, телефона после нормализации, кода компании (ИНН) и артикула SKU формата `TIT-XX-000`.»*
  2. *«В `formatters.ts` используется стандартный `ECMAScript Intl API` (`Intl.NumberFormat` и `Intl.DateTimeFormat`), который автоматически меняет формат валюты, чисел и дат для локалей EN, TR и RU.»*
- **Türkçe anlamı:**
  1. `validators.ts` içinde Email, telefon, şirket kodu ve `TIT-XX-000` SKU için 4 düzenli ifade vardır.
  2. `formatters.ts` içindeki `Intl API` ile para birimi, sayı ve tarih formatları seçilen dile (EN/TR/RU) göre otomatik uyarlanır.

---

## 8. Двухпортовая архитектура безопасности и Unit-тесты
- **VS Code kısayol:** `Ctrl+P` → `server.ts` → `Ctrl+G` → `1` ve `src/core/__tests__/core.test.ts` → `Ctrl+G` → `36`
- **Hoca sorarsa ne söyleyeceksin (RU):**
  1. *«Сервер `server.ts` физически разделяет систему на два порта: публичная витрина на порту 3000 (маршруты `/admin` возвращают ошибку 403) и локальная админ-панель строго на `127.0.0.1:3001` с паролем `scrypt` и Bearer-токеном.»*
  2. *«Команда `npm test` запускает 9 автоматических Unit-тестов в `node:test`, которые проверяют ООП, все 4 паттерна, RegEx, сериализацию `TTNZ` и локализацию `Intl` — все 9 проходят за 0,5 секунды.»*
- **Türkçe anlamı:**
  1. `server.ts` vitrini 3000 portunda, admin panelini ise sadece `127.0.0.1:3001` yerel portunda (`scrypt` + Bearer) izole eder.
  2. `npm test` komutu `node:test` ile 9 otomatik birim testini 0,5 saniyede çalıştırır ve tümü geçer.
