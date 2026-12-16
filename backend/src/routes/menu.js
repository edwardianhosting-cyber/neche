import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listMenu, getMenuItem, createMenuItem, updateMenuItem, setMenuAvailability, deleteMenuItem } from '../controllers/menuController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const r = Router();
const WRITE = requireRole('super-admin', 'boss', 'chef');

r.get('/', asyncHandler(listMenu));
r.get('/:id', asyncHandler(getMenuItem));
r.post('/', requireAuth, WRITE, asyncHandler(createMenuItem));
r.put('/:id', requireAuth, WRITE, asyncHandler(updateMenuItem));
r.patch('/:id/availability', requireAuth, WRITE, asyncHandler(setMenuAvailability));
r.delete('/:id', requireAuth, WRITE, asyncHandler(deleteMenuItem));
export default r;
