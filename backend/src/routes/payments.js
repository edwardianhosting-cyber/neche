import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getPaymentConfig, listPayments, createPayment,
  initializePayment, verifyPaymentReference, paystackWebhook, markPaymentVerified,
  reconcilePayments, refundPayment, getPaymentReceipt,
} from '../controllers/paymentsController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const r = Router();
const VIEW = requireRole('boss');

r.get('/config', asyncHandler(getPaymentConfig));
r.post('/initialize', asyncHandler(initializePayment));
r.get('/verify/:reference', asyncHandler(verifyPaymentReference));
r.get('/receipt/:reference', asyncHandler(getPaymentReceipt));
r.post('/webhook/paystack', asyncHandler(paystackWebhook));
r.post('/reconcile', requireAuth, VIEW, asyncHandler(reconcilePayments));
r.get('/', requireAuth, VIEW, asyncHandler(listPayments));
r.post('/', requireAuth, requireRole('boss', 'chef'), asyncHandler(createPayment));
r.patch('/:id/verify', requireAuth, requireRole('boss', 'chef'), asyncHandler(markPaymentVerified));
r.post('/:id/refund', requireAuth, VIEW, asyncHandler(refundPayment));
export default r;
