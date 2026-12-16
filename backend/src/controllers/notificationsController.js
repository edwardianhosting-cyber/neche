import { notificationModel } from '../models/notificationModel.js';
import { badRequest, notFound } from '../utils/errors.js';
import { cleanString } from '../validators/primitives.js';
import { validateNotificationCreate } from '../validators/requestValidators.js';

const rolesFor = (req) => [...new Set([req.user.role, 'all'])];

export async function listNotifications(req, res) {
  const roles = req.query.role ? [req.query.role, 'all'] : rolesFor(req);
  const rows = await notificationModel.listForUser({ userId: req.user.sub, roles });
  return res.json(rows);
}

export async function unreadNotificationCount(req, res) {
  const count = await notificationModel.unreadCount({ userId: req.user.sub, roles: rolesFor(req) });
  return res.json({ count });
}

export async function createNotification(req, res) {
  const error = validateNotificationCreate(req.body || {});
  if (error) throw badRequest(error);
  const { title, message, recipient_role = 'all', recipient_user_id = null, event_type = 'general', link = '', entity_type = '', entity_id = '' } = req.body;
  const note = await notificationModel.create({
    title: cleanString(title, 200),
    message: cleanString(message, 1000),
    recipientRole: cleanString(recipient_role, 40),
    recipientUserId: recipient_user_id || null,
    eventType: cleanString(event_type, 60),
    link: cleanString(link, 200),
    entityType: cleanString(entity_type, 60),
    entityId: cleanString(entity_id, 120),
  });
  return res.status(201).json(note);
}

export async function markNotificationRead(req, res) {
  const note = await notificationModel.markRead(req.params.id);
  if (!note) throw notFound('Notification not found');
  return res.json(note);
}

export async function markAllNotificationsRead(req, res) {
  const updated = await notificationModel.markAllRead({ userId: req.user.sub, roles: rolesFor(req) });
  return res.json({ updated });
}
