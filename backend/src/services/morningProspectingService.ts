import cron from 'node-cron';
import { searchGooglePlacesOrCurated, DiscoveredBusiness } from './discoveryService.js';
import { Lead } from '../models/Lead.js';
import { computeQualification } from './scoringService.js';

export interface ProspectingTarget {
  city: string;
  industry: string;
  keyword: string;
  description: string;
}

export const PROSPECTING_TARGETS: ProspectingTarget[] = [
  {
    city: 'Lagos',
    industry: 'Fashion and clothing businesses',
    keyword: 'luxury boutique fashion clothes',
    description: 'Lekki & Ikeja High-End Boutiques',
  },
  {
    city: 'Abuja',
    industry: 'Hair, Wigs & Beauty',
    keyword: 'luxury braided wigs hair salon',
    description: 'Wuse 2 & Maitama Wig & Hair Salons',
  },
  {
    city: 'Lagos',
    industry: 'Perfumes, Scents & Cosmetics',
    keyword: 'designer perfume scent cosmetics',
    description: 'VI & Lekki Luxury Fragrance Stores',
  },
  {
    city: 'Abuja',
    industry: 'Fashion and clothing businesses',
    keyword: 'clothing boutique apparel store',
    description: 'Gwarinpa & Garki Fashion Retailers',
  },
  {
    city: 'Lagos',
    industry: 'Phones, Laptops & Gadgets',
    keyword: 'phones gadgets accessories store',
    description: 'Ikeja & Victoria Island Tech Retailers',
  },
];

export interface ProspectingRunResult {
  success: boolean;
  timestamp: Date;
  target: ProspectingTarget;
  searchedCount: number;
  newLeadsIngested: number;
  leads: any[];
  message: string;
}

let lastProspectingResult: ProspectingRunResult | null = null;

