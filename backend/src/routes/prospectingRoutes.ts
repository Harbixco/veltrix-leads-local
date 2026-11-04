import { Router, Request, Response } from 'express';
import { getProspectingStatus, triggerMorningProspecting } from '../controllers/prospectingController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { MorningProspectingService } from '../services/morningProspectingService.js';

const router = Router();

// Vercel Cron trigger: GET /api/prospecting/cron
router.get('/cron', async (req: Request, res: Response): Promise<void> => {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers['authorization'] !== `Bearer ${cronSecret}`) {
    res.status(401).json({ success: false, message: 'Unauthorized cron trigger' });
    return;
  }

  try {
    const result = await MorningProspectingService.runMorningProspectingBatch();
    res.status(200).json({ success: true, message: result.message, data: result });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.use(authenticate);

router.get('/status', getProspectingStatus);
router.post('/run', triggerMorningProspecting);

export default router;

