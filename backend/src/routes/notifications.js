import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listNotifications, unreadNotificationCount, createNotification, markNotificationRead, markAllNotificationsRead } from '../controllers/notificationsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const r = Router();
r.get('/', requireAuth, asyncHandler(listNotifications));
r.get('/unread-count', requireAuth, asyncHandler(unreadNotificationCount));
r.post('/', requireAuth, asyncHandler(createNotification));
r.patch('/read-all', requireAuth, asyncHandler(markAllNotificationsRead));
r.patch('/:id/read', requireAuth, asyncHandler(markNotificationRead));
export default r;
