import { TRANSLATIONS } from './i18n/translations';
import { useStorefront } from './state/useStorefront';
import { StorefrontHeader } from './components/StorefrontHeader';
import { StorefrontToolbar } from './components/StorefrontToolbar';
import { HomeView } from './components/HomeView';
import { StorefrontView } from './components/StorefrontView';
import { CartCheckoutView } from './components/CartCheckoutView';
import { OrdersView } from './components/OrdersView';

/**
 * Public Customer Storefront Application (Port 3000):
 * Multi-page B2C & lightweight Corporate B2B storefront (Home, Catalog, Cart & Checkout, Orders & Account).
 * Contains ZERO Admin, Operator, or Warehouse controls.
 */
export default function App() {
  const store = useStorefront();
  const t = TRANSLATIONS[store.language];

  const handleNavigate = (section: typeof store.activeSection) => {
    store.setActiveSection(section);
    void store.refreshStore();
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <StorefrontHeader
        t={t}
        activeSection={store.activeSection}
        onNavigate={handleNavigate}
        cartPacks={store.totalCartPacks}
      />

      <StorefrontToolbar
        t={t}
        buyerType={store.buyerType}
        onSelectBuyerType={store.setBuyerType}
        language={store.language}
        onSelectLanguage={store.setLanguage}
      />

      <main className="flex-1">
        {store.activeSection === 'home' && (
          <HomeView
            t={t}
            buyerType={store.buyerType}
            products={store.products}
            cartPacks={store.totalCartPacks}
            onNavigate={handleNavigate}
            onOpenCategory={store.openCatalogCategory}
            onSelectBuyerType={store.setBuyerType}
          />
        )}

        {store.activeSection === 'catalog' && (
          <StorefrontView
            t={t}
            language={store.language}
            buyerType={store.buyerType}
            currentUser={store.currentCustomer}
            products={store.products}
            selectedCategory={store.selectedCatalogCategory}
            onSelectCategory={store.setSelectedCatalogCategory}
            onAddToCart={store.addToCart}
            onSelectBuyerType={store.setBuyerType}
          />
        )}

        {store.activeSection === 'cart' && (
          <CartCheckoutView
            t={t}
            language={store.language}
            buyerType={store.buyerType}
            onSelectBuyerType={store.setBuyerType}
            companyProfile={store.companyProfile}
            currentUser={store.currentCustomer}
            pricing={store.pricingSummary}
            onUpdatePacks={store.updateCartPacks}
            onRemoveItem={store.removeFromCart}
            onPlaceOrder={store.placeOrder}
            onValidationError={store.reportValidationError}
            onNavigateCatalog={() => handleNavigate('catalog')}
            onNavigateOrders={() => handleNavigate('orders')}
          />
        )}

        {store.activeSection === 'orders' && (
          <OrdersView
            t={t}
            language={store.language}
            buyerType={store.buyerType}
            onSelectBuyerType={store.setBuyerType}
            companyProfile={store.companyProfile}
            onSaveCompanyProfile={store.saveCompanyProfile}
            orders={store.orders}
            onReorder={store.reorderFromHistory}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200 bg-neutral-50 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p className="font-medium text-neutral-700">{t.footer.tagline}</p>
          <p>{t.footer.copyright}</p>
        </div>
      </footer>
    </div>
  );
}
