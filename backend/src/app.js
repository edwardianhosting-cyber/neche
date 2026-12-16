import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config, bizkluxEnabled, emailEnabled, paystackEnabled } from './config/index.js';
import { pool } from './config/db.js';
import { requestLogger } from './middleware/requestLogger.js';
import { rateLimit } from './middleware/rateLimit.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { getDocsPage, getOpenapiSpec } from './controllers/docsController.js';
import authRoutes from './routes/auth.js';
import ordersRoutes from './routes/orders.js';
import menuRoutes from './routes/menu.js';
import outletsRoutes from './routes/outlets.js';
import locationsRoutes from './routes/locations.js';
import campaignsRoutes from './routes/campaigns.js';
import notificationsRoutes from './routes/notifications.js';
import customersRoutes from './routes/customers.js';
import settingsRoutes from './routes/settings.js';
import paymentsRoutes from './routes/payments.js';
import uploadsRoutes, { uploadsRoot } from './routes/uploads.js';
import cartRoutes from './routes/cart.js';

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (config.frontendOrigins.includes(origin)) return true;
  if (config.frontendUrl && origin === config.frontendUrl) return true;
  // Allow the Vercel frontend explicitly during setup.
  if (origin === 'https://nechekitchen.vercel.app') return true;
  try {
    const url = new URL(origin);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') return true;
    return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname);
  } catch {
    return false;
  }
}

// Express application assembly (no listen() here — see server.js).
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin(origin, callback) {
      callback(isAllowedOrigin(origin) ? null : new Error('Origin not allowed by CORS'), isAllowedOrigin(origin));
    },
    credentials: true,
  }));
  app.use(express.json({
    limit: '1mb',
    // Keep raw body for webhook signature verification (e.g. Paystack HMAC).
    verify: (req, _res, buf) => { req.rawBody = buf; },
  }));
  app.use(requestLogger);
  app.use(rateLimit({ windowMs: 60000, max: 300, key: 'global' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({
        ok: true,
        service: 'neches-kitchen-api',
        database: 'connected',
        integrations: {
          email: emailEnabled(),
          sms: bizkluxEnabled(),
          payments: paystackEnabled(),
          cloudinary: Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)),
        },
        port: config.port,
        env: config.env,
      });
    } catch {
      res.status(503).json({ ok: false, database: 'unavailable' });
    }
  });

  // API documentation (OpenAPI JSON + browsable page).
  app.get('/api/docs.json', getOpenapiSpec);
  app.get('/api/docs', getDocsPage);

  // Uploaded files (menu images). Only validated image uploads land here.
  fs.mkdirSync(uploadsRoot, { recursive: true });
  app.use('/uploads', express.static(uploadsRoot, { maxAge: '7d', index: false }));

  app.use('/api/auth', authRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/outlets', outletsRoutes);
app.use('/api/locations', locationsRoutes);
  app.use('/api/campaigns', campaignsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/customers', customersRoutes);
  app.use('/api', settingsRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/uploads', uploadsRoutes);

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}

export default createApp();
