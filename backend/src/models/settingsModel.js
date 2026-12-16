import { pool } from '../config/db.js';

export const DEFAULT_SETTINGS = {
  businessName: "Neche's Kitchen",
  email: 'hello@necheskitchen.com.ng',
  phone: '+234 800 000 0000',
  website: 'necheskitchen.com.ng',
  deliveryFee: 1000,
  currency: 'NGN',
  promoCodes: [
    { code: 'WELCOME10', percent: 10, active: true },
    { code: 'STUDENT5', percent: 5, active: true },
  ],
};
export const DEFAULT_SITE_CONTENT = {
  heroTitle: 'Good food.',
  heroAccent: 'Great days.',
  heroDescription: 'Your cravings called. We answered with freshly made Nigerian favourites, generous portions and the kind of flavour that brings people together.',
  heroCta: 'Explore the menu',
  storyTitle: 'Not just a meal. A little moment of happiness.',
  storyDescription: "At Neche’s Kitchen, we believe everyday meals deserve to feel special. That’s why we bring together familiar Nigerian flavours, fresh ingredients and thoughtful preparation in every order.",
  announcement: '',
  menuTitle: "What's cooking?",
  menuDescription: 'Made fresh, packed with flavour, and ready for your table.',
  locationsTitle: "Find your Neche's.",
};

export const settingsModel = {
  async getSettings() {
    const q = await pool.query("SELECT value FROM settings WHERE key='restaurant'");
    return { ...DEFAULT_SETTINGS, ...(q.rows[0]?.value || {}) };
  },
  async setSettings(value) {
    await pool.query("INSERT INTO settings(key,value) VALUES('restaurant',$1) ON CONFLICT(key) DO UPDATE SET value=$1,updated_at=NOW()", [JSON.stringify(value)]);
  },
  async getContent() {
    const q = await pool.query('SELECT content FROM site_content WHERE id=1');
    return { ...DEFAULT_SITE_CONTENT, ...(q.rows[0]?.content || {}) };
  },
  async setContent(value) {
    await pool.query('INSERT INTO site_content(id,content) VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET content=$1,updated_at=NOW()', [JSON.stringify(value)]);
  },
};

