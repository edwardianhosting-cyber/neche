import pg from 'pg';
import { config } from './index.js';

const { Pool } = pg;

// Tests may inject an in-memory pool via globalThis.__NECHE_TEST_POOL before
// importing the app (see tests/api.integration.test.js). Production always
// uses a real PostgreSQL pool from DATABASE_URL (Neon in deployment).
export const pool = globalThis.__NECHE_TEST_POOL || new Pool({
  connectionString: config.databaseUrl || undefined,
  ssl: config.databaseUrl && !/localhost|127\.0\.0\.1/.test(config.databaseUrl)
    ? { rejectUnauthorized: false }
    : undefined,
});
