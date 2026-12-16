import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getSettings, updateSettings, getContent, updateContent, getReports, listAuditLogs, listEmailLogs } from '../controllers/settingsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

// Mounted at /api — exposes /settings, /content, /reports, /audit-logs and /email-logs.
const r = Router();
const WRITE = requireRole('super-admin', 'boss');
const SUPER = requireRole('super-admin');

r.get('/settings', asyncHandler(getSettings));
r.put('/settings', requireAuth, WRITE, asyncHandler(updateSettings));
r.get('/content', asyncHandler(getContent));
r.put('/content', requireAuth, WRITE, asyncHandler(updateContent));
r.get('/reports', requireAuth, requireRole('boss'), asyncHandler(getReports));
r.get('/audit-logs', requireAuth, SUPER, asyncHandler(listAuditLogs));
r.get('/email-logs', requireAuth, SUPER, asyncHandler(listEmailLogs));
export default r;
