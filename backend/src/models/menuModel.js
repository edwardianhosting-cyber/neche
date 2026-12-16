import { pool } from '../config/db.js';
import { buildPatch } from './queryHelpers.js';

export const menuModel = {
  async list() {
    const q = await pool.query('SELECT * FROM menu_items ORDER BY category, name');
    return q.rows;
  },
  async findById(id) {
    const q = await pool.query('SELECT * FROM menu_items WHERE id=$1', [id]);
    return q.rows[0] || null;
  },
  async create(data) {
    const q = await pool.query(
      'INSERT INTO menu_items(name,category,price,description,image_url,tag,popular) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [data.name, data.category, data.price, data.description, data.imageUrl, data.tag, data.popular]
    );
    return q.rows[0];
  },
  async update(id, fields) {
    const { sets, values } = buildPatch(fields);
    if (!sets.length) return null;
    sets.push('updated_at=NOW()');
    const q = await pool.query(`UPDATE menu_items SET ${sets.join(',')} WHERE id=$1 RETURNING *`, [id, ...values]);
    return q.rows[0] || null;
  },
  async setAvailability(id, available) {
    const q = await pool.query('UPDATE menu_items SET available=$2,updated_at=NOW() WHERE id=$1 RETURNING *', [id, available]);
    return q.rows[0] || null;
  },
  async remove(id) {
    const q = await pool.query('DELETE FROM menu_items WHERE id=$1 RETURNING id', [id]);
    return q.rowCount > 0;
  },
};
