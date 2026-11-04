import { Router } from 'express';
import { trackDemoClick } from '../controllers/trackerController.js';

const router = Router();

// Public redirect endpoint: /api/tracker/demo/:leadId?store=fashion
router.get('/demo/:leadId', trackDemoClick);

export default router;

