import { Request, Response } from 'express';
import { Lead, ILead } from '../models/Lead.js';
import { computeQualification } from '../services/scoringService.js';
import { AuthenticatedRequest } from '../middlewares/authMiddleware.js';
import { sendPitchEmail } from '../services/emailService.js';
import { AIPitchService } from '../services/aiPitchService.js';

const escapeRegex = (val: string): string => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Matches phone numbers with >= 7 digits even when formatted with spaces/dashes like "+234 803 123 4567"
const VALID_PHONE_REGEX = /(?:\d[\s\-().]*){7,}/;

const buildSearchOrConditions = (term: string): any[] => {
  const escaped = escapeRegex(term);
  const orConditions: any[] = [
    { businessName: { $regex: escaped, $options: 'i' } },
    { city: { $regex: escaped, $options: 'i' } },
    { state: { $regex: escaped, $options: 'i' } },
    { address: { $regex: escaped, $options: 'i' } },
    { phone: { $regex: escaped, $options: 'i' } },
    { email: { $regex: escaped, $options: 'i' } },
    { industry: { $regex: escaped, $options: 'i' } },
    { instagramUrl: { $regex: escaped, $options: 'i' } },
    { notes: { $regex: escaped, $options: 'i' } },
    { 'activityHistory.notes': { $regex: escaped, $options: 'i' } },
  ];

  const digits = term.replace(/\D/g, '');
  if (digits.length >= 3) {
    const flexPattern = digits.split('').join('[\\s\\-()]*');
    orConditions.push({ phone: { $regex: flexPattern } });

    if (digits.startsWith('0') && digits.length >= 3) {
      const localCore = digits.slice(1).split('').join('[\\s\\-()]*');
      if (localCore) {
        orConditions.push({ phone: { $regex: localCore } });
      }
    } else if (digits.startsWith('234') && digits.length >= 5) {
      const intlCore = digits.slice(3).split('').join('[\\s\\-()]*');
      if (intlCore) {
        orConditions.push({ phone: { $regex: intlCore } });
      }
    }
  }

  return orConditions;
};

const getWhatsAppFollowUpConditions = (): any[] => [
  {
    $or: [
      { status: { $in: ['Contacted', 'Replied', 'Interested', 'Meeting Scheduled', 'Proposal Sent', 'Won'] } },
      { lastContactedDate: { $exists: true, $ne: null } },
      { 'activityHistory.action': /whatsapp/i },
      { 'activityHistory.notes': /whatsapp/i },
      { notes: /whatsapp/i },
    ],
  },
  {
    $or: [
      { phone: { $exists: true, $ne: '', $regex: VALID_PHONE_REGEX } },
      { 'activityHistory.action': /whatsapp/i },
      { 'activityHistory.notes': /whatsapp/i },
    ],
  },
  {
    status: { $nin: ['Unqualified', 'Do Not Contact'] },
  },
];

