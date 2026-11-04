import { Router } from 'express';
import {
  searchDiscovery,
  importDiscoveredLead,
  importDiscoveredBatch,
} from '../controllers/discoveryController.js';
import { authenticate } from '../middlewares/authMiddleware.js';

const router = Router();

// Discovery routes require authentication
router.use(authenticate);

router.get('/search', searchDiscovery);
router.post('/import', importDiscoveredLead);
router.post('/import-batch', importDiscoveredBatch);

export default router;
