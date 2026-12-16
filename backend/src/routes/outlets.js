import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listOutlets, getOutletStats, createOutlet, updateOutlet, archiveOutlet, restoreOutlet, deleteOutlet } from '../controllers/outletsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const r = Router();
const WRITE = requireRole('super-admin', 'boss');

r.get('/', asyncHandler(listOutlets));
r.get('/:id/stats', requireAuth, WRITE, asyncHandler(getOutletStats));
r.post('/', requireAuth, WRITE, asyncHandler(createOutlet));
r.patch('/:id', requireAuth, WRITE, asyncHandler(updateOutlet));
r.patch('/:id/archive', requireAuth, WRITE, asyncHandler(archiveOutlet));
r.patch('/:id/restore', requireAuth, WRITE, asyncHandler(restoreOutlet));
r.delete('/:id', requireAuth, requireRole('super-admin'), asyncHandler(deleteOutlet));
export default r;
