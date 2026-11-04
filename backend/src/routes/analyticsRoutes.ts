import { Router, Request, Response } from 'express';
import {
  getDashboardMetrics,
  getAnalyticsBreakdown,
  triggerDailyDigest,
} from '../controllers/analyticsController.js';
import { authenticate } from '../middlewares/authMiddleware.js';
import { DailyDigestService } from '../services/dailyDigestService.js';

const router = Router();

// Vercel Cron trigger: GET /api/analytics/daily-digest/cron
router.get('/daily-digest/cron', async (req: Request, res: Response): Promise<void> => {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && req.headers['authorization'] !== `Bearer ${cronSecret}`) {
    res.status(401).json({ success: false, message: 'Unauthorized cron trigger' });
    return;
  }

  try {
    const result = await DailyDigestService.sendDailyDigest();
    res.status(200).json({ success: true, message: result.message, data: result.metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// All analytics routes require authentication
router.use(authenticate);

router.get('/dashboard', getDashboardMetrics);
router.get('/breakdown', getAnalyticsBreakdown);
router.post('/daily-digest/send-now', triggerDailyDigest);

export default router;