export const reportModel = {
  async totals(sinceDate) {
    const q = await pool.query(
      `SELECT COUNT(*)::int AS orders, COALESCE(SUM(total),0) AS revenue, COALESCE(AVG(total),0) AS avg_order
       FROM orders WHERE order_date >= $1::date AND status <> 'Cancelled'`,
      [sinceDate]
    );
    return q.rows[0];
  },
  async byOutlet(sinceDate) {
    const q = await pool.query(
      `SELECT outlet_name, COUNT(*)::int AS orders, COALESCE(SUM(total),0) AS revenue FROM orders WHERE order_date >= $1::date AND status <> 'Cancelled' GROUP BY outlet_name ORDER BY revenue DESC`,
      [sinceDate]
    );
    return q.rows;
  },
  async byChannel(sinceDate) {
    const q = await pool.query(
      `SELECT channel, COUNT(*)::int AS orders FROM orders WHERE order_date >= $1::date GROUP BY channel ORDER BY orders DESC`,
      [sinceDate]
    );
    return q.rows;
  },
  async byStatus() {
    const q = await pool.query('SELECT status, COUNT(*)::int AS orders FROM orders GROUP BY status');
    return q.rows;
  },
  async trend(sinceDate) {
    const q = await pool.query(
      `SELECT order_date AS date, COUNT(*)::int AS orders, COALESCE(SUM(total),0) AS revenue FROM orders WHERE order_date >= $1::date AND status <> 'Cancelled' GROUP BY order_date ORDER BY order_date`,
      [sinceDate]
    );
    return q.rows;
  },
  // Phase 7 Boss analytics: every metric is scoped by the same date range
  // and optional outlet. Revenue/active orders exclude Cancelled; total
  // orders includes them so completed/cancelled reconcile with the total.
  async overview({ from = null, to = null, outlet = null }) {
    const where = `($1::date IS NULL OR order_date >= $1::date)
      AND ($2::date IS NULL OR order_date < $2::date + INTERVAL '1 day')
      AND ($3::text IS NULL OR outlet_name = $3)`;
    const params = [from, to, outlet];
    const [totalsQ, byOutletQ, byChannelQ, byStatusQ, trendQ, customerStatsQ, recentQ, aggQ] = await Promise.all([
      pool.query(
        `SELECT COUNT(*) FILTER (WHERE status <> 'Cancelled')::int AS orders,
                COUNT(*)::int AS all_orders,
                COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled'),0) AS revenue,
                COALESCE(AVG(total) FILTER (WHERE status <> 'Cancelled'),0) AS avg_order,
                COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_orders,
                COUNT(*) FILTER (WHERE status = 'Cancelled')::int AS cancelled_orders
         FROM orders WHERE ${where}`, params),
      pool.query(
        `SELECT outlet_name,
                COUNT(*) FILTER (WHERE status <> 'Cancelled')::int AS orders,
                COUNT(*)::int AS total_orders,
                COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled'),0) AS revenue,
                COALESCE(AVG(total) FILTER (WHERE status <> 'Cancelled'),0) AS avg_order,
                COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_orders,
                COUNT(*) FILTER (WHERE status = 'Cancelled')::int AS cancelled_orders
         FROM orders WHERE ${where} GROUP BY outlet_name ORDER BY revenue DESC`, params),
      pool.query(
        `SELECT channel, COUNT(*)::int AS orders FROM orders WHERE ${where} GROUP BY channel ORDER BY orders DESC`, params),
      pool.query(
        `SELECT status, COUNT(*)::int AS orders FROM orders WHERE ${where} GROUP BY status ORDER BY status`, params),
      pool.query(
        `SELECT order_date AS date,
                COUNT(*) FILTER (WHERE status <> 'Cancelled')::int AS orders,
                COUNT(*)::int AS total_orders,
                COALESCE(SUM(total) FILTER (WHERE status <> 'Cancelled'),0) AS revenue,
                COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed_orders,
                COUNT(*) FILTER (WHERE status = 'Cancelled')::int AS cancelled_orders
         FROM orders WHERE ${where} GROUP BY order_date ORDER BY order_date`, params),
      pool.query(
        `WITH per_customer AS (
           SELECT COALESCE(NULLIF(TRIM(customer_phone),''), NULLIF(LOWER(TRIM(customer_email)),''), customer_name) AS identity,
                  COUNT(*) AS total_orders
           FROM orders WHERE ${where}
           GROUP BY COALESCE(NULLIF(TRIM(customer_phone),''), NULLIF(LOWER(TRIM(customer_email)),''), customer_name)
         )
         SELECT COUNT(*)::int AS customers,
                COUNT(*) FILTER (WHERE total_orders > 1)::int AS repeat_customers,
                COUNT(*) FILTER (WHERE total_orders >= 10)::int AS vip_customers,
                COUNT(*) FILTER (WHERE total_orders >= 3 AND total_orders < 10)::int AS regular_customers,
                COUNT(*) FILTER (WHERE total_orders < 3)::int AS new_customers
         FROM per_customer`, params),
      pool.query(
        `SELECT id, tracking_code, customer_name, customer_phone, customer_email, items, total, subtotal, delivery_fee, discount,
                status, payment_status, payment_method, fulfilment, outlet_name, order_date, created_at
         FROM orders WHERE ${where} ORDER BY created_at DESC LIMIT 8`, params),
      pool.query(
        `SELECT order_date, status, total, items, payment_status, payment_method
         FROM orders WHERE ${where}`, params),
    ]);
    const t = totalsQ.rows[0];

    // Weekly/monthly rollups, payment summaries and best-sellers are computed
    // from the same scoped order set so every number reconciles with totals.
    const weekKey = (d) => {
      const date = new Date(d);
      const day = (date.getDay() + 6) % 7; // Monday = 0
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - day);
      return date.toISOString().slice(0, 10);
    };
    const monthKey = (d) => new Date(d).toISOString().slice(0, 7);
    const bucket = (rows, keyFn) => {
      const map = new Map();
      for (const r of rows) {
        if (!r.order_date || r.status === 'Cancelled') continue;
        const key = keyFn(r.order_date);
        const cur = map.get(key) || { period: key, orders: 0, revenue: 0 };
        cur.orders += 1;
        cur.revenue += Number(r.total) || 0;
        map.set(key, cur);
      }
      return [...map.values()].sort((a, b) => a.period.localeCompare(b.period));
    };
    const trendWeekly = bucket(aggQ.rows, weekKey);
    const trendMonthly = bucket(aggQ.rows, monthKey);

    const payByStatus = {};
    const payByMethod = {};
    let paidRevenue = 0;
    for (const r of aggQ.rows) {
      const ps = r.payment_status || 'unpaid';
      payByStatus[ps] = { status: ps, orders: (payByStatus[ps]?.orders || 0) + 1, amount: (payByStatus[ps]?.amount || 0) + (Number(r.total) || 0) };
      if (ps === 'paid' || ps === 'refunded') paidRevenue += Number(r.total) || 0;
      if (ps === 'paid') {
        const m = r.payment_method || 'unknown';
        payByMethod[m] = { method: m, orders: (payByMethod[m]?.orders || 0) + 1, amount: (payByMethod[m]?.amount || 0) + (Number(r.total) || 0) };
      }
    }

    const products = new Map();
    for (const r of aggQ.rows) {
      if (r.status === 'Cancelled') continue;
      const items = Array.isArray(r.items) ? r.items : [];
      for (const item of items) {
        const name = String(item.name || 'Item');
        const qty = Math.max(1, Math.trunc(Number(item.qty) || 1));
        const cur = products.get(name) || { name, qty: 0, revenue: 0 };
        cur.qty += qty;
        cur.revenue += (Number(item.price) || 0) * qty;
        products.set(name, cur);
      }
    }
    const bestSelling = [...products.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 10);

    return {
      totals: t,
      metrics: {
        totalSales: Number(t.revenue) || 0,
        totalOrders: Number(t.all_orders) || 0,
        activeOrders: Number(t.orders) || 0,
        averageOrderValue: Number(t.avg_order) || 0,
        completedOrders: Number(t.completed_orders) || 0,
        cancelledOrders: Number(t.cancelled_orders) || 0,
      },
      byOutlet: byOutletQ.rows,
      byChannel: byChannelQ.rows,
      byStatus: byStatusQ.rows,
      trend: trendQ.rows,
      trendWeekly,
      trendMonthly,
      paymentSummary: {
        byStatus: Object.values(payByStatus),
        byMethod: Object.values(payByMethod),
        paidRevenue,
      },
      bestSelling,
      customerStats: customerStatsQ.rows[0],
      recentOrders: recentQ.rows,
    };
  },
};

