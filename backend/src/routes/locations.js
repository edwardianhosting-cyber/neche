import { Router } from 'express';
import { searchLocations, saveLocation, listLocations } from '../controllers/locationsController.js';

const router = Router();
router.get('/', listLocations);
router.get('/search', searchLocations);
router.post('/', saveLocation);

export default router;