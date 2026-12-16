import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listCampaigns, createCampaign, retryCampaign, setCampaignStatus } from '../controllers/campaignsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const r = Router();
r.get('/', requireAuth, requireRole('boss'), asyncHandler(listCampaigns));
r.post('/', requireAuth, requireRole('super-admin', 'boss'), asyncHandler(createCampaign));
r.post('/:id/retry', requireAuth, requireRole('super-admin', 'boss'), asyncHandler(retryCampaign));
r.patch('/:id/status', requireAuth, requireRole('super-admin', 'boss'), asyncHandler(setCampaignStatus));
export default r;
