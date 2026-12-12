import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import appConfig from '../../resources/config/app.config.json';
import {
  BaseProduct,
  BaseUser,
  CartItem,
  createDemoUsers,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  Language,
  OrderCustomerDetails,
  OrderRecord,
  PaymentMethod,
  PricingContext,
  PricingSummary,
  ProductCategory,
  ProductDTO,
  ProductFactory,
  UserRole,
} from '../core';

export type StorefrontSection = 'home' | 'catalog' | 'cart' | 'orders';
export type BuyerType = 'B2C' | 'B2B';

export interface CompanyProfile {
  companyName: string;
  taxId: string;
  deliveryAddress: string;
}

const LANG_STORAGE_KEY = 'titanz_storefront_lang';
const BUYER_TYPE_STORAGE_KEY = 'titanz_buyer_type';
const COMPANY_PROFILE_STORAGE_KEY = 'titanz_b2b_profile';

const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  companyName: 'Horizon Hospitality Group',
  taxId: 'HHG-482910',
  deliveryAddress: '450 Harbor Commerce Park, Building C, Suite 12',
};

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === Language.TR || saved === Language.EN || saved === Language.RU) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return Language.EN;
}

function getInitialBuyerType(): BuyerType {
  try {
    const saved = window.localStorage.getItem(BUYER_TYPE_STORAGE_KEY);
    if (saved === 'B2B' || saved === 'B2C') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'B2C';
}

function getInitialCompanyProfile(): CompanyProfile {
  try {
    const raw = window.localStorage.getItem(COMPANY_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CompanyProfile>;
      return {
        companyName: typeof parsed.companyName === 'string' ? parsed.companyName : DEFAULT_COMPANY_PROFILE.companyName,
        taxId: typeof parsed.taxId === 'string' ? parsed.taxId : DEFAULT_COMPANY_PROFILE.taxId,
        deliveryAddress:
          typeof parsed.deliveryAddress === 'string'
            ? parsed.deliveryAddress
            : DEFAULT_COMPANY_PROFILE.deliveryAddress,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_COMPANY_PROFILE;
}

function getInitialSection(): StorefrontSection {
  try {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'home' || hash === 'catalog' || hash === 'cart' || hash === 'orders') {
      return hash;
    }
  } catch {
    // ignore location errors
  }
  return 'home';
}

export function useStorefront() {
  const pricingRef = useRef(new PricingContext(undefined, appConfig.vatRate));
  const demoUsersRef = useRef(createDemoUsers());

  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [buyerType, setBuyerTypeState] = useState<BuyerType>(getInitialBuyerType);
  const [companyProfile, setCompanyProfileState] = useState<CompanyProfile>(getInitialCompanyProfile);
  const [activeSection, setActiveSectionState] = useState<StorefrontSection>(getInitialSection);
  const [selectedCatalogCategory, setSelectedCatalogCategory] = useState<ProductCategory | 'all'>('all');
  const [productDTOs, setProductDTOs] = useState<ProductDTO[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStoreData = useCallback(async () => {
    try {
      const [prodRes, orderRes] = await Promise.all([
        fetch('/api/store/products'),
        fetch('/api/store/orders'),
      ]);
      if (prodRes.ok) {
        const data = (await prodRes.json()) as { products: ProductDTO[] };
        if (Array.isArray(data.products)) {
          setProductDTOs(data.products);
        }
      }
      if (orderRes.ok) {
        const data = (await orderRes.json()) as { orders: OrderRecord[] };
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      }
    } catch {
      // Keep existing state if backend is momentarily unreachable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchStoreData();
  }, [fetchStoreData]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'home' || hash === 'catalog' || hash === 'cart' || hash === 'orders') {
        setActiveSectionState(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActiveSection = useCallback((section: StorefrontSection) => {
    setActiveSectionState(section);
    try {
      if (window.location.hash !== `#${section}`) {
        window.history.pushState(null, '', `#${section}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // ignore history errors
    }
  }, []);

  const openCatalogCategory = useCallback(
    (category: ProductCategory | 'all') => {
      setSelectedCatalogCategory(category);
      setActiveSection('catalog');
    },
    [setActiveSection]
  );

  const setBuyerType = useCallback((nextType: BuyerType) => {
    setBuyerTypeState(nextType);
    try {
      window.localStorage.setItem(BUYER_TYPE_STORAGE_KEY, nextType);
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveCompanyProfile = useCallback((nextProfile: CompanyProfile) => {
    const sanitized: CompanyProfile = {
      companyName: nextProfile.companyName.trim(),
      taxId: nextProfile.taxId.trim(),
      deliveryAddress: nextProfile.deliveryAddress.trim(),
    };
    setCompanyProfileState(sanitized);
    try {
      window.localStorage.setItem(COMPANY_PROFILE_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // ignore storage errors
    }
  }, []);

  const products: BaseProduct[] = useMemo(() => {
    return productDTOs.map((dto) => ProductFactory.create(dto));
  }, [productDTOs]);

  const currentCustomer: BaseUser = useMemo(() => {
    return buyerType === 'B2B'
      ? demoUsersRef.current[UserRole.WHOLESALE_CUSTOMER]
      : demoUsersRef.current[UserRole.RETAIL_CUSTOMER];
  }, [buyerType]);

  const pricingSummary: PricingSummary = useMemo(() => {
    return pricingRef.current.calculateCart(cart, products, currentCustomer);
  }, [cart, products, currentCustomer]);

  const totalCartPacks = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.packs, 0);
  }, [cart]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, []);

  const addToCart = useCallback(
    (productId: string, packsToAdd = 1) => {
      const product = products.find((p) => p.id === productId);
      if (!product || product.stockCount <= 0) return;

      setCart((prev) => {
        const existing = prev.find((item) => item.productId === productId);
        const nextQty = Math.min(product.stockCount, (existing ? existing.packs : 0) + packsToAdd);
        if (existing) {
          return prev.map((item) =>
            item.productId === productId ? { ...item, packs: nextQty } : item
          );
        }
        return [...prev, { productId, packs: nextQty }];
      });
    },
    [products]
  );

  const updateCartPacks = useCallback(
    (productId: string, nextPacks: number) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      if (nextPacks <= 0) {
        setCart((prev) => prev.filter((item) => item.productId !== productId));
        return;
      }
      const clamped = Math.min(product.stockCount, nextPacks);
      setCart((prev) =>
        prev.map((item) => (item.productId === productId ? { ...item, packs: clamped } : item))
      );
    },
    [products]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const reportValidationError = useCallback((field: string, message: string) => {
    void fetch('/api/store/validation-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field, message }),
    }).catch(() => undefined);
  }, []);

  const placeOrder = useCallback(
    async (
      customer: OrderCustomerDetails,
      paymentMethod: PaymentMethod,
      selectedBuyerType: BuyerType
    ): Promise<OrderRecord> => {
      const res = await fetch('/api/store/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerType: selectedBuyerType,
          customer,
          paymentMethod,
          cart,
          language,
        }),
      });

      const data = (await res.json()) as {
        order?: OrderRecord;
        products?: ProductDTO[];
        error?: string;
      };

      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Unable to place order.');
      }

      if (selectedBuyerType === 'B2B') {
        saveCompanyProfile({
          companyName: customer.companyName ?? '',
          taxId: customer.taxId ?? '',
          deliveryAddress: customer.deliveryAddress,
        });
      }

      if (Array.isArray(data.products)) {
        setProductDTOs(data.products);
      }
      setOrders((prev) => [data.order!, ...prev]);
      setCart([]);
      return data.order;
    },
    [cart, language, saveCompanyProfile]
  );

  const reorderFromHistory = useCallback(
    (order: OrderRecord) => {
      const validLines: CartItem[] = [];
      for (const item of order.items) {
        const prod = products.find((p) => p.id === item.productId);
        if (prod && prod.stockCount > 0) {
          validLines.push({
            productId: item.productId,
            packs: Math.min(item.packs, prod.stockCount),
          });
        }
      }
      setBuyerType(order.customerType);
      setCart(validLines);
      setActiveSection('cart');
    },
    [products, setBuyerType, setActiveSection]
  );

  return {
    language,
    setLanguage,
    buyerType,
    setBuyerType,
    companyProfile,
    saveCompanyProfile,
    currentCustomer,
    activeSection,
    setActiveSection,
    selectedCatalogCategory,
    setSelectedCatalogCategory,
    openCatalogCategory,
    products,
    orders,
    cart,
    loading,
    totalCartPacks,
    pricingSummary,
    refreshStore: fetchStoreData,
    addToCart,
    updateCartPacks,
    removeFromCart,
    placeOrder,
    reportValidationError,
    reorderFromHistory,
  };
}
