import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { clearCart, getCart, putCart } from '../controllers/cartController.js';

const router = Router();
router.get('/', optionalAuth, asyncHandler(getCart));
router.put('/', optionalAuth, asyncHandler(putCart));
router.delete('/', optionalAuth, asyncHandler(clearCart));

export default router;
