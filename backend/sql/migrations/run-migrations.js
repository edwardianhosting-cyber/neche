import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../../src/config/db.js';

// Migration runner: applies sql/migrations/*.sql in filename order, each in
// its own transaction, recording applied files in schema_migrations.
// Safe to re-run (applied migrations are skipped). Fresh databases can also
// use sql/schema.sql directly (the seed applies it); migrations cover upgrades.
const dir = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations(filename TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
  const files = fs.readdirSync(dir).filter((f) => /^\d+.*\.sql$/.test(f)).sort();
  if (!files.length) { console.log('No migration files found.'); }
  for (const file of files) {
    const seen = await pool.query('SELECT 1 FROM schema_migrations WHERE filename=$1', [file]);
    if (seen.rowCount) { console.log(`skip (already applied): ${file}`); continue; }
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations(filename) VALUES($1)', [file]);
      await client.query('COMMIT');
      console.log(`applied: ${file}`);
    } catch (e) {
      await client.query('ROLLBACK');
      throw new Error(`Migration ${file} failed: ${e.message}`);
    } finally {
      client.release();
    }
  }
  console.log('Migrations complete.');
  await pool.end();
}
main().catch(async (e) => { console.error(e); try { await pool.end(); } catch {} process.exit(1); });
