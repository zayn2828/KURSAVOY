import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer, type ViteDevServer } from 'vite';
import appConfig from './resources/config/app.config.json';
import { OrderStatus, StoreSerializer } from './src/core/index';
import { extractBearerToken, LocalAdminAuthService, requireLoopback } from './server/auth';
import { SharedStoreService } from './server/storeService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';

function parseValidPort(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < 1024 || parsed > 65535) {
    return fallback;
  }
  return parsed;
}

// Default ports loaded from external /resources/config/app.config.json
const STOREFRONT_PORT = isProd
  ? parseValidPort(process.env.PORT, appConfig.ports.publicStorefront)
  : appConfig.ports.publicStorefront;
const ADMIN_PORT = appConfig.ports.localAdminPanel;
const ADMIN_HOST =
  process.env.ALLOW_DOCKER_BRIDGE_ADMIN === 'true' ? '0.0.0.0' : '127.0.0.1';

async function bootstrap() {
  const storeService = new SharedStoreService();
  const authService = new LocalAdminAuthService();

  let vite: ViteDevServer | null = null;
  if (!isProd) {
    vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'custom',
    });
  }

  const distDir = path.resolve(__dirname, 'dist');

  // =========================================================================
  // 1. PUBLIC CUSTOMER STOREFRONT SERVER (Port 3000 — B2C & B2B Customers ONLY)
  // =========================================================================
  const storefrontApp = express();
  storefrontApp.use(express.json({ limit: '2mb' }));

  // Strictly block any admin entry or admin API on the public storefront port
  storefrontApp.use(['/admin', '/admin.html', '/api/admin'], (_req, res) => {
    res.status(403).json({
      error: 'Admin & Operations Panel is isolated and accessible only on localhost:3001.',
    });
  });

  storefrontApp.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'titanz-ambalaj-storefront', port: STOREFRONT_PORT });
  });

  storefrontApp.get('/api/store/products', (_req, res) => {
    res.json({ products: storeService.getProducts() });
  });

  storefrontApp.get('/api/store/orders', (_req, res) => {
    res.json({ orders: storeService.getOrders() });
  });

  storefrontApp.post('/api/store/orders', (req, res) => {
    try {
      const created = storeService.placeCustomerOrder(req.body);
      res.status(201).json({ order: created, products: storeService.getProducts() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to place order.',
      });
    }
  });

  storefrontApp.post('/api/store/validation-error', (req, res) => {
    const field = typeof req.body?.field === 'string' ? req.body.field.slice(0, 40) : 'unknown';
    const message =
      typeof req.body?.message === 'string' ? req.body.message.slice(0, 200) : 'Validation failed';
    storeService.recordValidationError('STOREFRONT', field, message);
    res.status(204).end();
  });

  if (vite) {
    storefrontApp.use(vite.middlewares);
    storefrontApp.use(async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite!.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    storefrontApp.use(express.static(distDir, { index: false }));
    storefrontApp.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // =========================================================================
  // 2. LOCALHOST-ONLY ADMIN & OPERATIONS PANEL SERVER (127.0.0.1:3001)
  // =========================================================================
  const adminApp = express();
  adminApp.use(requireLoopback);
  adminApp.use(express.json({ limit: '5mb' }));

  adminApp.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'titanz-ambalaj-local-admin', port: ADMIN_PORT });
  });

  // Auth routes (unauthenticated entrypoints for setup & sign-in)
  adminApp.get('/api/admin/auth/status', (req, res) => {
    const token = extractBearerToken(req);
    const session = authService.verifyToken(token);
    res.json({
      setupRequired: authService.isSetupRequired(),
      authenticated: Boolean(session),
      username: session?.username || authService.getConfiguredUsername(),
    });
  });

  adminApp.post('/api/admin/auth/setup', (req, res) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username : 'admin';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const session = authService.setupFirstAdmin(username, password);
      storeService.logAdminAuth('ADMIN_SETUP', `Local admin account "${session.username}" initialized.`);
      res.status(201).json({ token: session.token, username: session.username });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Admin setup failed.',
      });
    }
  });

  adminApp.post('/api/admin/auth/login', (req, res) => {
    const username = typeof req.body?.username === 'string' ? req.body.username : 'admin';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const session = authService.login(username, password);
    if (!session) {
      storeService.logAdminAuth('LOGIN_FAILED', `Failed login attempt on localhost admin panel.`);
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }
    storeService.logAdminAuth('LOGIN_SUCCESS', `Local admin "${session.username}" signed in.`);
    res.json({ token: session.token, username: session.username });
  });

  adminApp.post('/api/admin/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    authService.revokeToken(token);
    res.status(204).end();
  });

  // Server-side Bearer session check for all protected Admin API routes
  const requireAdminAuth: express.RequestHandler = (req, res, next) => {
    const token = extractBearerToken(req);
    const session = authService.verifyToken(token);
    if (!session) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.locals.adminUsername = session.username;
    next();
  };

  adminApp.get('/api/admin/state', requireAdminAuth, (_req, res) => {
    const snapshot = storeService.buildSnapshot();
    const binary = StoreSerializer.serializeToBinary(snapshot);
    res.json({
      products: storeService.getProducts(),
      orders: storeService.getOrders(),
      lowStockAlerts: storeService.getLowStockAlerts(),
      logs: storeService.getLogs(),
      binaryPreview: {
        byteLength: binary.byteLength,
        hex: StoreSerializer.formatHexPreview(binary, 48),
      },
    });
  });

  adminApp.post('/api/admin/orders/:id/confirm', requireAdminAuth, (req, res) => {
    try {
      const order = storeService.confirmOrder(String(req.params.id), res.locals.adminUsername);
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Confirmation failed.' });
    }
  });

  adminApp.patch('/api/admin/orders/:id/status', requireAdminAuth, (req, res) => {
    try {
      const nextStatus = req.body?.status as OrderStatus;
      const order = storeService.updateOrderStatus(
        String(req.params.id),
        nextStatus,
        res.locals.adminUsername
      );
      res.json({ order });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Status update failed.' });
    }
  });

  adminApp.post('/api/admin/products', requireAdminAuth, (req, res) => {
    try {
      const product = storeService.upsertProduct(req.body.product, false, req.body.language);
      res.status(201).json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Create product failed.' });
    }
  });

  adminApp.put('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    try {
      const product = storeService.upsertProduct(
        { ...req.body.product, id: String(req.params.id) },
        true,
        req.body.language
      );
      res.json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update product failed.' });
    }
  });

  adminApp.delete('/api/admin/products/:id', requireAdminAuth, (req, res) => {
    try {
      storeService.deleteProduct(String(req.params.id), res.locals.adminUsername);
      res.status(204).end();
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Delete failed.' });
    }
  });

  adminApp.post('/api/admin/products/:id/stock', requireAdminAuth, (req, res) => {
    try {
      const delta = Number(req.body?.delta);
      const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'Manual stock update';
      const product = storeService.adjustStock(String(req.params.id), delta, reason);
      res.json({ product });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Stock adjustment failed.' });
    }
  });

  adminApp.get('/api/admin/logs/export', requireAdminAuth, (_req, res) => {
    const text = storeService.exportLogFileText();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="titanz-ambalaj.log"');
    res.send(text);
  });

  adminApp.delete('/api/admin/logs', requireAdminAuth, (_req, res) => {
    storeService.clearLogs();
    res.status(204).end();
  });

  adminApp.get('/api/admin/export/json', requireAdminAuth, (_req, res) => {
    const json = storeService.exportJson();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="titanz-ambalaj-snapshot.json"');
    res.send(json);
  });

  adminApp.get('/api/admin/export/binary', requireAdminAuth, (_req, res) => {
    const binary = storeService.exportBinary();
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment; filename="titanz-ambalaj-snapshot.bin"');
    res.send(Buffer.from(binary));
  });

  adminApp.post('/api/admin/import/json', requireAdminAuth, (req, res) => {
    try {
      const rawJson = typeof req.body?.json === 'string' ? req.body.json : JSON.stringify(req.body);
      const snapshot = StoreSerializer.deserializeFromJson(rawJson);
      storeService.importSnapshot(snapshot, 'JSON');
      res.json({ ok: true, products: snapshot.products.length, orders: snapshot.orders.length });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid JSON snapshot.' });
    }
  });

  adminApp.post(
    '/api/admin/import/binary',
    requireAdminAuth,
    express.raw({ type: 'application/octet-stream', limit: '5mb' }),
    (req, res) => {
      try {
        if (!Buffer.isBuffer(req.body)) {
          throw new Error('Expected raw binary payload.');
        }
        const bytes = new Uint8Array(req.body.buffer, req.body.byteOffset, req.body.byteLength);
        const snapshot = StoreSerializer.deserializeFromBinary(bytes);
        storeService.importSnapshot(snapshot, 'BINARY');
        res.json({ ok: true, products: snapshot.products.length, orders: snapshot.orders.length });
      } catch (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid Binary snapshot.' });
      }
    }
  );

  if (vite) {
    adminApp.use(vite.middlewares);
    adminApp.use(async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'admin.html');
        const rawHtml = fs.readFileSync(templatePath, 'utf-8');
        const transformed = await vite!.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        next(err);
      }
    });
  } else {
    adminApp.use(express.static(distDir, { index: false }));
    adminApp.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'admin.html'));
    });
  }

  const storefrontServer = storefrontApp.listen(STOREFRONT_PORT, '0.0.0.0', () => {
    console.log(
      `[Titanz Ambalaj] Public Customer Storefront listening on http://localhost:${STOREFRONT_PORT}`
    );
  });

  storefrontServer.on('error', (err) => {
    console.error('[Titanz Ambalaj] Storefront server error:', err);
  });

  const adminServer = adminApp.listen(ADMIN_PORT, ADMIN_HOST, () => {
    console.log(
      `[Titanz Ambalaj] Localhost-Only Admin Panel listening on http://${ADMIN_HOST}:${ADMIN_PORT}`
    );
  });

  adminServer.on('error', (err) => {
    console.warn(
      `[Titanz Ambalaj] Could not bind Local Admin Panel on ${ADMIN_HOST}:${ADMIN_PORT} (${err.message}).`
    );
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Titanz Ambalaj servers:', err);
  process.exit(1);
});
