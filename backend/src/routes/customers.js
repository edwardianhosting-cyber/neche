import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  listCustomers, createCustomer, adjustLoyalty, getCustomerProfile,
  listFeedback, createFeedback, updateFeedback, loyaltyOverview, getMyCustomerProfile,
} from '../controllers/customersController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { rateLimit } from '../middleware/rateLimit.js';

const r = Router();
const BOSS = requireRole('boss');

// Customers + loyalty (staff)
r.get('/me', requireAuth, requireRole('customer'), asyncHandler(getMyCustomerProfile));
r.get('/', requireAuth, BOSS, asyncHandler(listCustomers));
r.post('/', requireAuth, BOSS, asyncHandler(createCustomer));
r.patch('/:id/loyalty', requireAuth, BOSS, asyncHandler(adjustLoyalty));
r.get('/loyalty', requireAuth, BOSS, asyncHandler(loyaltyOverview));
r.get('/:id/profile', requireAuth, BOSS, asyncHandler(getCustomerProfile));

// Feedback (staff reads; public submits)
r.get('/feedback', requireAuth, BOSS, asyncHandler(listFeedback));
r.post('/feedback', rateLimit({ windowMs: 60000, max: 30, key: 'feedback' }), asyncHandler(createFeedback));
r.patch('/feedback/:id', requireAuth, BOSS, asyncHandler(updateFeedback));

export default r;
