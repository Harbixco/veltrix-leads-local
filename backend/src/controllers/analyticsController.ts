import { Request, Response } from 'express';
import { Lead } from '../models/Lead.js';
import { DailyDigestService } from '../services/dailyDigestService.js';

const PACKAGE_VALUES: Record<string, number> = {
  'Starter Store': 85000,
  'Business Store': 180000,
  'Growth Store': 300000,
};

export const getDashboardMetrics = async (_req: Request, res: Response): Promise<void> => {
  try {
    const leads = await Lead.find({});

    const totalLeads = leads.length;
    let qualifiedLeads = 0;
    let leadsAwaitingContact = 0;
    let contactedLeads = 0;
    let interestedProspects = 0;
    let scheduledMeetings = 0;
    let proposalsSent = 0;
    let convertedClients = 0;
    let lostDeals = 0;
    let estimatedPipelineValue = 0;
    let followUpsDue = 0;

    const now = new Date();
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const recentActivityList: Array<{
      id: string;
      action: string;
      leadName: string;
      timestamp: string;
      user: string;
    }> = [];

    leads.forEach((lead) => {
      // Priority / qualification
      if (lead.qualification?.score >= 50) {
        qualifiedLeads++;
      }

      // Status breakdown
      switch (lead.status) {
        case 'New':
        case 'Qualified':
        case 'Researching':
          leadsAwaitingContact++;
          break;
        case 'Contacted':
        case 'Replied':
          contactedLeads++;
          break;
        case 'Interested':
          interestedProspects++;
          break;
        case 'Meeting Scheduled':
          scheduledMeetings++;
          break;
        case 'Proposal Sent':
          proposalsSent++;
          break;
        case 'Won':
          convertedClients++;
          break;
        case 'Lost':
          lostDeals++;
          break;
      }

      // Pipeline value calculation (excluding Lost or Unqualified)
      if (lead.status !== 'Lost' && lead.status !== 'Unqualified' && lead.status !== 'Do Not Contact') {
        const value = PACKAGE_VALUES[lead.recommendedPackage] || 85000;
        estimatedPipelineValue += value;
      }

      // Follow-up check
      if (lead.nextFollowUpDate && new Date(lead.nextFollowUpDate) <= todayEnd) {
        followUpsDue++;
      }

      // Collect activities
      if (lead.activityHistory && lead.activityHistory.length > 0) {
        lead.activityHistory.forEach((act) => {
          recentActivityList.push({
            id: lead._id.toString(),
            action: act.action,
            leadName: lead.businessName,
            timestamp: act.timestamp.toISOString(),
            user: act.user || 'System',
          });
        });
      }
    });

    // Calculate conversion rate
    const totalFinished = convertedClients + lostDeals;
    const conversionRate = totalFinished > 0 ? Math.round((convertedClients / totalFinished) * 100) : 0;

    // Sort recent activity descending and take top 10
    recentActivityList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const recentActivity = recentActivityList.slice(0, 10);

    res.status(200).json({
      success: true,
      data: {
        totalLeads,
        qualifiedLeads,
        leadsAwaitingContact,
        contactedLeads,
        interestedProspects,
        scheduledMeetings,
        proposalsSent,
        convertedClients,
        conversionRate,
        estimatedPipelineValue,
        followUpsDue,
        recentActivity,
      },
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Analytics calculation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate dashboard metrics',
      error: error.message,
    });
  }
};

export const getAnalyticsBreakdown = async (_req: Request, res: Response): Promise<void> => {
  try {
    const leads = await Lead.find({});
    const totalLeads = leads.length;

    const industryMap: Record<string, { count: number; value: number }> = {};
    const cityMap: Record<string, { count: number; totalScore: number }> = {};
    const packageMap: Record<string, number> = {
      'Starter Store': 0,
      'Business Store': 0,
      'Growth Store': 0,
    };

    const funnelCounts = {
      new: 0,
      qualified: 0,
      contacted: 0,
      replied: 0,
      meeting: 0,
      proposal: 0,
      won: 0,
      lost: 0,
    };

    let highPriority = 0;
    let mediumPriority = 0;
    let lowPriority = 0;
    let totalPipelineValue = 0;

    leads.forEach((l) => {
      // Industry
      const ind = l.industry || 'General Retail';
      const pkgVal = PACKAGE_VALUES[l.recommendedPackage] || 85000;
      if (!industryMap[ind]) {
        industryMap[ind] = { count: 0, value: 0 };
      }
      industryMap[ind].count += 1;
      industryMap[ind].value += pkgVal;

      // City
      const c = l.city || 'Lagos';
      const score = l.qualification?.score || 0;
      if (!cityMap[c]) {
        cityMap[c] = { count: 0, totalScore: 0 };
      }
      cityMap[c].count += 1;
      cityMap[c].totalScore += score;

      // Package
      const pkg = l.recommendedPackage || 'Starter Store';
      packageMap[pkg] = (packageMap[pkg] || 0) + 1;

      // Priority
      if (score >= 70) highPriority++;
      else if (score >= 45) mediumPriority++;
      else lowPriority++;

      // Funnel
      switch (l.status) {
        case 'New':
          funnelCounts.new++;
          break;
        case 'Qualified':
        case 'Researching':
          funnelCounts.qualified++;
          break;
        case 'Contacted':
          funnelCounts.contacted++;
          break;
        case 'Replied':
        case 'Interested':
          funnelCounts.replied++;
          break;
        case 'Meeting Scheduled':
          funnelCounts.meeting++;
          break;
        case 'Proposal Sent':
          funnelCounts.proposal++;
          break;
        case 'Won':
          funnelCounts.won++;
          break;
        case 'Lost':
          funnelCounts.lost++;
          break;
      }

      if (l.status !== 'Lost' && l.status !== 'Unqualified' && l.status !== 'Do Not Contact') {
        totalPipelineValue += pkgVal;
      }
    });

    const industries = Object.entries(industryMap)
      .map(([industry, data]) => ({
        industry,
        count: data.count,
        potentialValue: data.value,
        percentage: totalLeads > 0 ? Math.round((data.count / totalLeads) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const cities = Object.entries(cityMap)
      .map(([city, data]) => ({
        city,
        count: data.count,
        avgScore: Math.round(data.totalScore / (data.count || 1)),
        percentage: totalLeads > 0 ? Math.round((data.count / totalLeads) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const packages = Object.entries(packageMap).map(([name, count]) => ({
      name,
      count,
      percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
      unitPrice: PACKAGE_VALUES[name] || 85000,
    }));

    res.status(200).json({
      success: true,
      data: {
        totalLeads,
        totalPipelineValue,
        industries,
        cities,
        packages,
        funnel: funnelCounts,
        priorities: {
          high: highPriority,
          medium: mediumPriority,
          low: lowPriority,
        },
      },
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Analytics breakdown error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate analytics breakdown',
      error: error.message,
    });
  }
};

export const triggerDailyDigest = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    const result = await DailyDigestService.sendDailyDigest(email);
    res.status(200).json({
      success: true,
      message: result.message,
      data: result.metrics,
    });
  } catch (error: any) {
    console.error('[Veltrix Leads] Trigger daily digest error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send daily sales digest',
      error: error.message,
    });
  }
};
