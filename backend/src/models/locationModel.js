import { pool } from '../config/db.js';

export const locationModel = {
  async search(text, limit = 10) {
    const q = text?.trim() || '';
    if (!q) return [];
    const r = await pool.query(
      `SELECT * FROM saved_locations
       WHERE formatted ILIKE $1
       ORDER BY use_count DESC, updated_at DESC
       LIMIT $2`,
      [`%${q}%`, limit]
    );
    return r.rows;
  },
  async upsert(data) {
    const r = await pool.query(
      `INSERT INTO saved_locations(formatted,address_line,city,state,country,lat,lon)
       VALUES($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (lower(formatted)) DO UPDATE
         SET use_count = saved_locations.use_count + 1,
             lat = COALESCE(EXCLUDED.lat, saved_locations.lat),
             lon = COALESCE(EXCLUDED.lon, saved_locations.lon),
             city = COALESCE(EXCLUDED.city, saved_locations.city),
             state = COALESCE(EXCLUDED.state, saved_locations.state),
             updated_at = NOW()
       RETURNING *`,
      [data.formatted, data.addressLine || null, data.city || null, data.state || null, data.country || 'Nigeria', data.lat, data.lon]
    );
    return r.rows[0];
  },
  async list(limit = 50) {
    const r = await pool.query(
      `SELECT * FROM saved_locations ORDER BY use_count DESC, updated_at DESC LIMIT $1`,
      [limit]
    );
    return r.rows;
  },
};