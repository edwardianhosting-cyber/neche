import 'dotenv/config';
import { pool } from '../src/config/db.js';

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM order_events');
    await client.query('DELETE FROM payments');
    await client.query('DELETE FROM feedback');
    await client.query('DELETE FROM loyalty_transactions');
    await client.query('DELETE FROM notifications');
    await client.query('DELETE FROM campaigns');
    await client.query('DELETE FROM email_logs');
    await client.query('DELETE FROM email_jobs');
    await client.query('DELETE FROM audit_logs');
    await client.query('DELETE FROM customer_carts');
    await client.query('DELETE FROM orders');
    await client.query('DELETE FROM customers');
    await client.query('UPDATE users SET online_status=FALSE');
    await client.query('COMMIT');
    console.log('Transactional test data cleared. Staff, customers accounts, menu, outlets and settings were preserved.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Database cleanup failed:', error.message);
  process.exit(1);
});
