import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Lead } from '../models/Lead.js';

const DEMO_STORE_TARGETS: Record<string, string> = {
  fashion: 'https://www.veltrixhub.ng/demos/fashion',
  'tech-gadgets': 'https://www.veltrixhub.ng/demos/tech-gadgets',
  gadgets: 'https://www.veltrixhub.ng/demos/tech-gadgets',
  perfume: 'https://www.veltrixhub.ng/demos/fashion',
  perfumes: 'https://www.veltrixhub.ng/demos/fashion',
};

const DEFAULT_DEMO_URL = 'https://www.veltrixhub.ng/demos/fashion';

export const trackDemoClick = async (req: Request, res: Response): Promise<void> => {
  const { leadId } = req.params;
  const storeParam = (req.query.store as string || '').toLowerCase().trim();
  const targetUrl = DEMO_STORE_TARGETS[storeParam] || DEFAULT_DEMO_URL;

  try {
    if (leadId && mongoose.Types.ObjectId.isValid(leadId)) {
      const lead = await Lead.findById(leadId);
      if (lead) {
        const previousViews = lead.demoViewsCount || 0;
        const newViewsCount = previousViews + 1;
        lead.demoViewsCount = newViewsCount;
        lead.lastDemoViewedAt = new Date();
        lead.lastDemoStoreViewed = storeParam || 'fashion';

        // Auto-bump interest and qualification score
        if (lead.status === 'New' || lead.status === 'Contacted' || lead.status === 'Qualified') {
          lead.status = 'Interested';
        }

        lead.qualification.score = Math.max(lead.qualification.score, 90);
        lead.qualification.priority = 'High';

        lead.activityHistory.push({
          action: 'Demo Store Clicked',
          notes: `Vendor opened ${storeParam || 'fashion'} demo store (${newViewsCount}x total visit${newViewsCount > 1 ? 's' : ''})`,
          user: 'Lead Visitor',
          timestamp: new Date(),
        });

        await lead.save();
        console.log(`[Veltrix Tracker] 🔥 Lead "${lead.businessName}" (${lead._id}) opened ${storeParam || 'fashion'} demo! (Visit #${newViewsCount})`);
      }
    }
  } catch (error) {
    console.error('[Veltrix Tracker] Error logging demo click:', error);
  }

  // Always redirect seamlessly to the live demo store
  res.redirect(302, targetUrl);
};