export class MorningProspectingService {
  /**
   * Run a fresh batch of 20 uncontacted hot leads
   */
  public static async runMorningProspectingBatch(targetOverride?: number): Promise<ProspectingRunResult> {
    const dayIndex = typeof targetOverride === 'number'
      ? targetOverride % PROSPECTING_TARGETS.length
      : Math.floor(Date.now() / (1000 * 60 * 60 * 24)) % PROSPECTING_TARGETS.length;

    const target = PROSPECTING_TARGETS[dayIndex];
    console.log(`[Veltrix Morning Prospecting] Running batch for: ${target.description} (${target.city} - ${target.industry})...`);

    try {
      // 1. Scan multi-district Google Places
      const discoveryRes = await searchGooglePlacesOrCurated(target.city, target.industry, target.keyword);
      const candidates = discoveryRes.businesses || [];

      // 2. Filter for high-readiness candidates (has phone, no website)
      const qualifiedCandidates = candidates.filter((b) => {
        const hasValidPhone = Boolean(b.phone && b.phone.replace(/[^0-9]/g, '').length >= 7);
        return hasValidPhone && !b.hasWebsite;
      });

      // 3. Deduplicate against existing leads in MongoDB
      const names = qualifiedCandidates.map((c) => c.businessName);
      const phones = qualifiedCandidates.map((c) => c.phone).filter(Boolean) as string[];

      const existingInDb = await Lead.find({
        $or: [
          { businessName: { $in: names.map((n) => new RegExp(`^${n.trim()}$`, 'i')) } },
          ...(phones.length > 0 ? [{ phone: { $in: phones } }] : []),
        ],
      });

      const existingNameSet = new Set(existingInDb.map((l) => l.businessName.toLowerCase().trim()));
      const existingPhoneSet = new Set(existingInDb.map((l) => (l.phone || '').replace(/[^0-9]/g, '')));

      const freshCandidates = qualifiedCandidates.filter((c) => {
        const nameKey = c.businessName.toLowerCase().trim();
        const phoneKey = (c.phone || '').replace(/[^0-9]/g, '');
        if (existingNameSet.has(nameKey)) return false;
        if (phoneKey && existingPhoneSet.has(phoneKey)) return false;
        return true;
      });

      // 4. Ingest up to 20 fresh leads
      const batchToIngest = freshCandidates.slice(0, 20);
      const ingestedDocs: any[] = [];

      for (const item of batchToIngest) {
        const qual = computeQualification({
          hasWebsite: false,
          websiteUrl: undefined,
          phone: item.phone,
          industry: item.industry,
        });

        const newLead = new Lead({
          businessName: item.businessName.trim(),
          industry: item.industry,
          city: item.city,
          state: item.state || item.city,
          country: 'Nigeria',
          address: item.address,
          phone: item.phone,
          hasWebsite: false,
          status: 'New',
          contactSource: `Morning Prospecting Engine (Automated 8:00 AM Batch)`,
          qualification: {
            score: Math.max(75, qual.score),
            priority: 'High',
            breakdown: qual.breakdown,
            reasons: ['Discovered via Morning Prospecting Engine', 'No existing online storefront', 'Valid WhatsApp phone contact'],
          },
          recommendedPackage: qual.recommendedPackage,
          notes: `Ingested in daily morning batch (${target.description}). Ready for WhatsApp Queue Mode.`,
          activityHistory: [
            {
              action: 'Morning Batch Ingested',
              notes: `Auto-ingested by Morning Prospecting Engine for ${target.city} (${target.description})`,
              user: 'Morning Prospecting Cron',
              timestamp: new Date(),
            },
          ],
        });

        await newLead.save();
        ingestedDocs.push(newLead);
      }

      console.log(`[Veltrix Morning Prospecting] Successfully ingested ${ingestedDocs.length} fresh leads for today!`);

      lastProspectingResult = {
        success: true,
        timestamp: new Date(),
        target,
        searchedCount: candidates.length,
        newLeadsIngested: ingestedDocs.length,
        leads: ingestedDocs,
        message: `Ingested ${ingestedDocs.length} fresh leads for ${target.description}`,
      };

      return lastProspectingResult;
    } catch (err: any) {
      console.error('[Veltrix Morning Prospecting] Error during batch run:', err);
      lastProspectingResult = {
        success: false,
        timestamp: new Date(),
        target,
        searchedCount: 0,
        newLeadsIngested: 0,
        leads: [],
        message: err.message || 'Failed to complete morning prospecting batch',
      };
      return lastProspectingResult;
    }
  }

  /**
   * Returns current prospecting engine status and count of leads ingested today
   */
  public static async getStatus(): Promise<{
    todayIngestedCount: number;
    todayLeads: any[];
    lastRun: ProspectingRunResult | null;
    targets: ProspectingTarget[];
  }> {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayLeads = await Lead.find({
      contactSource: { $regex: /Morning Prospecting/i },
      createdAt: { $gte: todayStart },
    }).sort({ createdAt: -1 });

    return {
      todayIngestedCount: todayLeads.length,
      todayLeads,
      lastRun: lastProspectingResult,
      targets: PROSPECTING_TARGETS,
    };
  }

  /**
   * Initialize cron job: 8:00 AM WAT (Africa/Lagos) every morning
   */
  public static initCron(): void {
    // 08:00 AM in Africa/Lagos timezone
    cron.schedule(
      '0 8 * * *',
      async () => {
        console.log('[Veltrix Cron] ☀️ 8:00 AM WAT reached. Launching Morning Prospecting Engine...');
        try {
          await MorningProspectingService.runMorningProspectingBatch();
        } catch (err) {
          console.error('[Veltrix Cron] Error in morning prospecting schedule:', err);
        }
      },
      {
        timezone: 'Africa/Lagos',
      }
    );

    console.log('⏰ [Veltrix Leads] Morning Prospecting Cron initialized (Scheduled daily at 8:00 AM WAT)');
  }
}