export const paymentModel = {
  async create({ orderId = null, provider, reference, amount, status = 'pending', raw = {} }) {
    const q = await pool.query(
      'INSERT INTO payments(order_id,provider,reference,amount,status,raw) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
      [orderId, provider, reference, amount, status, JSON.stringify(raw)]
    );
    return q.rows[0];
  },
  async findByReference(reference) {
    const q = await pool.query('SELECT * FROM payments WHERE reference=$1', [reference]);
    return q.rows[0] || null;
  },
  async findById(id) {
    const q = await pool.query('SELECT * FROM payments WHERE id=$1', [id]);
    return q.rows[0] || null;
  },
  async listPending(limit = 100) {
    const q = await pool.query(
      "SELECT * FROM payments WHERE status='pending' AND reference IS NOT NULL ORDER BY created_at ASC LIMIT $1",
      [limit]
    );
    return q.rows;
  },
  async updateStatus(id, status, raw) {
    const q = raw === undefined
      ? await pool.query('UPDATE payments SET status=$2,updated_at=NOW() WHERE id=$1 RETURNING *', [id, status])
      : await pool.query('UPDATE payments SET status=$2,raw=$3,updated_at=NOW() WHERE id=$1 RETURNING *', [id, status, JSON.stringify(raw)]);
    return q.rows[0] || null;
  },
  async listRecent(limit = 100) {
    const q = await pool.query('SELECT * FROM payments ORDER BY created_at DESC LIMIT $1', [limit]);
    return q.rows;
  },
};

export const auditModel = {
  async insert({ actorId, actorRole, action, entity, entityId, meta }) {
    await pool.query(
      'INSERT INTO audit_logs(actor_id,actor_role,action,entity,entity_id,meta) VALUES($1,$2,$3,$4,$5,$6)',
      [actorId, actorRole, action, entity, entityId, JSON.stringify(meta)]
    );
  },
  async list({ limit = 100, offset = 0, action = null, actorRole = null, from = null, to = null } = {}) {
    const q = await pool.query(
      `SELECT id,actor_id,actor_role,action,entity,entity_id,meta,created_at FROM audit_logs
       WHERE ($1::text IS NULL OR action ILIKE '%' || $1 || '%')
         AND ($2::text IS NULL OR actor_role=$2)
         AND ($3::date IS NULL OR created_at::date >= $3::date)
         AND ($4::date IS NULL OR created_at::date <= $4::date)
       ORDER BY created_at DESC LIMIT $5 OFFSET $6`,
      [action, actorRole, from, to, limit, offset]
    );
    const total = await pool.query(
      `SELECT COUNT(*)::int AS count FROM audit_logs
       WHERE ($1::text IS NULL OR action ILIKE '%' || $1 || '%')
         AND ($2::text IS NULL OR actor_role=$2)
         AND ($3::date IS NULL OR created_at::date >= $3::date)
         AND ($4::date IS NULL OR created_at::date <= $4::date)`,
      [action, actorRole, from, to]
    );
    return { rows: q.rows, total: total.rows[0].count };
  },
};
