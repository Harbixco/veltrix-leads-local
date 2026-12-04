import { Request, Response } from 'express';
import { searchGooglePlacesOrCurated, DiscoveredBusiness } from '../services/discoveryService.js';
import { searchInstagramVendorsApify } from '../services/apifyInstagramService.js';
import { Lead } from '../models/Lead.js';
import { computeQualification } from '../services/scoringService.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';

export const searchDiscovery = async (req: Request, res: Response): Promise<void> => {
  try {
    const city = (req.query.city as string) || 'Lagos';
    const industry = (req.query.industry as string) || 'Fashion and clothing businesses';
    const keyword = (req.query.keyword as string) || '';
    const pageToken = (req.query.pageToken as string) || undefined;
    const engine = (req.query.engine as string) || 'google';

    let businesses: DiscoveredBusiness[] = [];
    let source = '';
    let nextPageToken: string | undefined = undefined;

    if (engine === 'instagram') {
      const searchTerm = keyword.trim().length > 0 ? keyword : industry;
      const igRes = await searchInstagramVendorsApify(searchTerm, city, industry);
      businesses = igRes.businesses;
      source = igRes.source;
    } else {
      const gRes = await searchGooglePlacesOrCurated(city, industry, keyword, pageToken);
      businesses = gRes.businesses;
      source = gRes.source;
      nextPageToken = gRes.nextPageToken;
    }

    // Cross-reference with existing database to flag which are already saved in CRM
    const names = businesses.map((b) => b.businessName);
    const existingLeads = await Lead.find({ businessName: { $in: names } }, 'businessName');
    const existingNames = new Set(existingLeads.map((l) => l.businessName.toLowerCase()));

    const enriched = businesses.map((b) => ({
      ...b,
      isAlreadyInCrm: existingNames.has(b.businessName.toLowerCase()),
    }));

    res.status(200).json({
      success: true,
      source,
      count: enriched.length,
      nextPageToken,
      data: enriched,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to complete discovery search',
      error: error.message,
    });
  }
};

