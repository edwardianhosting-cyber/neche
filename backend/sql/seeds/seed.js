import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../../src/config/db.js';
import { hashPassword } from '../../src/utils/authCrypto.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Usage: npm run seed   (uses DATABASE_URL from .env / shell env)
// Staff passwords come from env: SEED_SUPERADMIN_PASSWORD etc. Defaults are for LOCAL DEV ONLY.
const pw = (name, fallback) => process.env[name] || fallback;

const staff = [
  ['Super Admin', 'superadmin@necheskitchen.local', pw('SEED_SUPERADMIN_PASSWORD', 'SuperAdmin123!'), 'super-admin'],
  ['Boss', 'boss@necheskitchen.local', pw('SEED_BOSS_PASSWORD', 'Boss12345!'), 'boss'],
  ['Chef', 'chef@necheskitchen.local', pw('SEED_CHEF_PASSWORD', 'Chef12345!'), 'chef'],
  ['Dispatch', 'dispatch@necheskitchen.local', pw('SEED_DISPATCH_PASSWORD', 'Dispatch123!'), 'dispatch'],
];

const outlets = [
  ['Tedder hall university of Ibadan', 'University of Ibadan, Ibadan, Oyo State', '08000000001', '8:00 AM – 10:00 PM', 'Operating'],
  ['Zik Hall University of Ibadan', 'University of Ibadan, Ibadan, Oyo State', '08000000002', '8:00 AM – 10:00 PM', 'Operating'],
];

const menu = [
  ['Jollof Rice & Chicken', 'Rice', 4200, 'Smoky party jollof, grilled chicken and fresh slaw.', 'Bestseller', true, 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&w=900&q=85'],
  ['Ofada Rice & Ayamase', 'Rice', 4800, 'Local ofada rice with our signature green pepper sauce.', '', true, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=85'],
  ['Fried Rice & Turkey', 'Rice', 5200, 'Colourful vegetable fried rice with tender turkey.', 'Popular', false, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=85'],
  ['Chicken Shawarma', 'Small chops', 3500, 'Warm flatbread, seasoned chicken, crunchy vegetables.', '', false, 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=900&q=85'],
  ['Peppered Gizzard', 'Small chops', 3000, 'Sautéed gizzard tossed in a rich pepper mix.', '', false, 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=85'],
  ['Pounded Yam & Egusi', 'Swallow', 5500, 'Soft pounded yam served with rich melon seed soup.', '', false, 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&w=900&q=85'],
  ['Amala & Ewedu', 'Swallow', 4500, 'Classic amala with ewedu, gbegiri and stew.', '', false, 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85'],
  ['Zobo', 'Drinks', 1000, 'Chilled hibiscus drink with a hint of ginger.', '', false, 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85'],
  ['Chapman', 'Drinks', 1800, 'Our refreshing Nigerian fruit cocktail.', '', false, 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=85'],
  ['Smoky party jollof', 'Rice meals', 3200, 'Long-grain jollof, signature smoky flavour', 'Bestseller', true, ''],
  ['Native rice', 'Rice meals', 2800, 'Palm-oil rice with seasonal vegetables', '', false, ''],
  ['Grilled chicken', 'Proteins', 2500, 'Marinated, flame-grilled chicken', '', false, ''],
  ['Peppered turkey', 'Proteins', 3500, 'Tender turkey in house pepper sauce', '', false, ''],
  ['Dodo', 'Sides', 900, 'Sweet ripe plantain, freshly fried', '', false, ''],
  ['Fresh zobo', 'Drinks', 700, 'Chilled hibiscus and fruit infusion', '', false, ''],
];

async function main() {
  const schemaPath = path.join(__dirname, '..', 'schema.sql');
  await pool.query(fs.readFileSync(schemaPath, 'utf8'));
  console.log('schema applied');

  for (const [name, email, password, role] of staff) {
    await pool.query(
      `INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)
       ON CONFLICT(email) DO UPDATE SET password_hash=EXCLUDED.password_hash, role=EXCLUDED.role, active=TRUE`,
      [name, email, hashPassword(password), role]
    );
    console.log(`staff ready: ${email} (${role})`);
  }
  for (const o of outlets) {
    await pool.query('INSERT INTO outlets(name,address,phone,hours,status) VALUES($1,$2,$3,$4,$5) ON CONFLICT(name) DO NOTHING', o);
  }
  for (const m of menu) {
    const exists = await pool.query('SELECT id FROM menu_items WHERE name=$1', [m[0]]);
    if (!exists.rows.length) {
      await pool.query('INSERT INTO menu_items(name,category,price,description,tag,popular,image_url) VALUES($1,$2,$3,$4,$5,$6,$7)', m);
    }
  }
  await pool.query(
    `INSERT INTO settings(key,value) VALUES('restaurant',$1) ON CONFLICT(key) DO NOTHING`,
    [JSON.stringify({ businessName: "Neche's Kitchen", email: 'hello@necheskitchen.com.ng', phone: '+234 800 000 0000', website: 'necheskitchen.com.ng', deliveryFee: 1000, currency: 'NGN' })]
  );
  console.log(`Seeded ${outlets.length} outlets, ${menu.length} menu items. DATABASE_URL host:`, (() => { try { return new URL(process.env.DATABASE_URL).host; } catch { return '(unset)'; } })());
  await pool.end();
}
main().catch(async (e) => { console.error(e); try { await pool.end(); } catch {} process.exit(1); });
