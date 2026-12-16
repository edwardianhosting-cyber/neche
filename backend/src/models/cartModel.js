import { pool } from '../config/db.js';

function ownerClause(userId, sessionId) {
  return userId ? 'user_id=$1' : 'session_id=$1';
}

export const cartModel = {
  async find(userId, sessionId) {
    const owner = userId || sessionId;
    if (!owner) return null;
    const q = await pool.query(`SELECT * FROM customer_carts WHERE ${ownerClause(userId, sessionId)}`, [owner]);
    return q.rows[0] || null;
  },

  async upsert({ userId, sessionId, items, outlet, fulfilment, checkout }) {
    const owner = userId || sessionId;
    if (!owner) throw new Error('Cart owner is required');
    if (userId) {
      const q = await pool.query(
        `INSERT INTO customer_carts(user_id,session_id,items,outlet,fulfilment,checkout)
         VALUES($1,NULL,$2,$3,$4,$5)
         ON CONFLICT (user_id) DO UPDATE SET
           items=EXCLUDED.items,outlet=EXCLUDED.outlet,fulfilment=EXCLUDED.fulfilment,
           checkout=EXCLUDED.checkout,updated_at=NOW()
         RETURNING *`,
        [userId, JSON.stringify(items), outlet, fulfilment, JSON.stringify(checkout)]
      );
      return q.rows[0];
    }
    const q = await pool.query(
      `INSERT INTO customer_carts(user_id,session_id,items,outlet,fulfilment,checkout)
       VALUES(NULL,$1,$2,$3,$4,$5)
       ON CONFLICT (session_id) DO UPDATE SET
         items=EXCLUDED.items,outlet=EXCLUDED.outlet,fulfilment=EXCLUDED.fulfilment,
         checkout=EXCLUDED.checkout,updated_at=NOW()
       RETURNING *`,
      [sessionId, JSON.stringify(items), outlet, fulfilment, JSON.stringify(checkout)]
    );
    return q.rows[0];
  },

  async clear(userId, sessionId) {
    const owner = userId || sessionId;
    if (!owner) return null;
    const q = await pool.query(`DELETE FROM customer_carts WHERE ${ownerClause(userId, sessionId)} RETURNING *`, [owner]);
    return q.rows[0] || null;
  },

  async adoptSession(userId, sessionId) {
    if (!userId || !sessionId) return null;
    const q = await pool.query(
      `UPDATE customer_carts SET user_id=$1,session_id=NULL,updated_at=NOW()
       WHERE session_id=$2 AND NOT EXISTS (SELECT 1 FROM customer_carts WHERE user_id=$1)
       RETURNING *`,
      [userId, sessionId]
    );
    return q.rows[0] || null;
  },
};