export const getLeads = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const { search, status, city, industry, priority, recommendedPackage, minScore, followUpFilter, hasPhone } = req.query;

    const query: any = {};
    const andConditions: any[] = [];

    if (status && status !== 'All') {
      if (status === 'Uncontacted') {
        query.status = { $in: ['New', 'Researching', 'Qualified'] };
      } else if (status === 'Messaged' || status === 'WhatsApp Follow Up') {
        andConditions.push(...getWhatsAppFollowUpConditions());
      } else if (typeof status === 'string' && status.includes(',')) {
        query.status = { $in: status.split(',').map((s) => s.trim()) };
      } else {
        query.status = status;
      }
    }

    if (hasPhone === 'true') {
      query.phone = { $exists: true, $ne: '', $regex: VALID_PHONE_REGEX };
    }

    if (followUpFilter) {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

      if (followUpFilter === 'today') {
        query.nextFollowUpDate = { $gte: todayStart, $lte: todayEnd };
      } else if (followUpFilter === 'overdue') {
        query.nextFollowUpDate = { $lt: todayStart };
        query.status = { $nin: ['Won', 'Lost', 'Unqualified', 'Do Not Contact'] };
      } else if (followUpFilter === 'upcoming') {
        query.nextFollowUpDate = { $gt: todayEnd };
      } else if (followUpFilter === 'unscheduled') {
        query.nextFollowUpDate = null;
        query.status = { $in: ['Contacted', 'Replied', 'Interested', 'Meeting Scheduled', 'Proposal Sent'] };
      } else if (followUpFilter === 'stale') {
        const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
        query.status = { $in: ['Contacted', 'Replied'] };
        andConditions.push({
          $or: [
            { lastContactedDate: { $lte: fourteenDaysAgo } },
            { lastContactedDate: { $exists: false }, updatedAt: { $lte: fourteenDaysAgo } },
            { lastContactedDate: null, updatedAt: { $lte: fourteenDaysAgo } },
          ],
        });
      } else if (followUpFilter === 'contacted' || followUpFilter === 'whatsapp_followup') {
        andConditions.push(...getWhatsAppFollowUpConditions());
      }
    }

    if (city && city !== 'All') {
      query.city = new RegExp(String(city).trim(), 'i');
    }

    if (industry && industry !== 'All') {
      query.industry = new RegExp(String(industry).trim(), 'i');
    }

    if (priority && priority !== 'All') {
      query['qualification.priority'] = priority;
    }

    if (recommendedPackage && recommendedPackage !== 'All') {
      query.recommendedPackage = recommendedPackage;
    }

    if (minScore) {
      query['qualification.score'] = { $gte: Number(minScore) };
    }

    if (search && String(search).trim().length > 0) {
      const term = String(search).trim();
      andConditions.push({
        $or: buildSearchOrConditions(term),
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const sortField = (req.query.sortBy as string) || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sortObj: any = { [sortField]: sortOrder, updatedAt: -1 };

    const [leads, total] = await Promise.all([
      Lead.find(query).sort(sortObj).skip(skip).limit(limit),
      Lead.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: leads,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Error fetching leads:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve leads',
      error: error.message,
    });
  }
};

export const getLeadById = async (req: Request, res: Response): Promise<void> => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: lead,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve lead details',
      error: error.message,
    });
  }
};

export const createLead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const body = req.body;
    const userName = req.user?.name || 'Veltrix Agent';

    // Auto-compute qualification if not manually supplied
    const qual = computeQualification({
      hasWebsite: body.hasWebsite,
      websiteUrl: body.websiteUrl,
      instagramUrl: body.instagramUrl,
      facebookUrl: body.facebookUrl,
      tiktokUrl: body.tiktokUrl,
      phone: body.phone,
      email: body.email,
      catalogSizeEstimate: body.catalogSizeEstimate,
      industry: body.industry,
    });

    const leadData = {
      ...body,
      qualification: body.qualification || {
        score: qual.score,
        priority: qual.priority,
        breakdown: qual.breakdown,
        reasons: qual.reasons,
      },
      recommendedPackage: body.recommendedPackage || qual.recommendedPackage,
      status: body.status || 'New',
      activityHistory: [
        {
          action: 'Lead Created',
          notes: `Added by ${userName}. Qualified with score ${qual.score}/100.`,
          user: userName,
          timestamp: new Date(),
        },
      ],
    };

    const lead = new Lead(leadData);
    await lead.save();

    res.status(201).json({
      success: true,
      message: 'Lead registered and qualified successfully',
      data: lead,
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Error creating lead:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to create lead',
    });
  }
};

export const updateLead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userName = req.user?.name || 'Veltrix Agent';

    const existingLead = await Lead.findById(id);
    if (!existingLead) {
      res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
      return;
    }

    // If website, social links or catalog fields updated, recalculate qualification
    if (
      updates.websiteUrl !== undefined ||
      updates.hasWebsite !== undefined ||
      updates.instagramUrl !== undefined ||
      updates.phone !== undefined ||
      updates.industry !== undefined
    ) {
      const recomputed = computeQualification({
        hasWebsite: updates.hasWebsite ?? existingLead.hasWebsite,
        websiteUrl: updates.websiteUrl ?? existingLead.websiteUrl,
        instagramUrl: updates.instagramUrl ?? existingLead.instagramUrl,
        facebookUrl: updates.facebookUrl ?? existingLead.facebookUrl,
        tiktokUrl: updates.tiktokUrl ?? existingLead.tiktokUrl,
        phone: updates.phone ?? existingLead.phone,
        email: updates.email ?? existingLead.email,
        industry: updates.industry ?? existingLead.industry,
      });

      if (!updates.qualification) {
        updates.qualification = {
          score: recomputed.score,
          priority: recomputed.priority,
          breakdown: recomputed.breakdown,
          reasons: recomputed.reasons,
        };
      }
      if (!updates.recommendedPackage) {
        updates.recommendedPackage = recomputed.recommendedPackage;
      }
    }

    // Append activity
    existingLead.activityHistory.push({
      action: 'Lead Updated',
      notes: `Updated by ${userName}`,
      user: userName,
      timestamp: new Date(),
    });

    Object.assign(existingLead, updates);
    await existingLead.save();

    res.status(200).json({
      success: true,
      message: 'Lead updated successfully',
      data: existingLead,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update lead',
    });
  }
};