export const importDiscoveredLead = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const item: DiscoveredBusiness & { markContacted?: boolean; instagramUrl?: string } = req.body;
    const userName = req.user?.name || 'Veltrix Discovery Engine';
    const markContacted = Boolean(item.markContacted);

    if (!item.businessName) {
      res.status(400).json({
        success: false,
        message: 'Business name is required',
      });
      return;
    }

    // Derive Instagram URL if present in source/id
    const igHandleMatch = item.source?.match(/@([a-zA-Z0-9._]+)/);
    const derivedIgHandle = igHandleMatch
      ? igHandleMatch[1]
      : item.id?.startsWith('ig-')
      ? item.id.replace('ig-', '')
      : undefined;
    const derivedInstagramUrl =
      item.instagramUrl || (derivedIgHandle ? `https://instagram.com/${derivedIgHandle}` : undefined);

    // Escape regex special characters for exact case-insensitive business name match
    const escapedName = item.businessName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Check for existing lead by name or phone
    const existing = await Lead.findOne({
      $or: [
        { businessName: new RegExp(`^${escapedName}$`, 'i') },
        ...(item.phone ? [{ phone: item.phone.trim() }] : []),
      ],
    });

    if (existing) {
      if (markContacted) {
        if (['New', 'Researching', 'Qualified'].includes(existing.status)) {
          const now = new Date();
          existing.status = 'Contacted';
          existing.lastContactedDate = now;
          if (!existing.nextFollowUpDate || new Date(existing.nextFollowUpDate) <= now) {
            existing.nextFollowUpDate = new Date(Date.now() + 48 * 60 * 60 * 1000);
          }
          if (!existing.instagramUrl && derivedInstagramUrl) {
            existing.instagramUrl = derivedInstagramUrl;
          }
          existing.activityHistory.push({
            action: 'Messaged via WhatsApp (Discovery)',
            notes: `Opened WhatsApp directly from Discovery; marked Contacted and scheduled 48h follow-up.`,
            user: userName,
            timestamp: now,
          });
          await existing.save();
        }
        res.status(200).json({
          success: true,
          message: `"${existing.businessName}" recorded as Contacted in CRM`,
          data: existing,
        });
        return;
      }

      res.status(409).json({
        success: false,
        message: `Lead "${item.businessName}" is already registered in your CRM.`,
        data: existing,
      });
      return;
    }

    const qual = computeQualification({
      hasWebsite: item.hasWebsite,
      websiteUrl: item.websiteUrl,
      instagramUrl: derivedInstagramUrl,
      phone: item.phone,
      industry: item.industry,
    });

    const now = new Date();
    const autoFollowUp = new Date(Date.now() + 48 * 60 * 60 * 1000);

    const activityHistory: any[] = [
      {
        action: 'Discovered & Ingested',
        notes: `Discovered in ${item.city} and imported by ${userName}.`,
        user: userName,
        timestamp: now,
      },
    ];

    if (markContacted) {
      activityHistory.push({
        action: 'Messaged via WhatsApp (Discovery)',
        notes: `Messaged directly via WhatsApp from Discovery. Auto-scheduled 48h follow-up for ${autoFollowUp.toLocaleDateString('en-NG')}.`,
        user: userName,
        timestamp: now,
      });
    }

    const newLead = new Lead({
      businessName: item.businessName.trim(),
      industry: item.industry,
      city: item.city,
      state: item.state,
      country: 'Nigeria',
      address: item.address,
      phone: item.phone,
      websiteUrl: item.websiteUrl,
      hasWebsite: item.hasWebsite,
      instagramUrl: derivedInstagramUrl,
      contactSource: `Discovery Engine (${item.source || 'Automated'})`,
      status: markContacted ? 'Contacted' : 'New',
      ...(markContacted && {
        lastContactedDate: now,
        nextFollowUpDate: autoFollowUp,
      }),
      qualification: {
        score: qual.score,
        priority: qual.priority,
        breakdown: qual.breakdown,
        reasons: qual.reasons,
      },
      recommendedPackage: qual.recommendedPackage,
      activityHistory,
    });

    await newLead.save();

    res.status(201).json({
      success: true,
      message: markContacted
        ? `"${item.businessName}" saved & marked as Contacted for follow-up!`
        : `"${item.businessName}" successfully imported into your Leads CRM!`,
      data: newLead,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to import discovered lead',
    });
  }
};

export const importDiscoveredBatch = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { businesses } = req.body;
    const userName = req.user?.name || 'Veltrix Discovery Engine';

    if (!Array.isArray(businesses) || businesses.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Non-empty businesses array is required',
      });
      return;
    }

    let importedCount = 0;

    for (const item of businesses) {
      const existing = await Lead.findOne({
        businessName: new RegExp(`^${item.businessName.trim()}$`, 'i'),
      });

      if (!existing) {
        const qual = computeQualification({
          hasWebsite: item.hasWebsite,
          websiteUrl: item.websiteUrl,
          phone: item.phone,
          industry: item.industry,
        });

        const lead = new Lead({
          businessName: item.businessName.trim(),
          industry: item.industry,
          city: item.city,
          state: item.state,
          country: 'Nigeria',
          address: item.address,
          phone: item.phone,
          websiteUrl: item.websiteUrl,
          hasWebsite: item.hasWebsite,
          contactSource: 'Discovery Engine Batch Import',
          status: 'New',
          qualification: {
            score: qual.score,
            priority: qual.priority,
            breakdown: qual.breakdown,
            reasons: qual.reasons,
          },
          recommendedPackage: qual.recommendedPackage,
          activityHistory: [
            {
              action: 'Batch Imported',
              notes: `Discovered and batch imported by ${userName}.`,
              user: userName,
              timestamp: new Date(),
            },
          ],
        });

        await lead.save();
        importedCount++;
      }
    }

    res.status(201).json({
      success: true,
      message: `Batch import complete. Successfully imported ${importedCount} new leads.`,
      count: importedCount,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to execute batch import',
    });
  }
};
