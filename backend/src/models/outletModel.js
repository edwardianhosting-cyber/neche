import { pool } from '../config/db.js';

export const outletModel = {
  async list() {
    const q = await pool.query('SELECT * FROM outlets ORDER BY archived_at NULLS FIRST, name');
    return q.rows;
  },
  async findById(id) {
    const q = await pool.query('SELECT * FROM outlets WHERE id=$1', [id]);
    return q.rows[0] || null;
  },
  async findByName(name) {
    const q = await pool.query('SELECT id,name,status,archived_at FROM outlets WHERE name=$1', [name]);
    return q.rows[0] || null;
  },
  async create(data) {
    const q = await pool.query(
      'INSERT INTO outlets(name,address,phone,email,hours,status,delivery_fee) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [data.name, data.address, data.phone || '', data.email || '', data.hours, data.status, data.deliveryFee ?? null]
    );
    return q.rows[0];
  },
  async update(id, { name = null, address = null, phone = undefined, email = undefined, status = null, hours = null, deliveryFee = undefined }) {
    const q = await pool.query(
      `UPDATE outlets
       SET name=COALESCE($2,name), address=COALESCE($3,address), phone=COALESCE($4,phone),
           email=COALESCE($5,email), status=COALESCE($6,status), hours=COALESCE($7,hours),
           delivery_fee=CASE WHEN $9::boolean THEN $8::numeric ELSE delivery_fee END,
           updated_at=NOW()
       WHERE id=$1 RETURNING *`,
      [id, name, address, phone !== undefined ? phone : null, email !== undefined ? email : null, status, hours, deliveryFee ?? null, deliveryFee !== undefined]
    );
    return q.rows[0] || null;
  },
  async archive(id) {
    const q = await pool.query(
      `UPDATE outlets SET archived_at=NOW(), status='Archived', updated_at=NOW()
       WHERE id=$1 AND archived_at IS NULL RETURNING *`,
      [id]
    );
    if (q.rows[0]) return q.rows[0];
    return this.findById(id);
  },
  async restore(id) {
    const q = await pool.query(
      `UPDATE outlets SET archived_at=NULL, status='Operating', updated_at=NOW()
       WHERE id=$1 AND archived_at IS NOT NULL RETURNING *`,
      [id]
    );
    if (q.rows[0]) return q.rows[0];
    return this.findById(id);
  },
  async stats(id) {
    const outlet = await this.findById(id);
    if (!outlet) return null;
    const [ordersQ, staffQ, recentQ] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total_orders,
                COUNT(*) FILTER (WHERE status <> 'Cancelled')::int AS active_orders,
                COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_orders,
                COUNT(*) FILTER (WHERE status = 'Cancelled')::int AS cancelled_orders,
                COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled'),0) AS total_sales
         FROM orders WHERE outlet_id=$1 OR outlet_name=$2`,
        [id, outlet.name]
      ),
      pool.query(
        `SELECT id,name,email,role,phone,active,online_status FROM users
         WHERE outlet_name=$1 ORDER BY role,name`,
        [outlet.name]
      ),
      pool.query(
        `SELECT id,tracking_code,customer_name,customer_phone,customer_email,customer_address,items,total,subtotal,delivery_fee,discount,status,payment_status,payment_method,fulfilment,outlet_name,order_date,created_at,rider_id,rider_name,notes
         FROM orders WHERE outlet_id=$1 OR outlet_name=$2 ORDER BY created_at DESC LIMIT 8`,
        [id, outlet.name]
      ),
    ]);
    return {
      outlet,
      orders: ordersQ.rows[0],
      staff: staffQ.rows,
      staff_count: staffQ.rows.length,
      recent_orders: recentQ.rows,
    };
  },
  async remove(id) {
    const q = await pool.query('DELETE FROM outlets WHERE id=$1 RETURNING id', [id]);
    return q.rowCount > 0;
  },
};