export const updateLeadStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const userName = req.user?.name || 'Veltrix Agent';

    if (!status) {
      res.status(400).json({
        success: false,
        message: 'Status is required',
      });
      return;
    }

    const lead = await Lead.findById(id);
    if (!lead) {
      res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
      return;
    }

    const previousStatus = lead.status;
    lead.status = status;

    if (status === 'Contacted') {
      lead.lastContactedDate = new Date();

      // Automation Phase 2: Auto-schedule 48-hour follow-up (Touch 2) if not already scheduled
      const now = new Date();
      if (!lead.nextFollowUpDate || new Date(lead.nextFollowUpDate) <= now) {
        const autoFollowUp = new Date(Date.now() + 48 * 60 * 60 * 1000);
        lead.nextFollowUpDate = autoFollowUp;
        lead.activityHistory.push({
          action: 'Follow-Up Scheduled (Auto 48h Trigger)',
          notes: `System automatically scheduled Touch 2 follow-up for ${autoFollowUp.toLocaleDateString('en-NG')}`,
          user: 'System Engine',
          timestamp: now,
        });
      }
    } else if (['Replied', 'Interested', 'Meeting Scheduled', 'Proposal Sent'].includes(status)) {
      if (!lead.lastContactedDate) {
        lead.lastContactedDate = new Date();
      }
    }

    lead.activityHistory.push({
      action: `Status Changed: ${previousStatus} ➜ ${status}`,
      notes: notes || `Moved to ${status} stage by ${userName}`,
      user: userName,
      timestamp: new Date(),
    });

    await lead.save();

    res.status(200).json({
      success: true,
      message: `Lead status updated to ${status}`,
      data: lead,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update status',
    });
  }
};

export const addLeadNote = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { note, nextFollowUpDate } = req.body;
    const userName = req.user?.name || 'Veltrix Agent';

    if (!note || !String(note).trim()) {
      res.status(400).json({
        success: false,
        message: 'Note content is required',
      });
      return;
    }

    const lead = await Lead.findById(id);
    if (!lead) {
      res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
      return;
    }

    lead.notes = lead.notes ? `${lead.notes}\n\n[${new Date().toLocaleDateString()}] ${note}` : note;

    if (nextFollowUpDate) {
      lead.nextFollowUpDate = new Date(nextFollowUpDate);
    }

    lead.activityHistory.push({
      action: 'Note Logged',
      notes: note,
      user: userName,
      timestamp: new Date(),
    });

    await lead.save();

    res.status(200).json({
      success: true,
      message: 'Note recorded successfully',
      data: lead,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to record note',
    });
  }
};

