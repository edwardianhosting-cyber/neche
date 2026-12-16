import pg from 'pg';
import { config } from './index.js';

const { Pool } = pg;

// Production-ready connection pool tuned for heavy traffic.
// max: concurrent connections the DB can handle.
// idleTimeoutMillis: close idle connections after 30s.
// connectionTimeoutMillis: fail fast if a connection can't be acquired.
// maxUses: recycle connections periodically to avoid stale prepared statements.
export const pool = globalThis.__NECHE_TEST_POOL || new Pool({
  connectionString: config.databaseUrl || undefined,
  ssl: config.databaseUrl && !/localhost|127\.0\.0\.1/.test(config.databaseUrl)
    ? { rejectUnauthorized: false }
    : undefined,
  max: Number(process.env.PG_POOL_MAX || '25'),
  min: Number(process.env.PG_POOL_MIN || '2'),
  idleTimeoutMillis: Number(process.env.PG_IDLE_TIMEOUT || '30000'),
  connectionTimeoutMillis: Number(process.env.PG_CONNECT_TIMEOUT || '5000'),
  maxUses: Number(process.env.PG_MAX_USES || '7500'),
});

// Log pool errors so operators can see connection pressure.
pool.on('error', (err) => {
  console.error('[pg] unexpected pool error:', err.message);
});
pool.on('connect', () => {
  // No-op hook kept for future per-connection setup (e.g. SET application_name).
});
