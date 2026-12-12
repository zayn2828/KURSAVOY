import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BaseProduct,
  Language,
  LogEntry,
  LowStockAlert,
  OrderRecord,
  OrderStatus,
  ProductDTO,
  ProductFactory,
} from '../core';

export interface BinaryPreview {
  byteLength: number;
  hex: string;
}

export type AdminAuthPhase = 'loading' | 'setup' | 'login' | 'authenticated';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function useAdminStore() {
  // Security rule: hold session Bearer token strictly in React memory — never localStorage/sessionStorage
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authPhase, setAuthPhase] = useState<AdminAuthPhase>('loading');
  const [adminUsername, setAdminUsername] = useState<string>('admin');
  const [language, setLanguage] = useState<Language>(Language.EN);

  const [productDtos, setProductDtos] = useState<ProductDTO[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockAlert[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [binaryPreview, setBinaryPreview] = useState<BinaryPreview>({ byteLength: 0, hex: '' });
  const [syncing, setSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const tokenRef = useRef<string | null>(null);
  tokenRef.current = authToken;

  const products: BaseProduct[] = useMemo(
    () => productDtos.map((dto) => ProductFactory.create(dto)),
    [productDtos]
  );

  const checkAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/status');
      if (!res.ok) {
        setAuthPhase('login');
        return;
      }
      const data = (await res.json()) as {
        setupRequired: boolean;
        authenticated: boolean;
        username?: string;
      };
      if (data.username) {
        setAdminUsername(data.username);
      }
      if (data.setupRequired) {
        setAuthPhase('setup');
      } else {
        setAuthPhase('login');
      }
    } catch {
      setAuthPhase('login');
    }
  }, []);

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  const handleUnauthorized = useCallback(() => {
    setAuthToken(null);
    setAuthPhase('login');
  }, []);

  const refreshState = useCallback(
    async (explicitToken?: string) => {
      const token = explicitToken ?? tokenRef.current;
      if (!token) return;
      setSyncing(true);
      try {
        const res = await fetch('/api/admin/state', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as {
          products: ProductDTO[];
          orders: OrderRecord[];
          lowStockAlerts: LowStockAlert[];
          logs: LogEntry[];
          binaryPreview: BinaryPreview;
        };
        setProductDtos(data.products);
        setOrders(data.orders);
        setLowStockAlerts(data.lowStockAlerts);
        setLogs(data.logs);
        setBinaryPreview(data.binaryPreview);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      } finally {
        setSyncing(false);
      }
    },
    [handleUnauthorized]
  );

  // Periodically pull storefront changes while signed into the local admin panel
  useEffect(() => {
    if (authPhase !== 'authenticated' || !authToken) return;
    const timer = window.setInterval(() => {
      void refreshState();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [authPhase, authToken, refreshState]);

  const setupAdmin = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as { token?: string; username?: string; error?: string };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Setup failed.' };
        }
        setAuthToken(data.token);
        setAdminUsername(data.username || username);
        setAuthPhase('authenticated');
        await refreshState(data.token);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach local admin server.' };
      }
    },
    [refreshState]
  );

  const login = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as { token?: string; username?: string; error?: string };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Invalid credentials.' };
        }
        setAuthToken(data.token);
        setAdminUsername(data.username || username);
        setAuthPhase('authenticated');
        await refreshState(data.token);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach local admin server.' };
      }
    },
    [refreshState]
  );

  const logout = useCallback(async () => {
    const token = tokenRef.current;
    if (token) {
      try {
        await fetch('/api/admin/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setAuthToken(null);
    setProductDtos([]);
    setOrders([]);
    setLowStockAlerts([]);
    setLogs([]);
    setAuthPhase('login');
  }, []);

  const confirmOrder = useCallback(
    async (orderId: string): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/confirm`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Unable to confirm order.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, refreshState]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Unable to update order status.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, refreshState]
  );

  const saveProduct = useCallback(
    async (dto: ProductDTO, isEdit: boolean): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const url = isEdit
        ? `/api/admin/products/${encodeURIComponent(dto.id)}`
        : '/api/admin/products';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ product: dto, language }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Unable to save product.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, language, refreshState]
  );

  const deleteProduct = useCallback(
    async (productId: string): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Unable to delete product.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, refreshState]
  );

  const adjustStock = useCallback(
    async (productId: string, delta: number, reason: string): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}/stock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ delta, reason }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Stock adjustment failed.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, refreshState]
  );

  const clearLogs = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return;
    const res = await fetch('/api/admin/logs', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      handleUnauthorized();
      return;
    }
    await refreshState();
  }, [handleUnauthorized, refreshState]);

  const downloadLogs = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return;
    const res = await fetch('/api/admin/logs/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      handleUnauthorized();
      return;
    }
    if (!res.ok) return;
    const text = await res.text();
    triggerDownload(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'titanz-ambalaj.log');
  }, [handleUnauthorized]);

  const exportJson = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return;
    const res = await fetch('/api/admin/export/json', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      handleUnauthorized();
      return;
    }
    if (!res.ok) return;
    const text = await res.text();
    triggerDownload(new Blob([text], { type: 'application/json' }), 'titanz-ambalaj-snapshot.json');
  }, [handleUnauthorized]);

  const exportBinary = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return;
    const res = await fetch('/api/admin/export/binary', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.status === 401) {
      handleUnauthorized();
      return;
    }
    if (!res.ok) return;
    const buffer = await res.arrayBuffer();
    triggerDownload(
      new Blob([buffer], { type: 'application/octet-stream' }),
      'titanz-ambalaj-snapshot.bin'
    );
  }, [handleUnauthorized]);

  const importJson = useCallback(
    async (rawJson: string): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const res = await fetch('/api/admin/import/json', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ json: rawJson }),
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Invalid JSON snapshot.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, refreshState]
  );

  const importBinary = useCallback(
    async (buffer: ArrayBuffer): Promise<{ ok: boolean; error?: string }> => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Not authenticated.' };
      const res = await fetch('/api/admin/import/binary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/octet-stream',
          Authorization: `Bearer ${token}`,
        },
        body: buffer,
      });
      if (res.status === 401) {
        handleUnauthorized();
        return { ok: false, error: 'Session expired.' };
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: body.error || 'Invalid Binary snapshot.' };
      }
      await refreshState();
      return { ok: true };
    },
    [handleUnauthorized, refreshState]
  );

  return {
    authPhase,
    adminUsername,
    language,
    setLanguage,
    products,
    orders,
    lowStockAlerts,
    logs,
    binaryPreview,
    syncing,
    lastSyncedAt,
    setupAdmin,
    login,
    logout,
    refreshState,
    confirmOrder,
    updateOrderStatus,
    saveProduct,
    deleteProduct,
    adjustStock,
    clearLogs,
    downloadLogs,
    exportJson,
    exportBinary,
    importJson,
    importBinary,
  };
}