export const deleteLead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const lead = await Lead.findByIdAndDelete(id);

    if (!lead) {
      res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Lead "${lead.businessName}" deleted successfully`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete lead',
    });
  }
};

export const batchImportLeads = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { leads } = req.body;
    const userName = req.user?.name || 'Veltrix Agent';

    if (!Array.isArray(leads) || leads.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid input: "leads" must be a non-empty array of objects',
      });
      return;
    }

    const processedLeads = leads.map((item: any) => {
      const qual = computeQualification({
        hasWebsite: item.hasWebsite,
        websiteUrl: item.websiteUrl,
        instagramUrl: item.instagramUrl,
        facebookUrl: item.facebookUrl,
        tiktokUrl: item.tiktokUrl,
        phone: item.phone,
        email: item.email,
        catalogSizeEstimate: item.catalogSizeEstimate,
        industry: item.industry,
      });

      return {
        ...item,
        businessName: item.businessName?.trim() || 'Unnamed Business',
        industry: item.industry?.trim() || 'General Retail',
        city: item.city?.trim() || 'Lagos',
        country: item.country || 'Nigeria',
        status: item.status || 'New',
        qualification: item.qualification || {
          score: qual.score,
          priority: qual.priority,
          breakdown: qual.breakdown,
          reasons: qual.reasons,
        },
        recommendedPackage: item.recommendedPackage || qual.recommendedPackage,
        activityHistory: [
          {
            action: 'Bulk Imported',
            notes: `Imported by ${userName}`,
            user: userName,
            timestamp: new Date(),
          },
        ],
      };
    });

    const inserted = await Lead.insertMany(processedLeads, { ordered: false });

    res.status(201).json({
      success: true,
      message: `Successfully imported ${inserted.length} leads`,
      count: inserted.length,
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Batch import error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to complete batch import',
      error: error.message,
    });
  }
};

export const sendLeadEmail = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { leadId, subject, body } = req.body;
    const userName = req.user?.name || 'Veltrix Specialist';

    const lead = await Lead.findById(leadId);
    if (!lead) {
      res.status(404).json({ success: false, message: 'Lead not found' });
      return;
    }

    if (!lead.email || lead.email.trim().length === 0) {
      res.status(400).json({ success: false, message: 'Lead does not have an email address recorded' });
      return;
    }

    await sendPitchEmail({
      to: lead.email.trim(),
      subject,
      text: body,
    });

    lead.status = 'Contacted';
    lead.lastContactedDate = new Date();

    // Automation Phase 2: Auto-schedule 48-hour follow-up
    const autoFollowUp = new Date(Date.now() + 48 * 60 * 60 * 1000);
    lead.nextFollowUpDate = autoFollowUp;

    lead.activityHistory.push({
      action: 'Email Proposal Sent',
      notes: `Sent via officialveltrixhub@gmail.com: "${subject}". Auto-scheduled 48h follow-up for ${autoFollowUp.toLocaleDateString('en-NG')}`,
      user: userName,
      timestamp: new Date(),
    });

    await lead.save();

    res.status(200).json({
      success: true,
      message: `Email proposal sent to ${lead.email}`,
      data: lead,
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Send email error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send email proposal',
    });
  }
};

export const recordFollowUp = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { touchType, notes, autoScheduleNext } = req.body;
    const userName = req.user?.name || 'Veltrix Agent';

    const lead = await Lead.findById(id);
    if (!lead) {
      res.status(404).json({ success: false, message: 'Lead not found' });
      return;
    }

    const now = new Date();
    lead.lastContactedDate = now;
    if (['New', 'Researching', 'Qualified'].includes(lead.status)) {
      lead.status = 'Contacted';
    }

    if (touchType === 'touch2') {
      // Touch 2: 48-hour bump completed
      let nextDateNote = '';
      if (autoScheduleNext !== false) {
        // Auto-schedule Touch 3 (Day 5 Urgency, +3 days from now)
        const touch3Date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
        lead.nextFollowUpDate = touch3Date;
        nextDateNote = ` • Next: Touch 3 (Day 5 Urgency) on ${touch3Date.toLocaleDateString('en-NG')}`;
      } else {
        lead.nextFollowUpDate = undefined;
      }

      lead.activityHistory.push({
        action: 'Touch 2 (48h Bump) Dispatched',
        notes: (notes ? `${notes}` : 'Dispatched Touch 2 WhatsApp bump with ShopEase demo link') + nextDateNote,
        user: userName,
        timestamp: now,
      });
    } else if (touchType === 'touch3') {
      // Touch 3: Day 5 Urgency completed
      lead.nextFollowUpDate = undefined;
      lead.activityHistory.push({
        action: 'Touch 3 (Day 5 Urgency) Dispatched',
        notes: notes ? `${notes}` : 'Dispatched Touch 3 urgency offer for Starter Store onboarding slot',
        user: userName,
        timestamp: now,
      });
    } else if (touchType === 'flash_offer') {
      // 14-day Stale Re-activation
      lead.nextFollowUpDate = undefined;
      lead.activityHistory.push({
        action: 'Flash Offer Re-activation Dispatched',
        notes: notes ? `${notes}` : 'Dispatched Weekend Flash Promo (free .com.ng domain + free logo refresh)',
        user: userName,
        timestamp: now,
      });
    } else {
      // Custom follow-up
      lead.activityHistory.push({
        action: 'Follow-up Dispatched',
        notes: notes || 'Custom follow-up completed',
        user: userName,
        timestamp: now,
      });
    }

    await lead.save();

    res.status(200).json({
      success: true,
      message: 'Follow-up logged and next touchpoint updated',
      data: lead,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to record follow-up',
    });
  }
};

export const generateAIPitch = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const lead = await Lead.findById(id);

    if (!lead) {
      res.status(404).json({
        success: false,
        message: 'Lead not found',
      });
      return;
    }

    const aiResult = await AIPitchService.generatePersonalizedPitches(lead);

    res.status(200).json({
      success: true,
      message: 'AI pitch generated successfully',
      data: aiResult,
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] AI pitch error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate AI pitch',
    });
  }
};
