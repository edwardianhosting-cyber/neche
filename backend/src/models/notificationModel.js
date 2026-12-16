import { pool } from '../config/db.js';

export const notificationModel = {
  async listForRoles(roles, limit = 100) {
    const q = await pool.query(
      'SELECT * FROM notifications WHERE recipient_role = ANY($1) ORDER BY created_at DESC LIMIT $2',
      [roles, limit]
    );
    return q.rows;
  },
  async listForUser({ userId, roles = [], limit = 100 }) {
    const q = await pool.query(
      `SELECT * FROM notifications
       WHERE recipient_role = ANY($1) OR recipient_user_id=$2
       ORDER BY created_at DESC LIMIT $3`,
      [roles, userId, limit]
    );
    return q.rows;
  },
  async unreadCount({ userId, roles = [] }) {
    const q = await pool.query(
      `SELECT COUNT(*)::int AS count FROM notifications
       WHERE read_at IS NULL AND (recipient_role = ANY($1) OR recipient_user_id=$2)`,
      [roles, userId]
    );
    return q.rows[0].count;
  },
  async create({ title, message, recipientRole = 'all', recipientUserId = null, eventType = 'general', link = '', entityType = '', entityId = '' }) {
    const q = await pool.query(
      `INSERT INTO notifications(title,message,recipient_role,recipient_user_id,event_type,link,entity_type,entity_id)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [title, message, recipientRole, recipientUserId, eventType, link, entityType, entityId ? String(entityId) : '']
    );
    return q.rows[0];
  },
  async markRead(id) {
    const q = await pool.query(
      'UPDATE notifications SET read_at=NOW() WHERE id=$1 RETURNING *',
      [id]
    );
    return q.rows[0] || null;
  },
  async markAllRead({ userId, roles = [] }) {
    const q = await pool.query(
      `UPDATE notifications SET read_at=NOW()
       WHERE read_at IS NULL AND (recipient_role = ANY($1) OR recipient_user_id=$2) RETURNING id`,
      [roles, userId]
    );
    return q.rowCount;
  },
};
