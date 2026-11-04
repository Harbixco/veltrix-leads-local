import cron from 'node-cron';
import { Lead } from '../models/Lead.js';
import { sendPitchEmail } from './emailService.js';

export interface DigestMetrics {
  timestamp: Date;
  leadsPitchedToday: number;
  demoViewsToday: number;
  newLeadsIngestedToday: number;
  hotLeadsViewed: Array<{ name: string; views: number; phone?: string; industry: string }>;
  followUpsDueTomorrow: Array<{ name: string; phone?: string; packageType: string }>;
  pipelineValueToday: number;
}

export class DailyDigestService {
  /**
   * Compiles daily metrics for today (from 00:00:00 to now)
   */
  public static async getTodayMetrics(): Promise<DigestMetrics> {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    const tomorrowEnd = new Date(tomorrowStart);
    tomorrowEnd.setHours(23, 59, 59, 999);

    // 1. Leads pitched/contacted today
    const pitchedLeads = await Lead.find({
      $or: [
        { lastContactedDate: { $gte: todayStart } },
        {
          activityHistory: {
            $elemMatch: {
              timestamp: { $gte: todayStart },
              action: { $regex: /Contacted|WhatsApp|Outreach|Pitch|Follow-up/i },
            },
          },
        },
      ],
    });

    // 2. Demo views today (Phase 6 click tracking integration)
    const demoLeads = await Lead.find({
      lastDemoViewedAt: { $gte: todayStart },
    }).sort({ demoViewsCount: -1 });

    // 3. New leads ingested today (e.g. from 8:00 AM morning prospecting)
    const ingestedCount = await Lead.countDocuments({
      createdAt: { $gte: todayStart },
    });

    // 4. Follow-ups due tomorrow
    const followUpsDue = await Lead.find({
      nextFollowUpDate: { $gte: tomorrowStart, $lte: tomorrowEnd },
      status: { $nin: ['Won', 'Lost', 'Unqualified', 'Do Not Contact'] },
    }).limit(10);

    // 5. Total active pipeline estimate
    const activeLeads = await Lead.find({
      status: { $in: ['Qualified', 'Contacted', 'Replied', 'Interested', 'Meeting Scheduled', 'Proposal Sent'] },
    });

    const packageValues: Record<string, number> = {
      'Starter Store': 85000,
      'Business Store': 180000,
      'Growth Store': 300000,
    };

    const pipelineValue = activeLeads.reduce((acc, lead) => {
      return acc + (packageValues[lead.recommendedPackage] || 85000);
    }, 0);

    return {
      timestamp: new Date(),
      leadsPitchedToday: pitchedLeads.length,
      demoViewsToday: demoLeads.length,
      newLeadsIngestedToday: ingestedCount,
      hotLeadsViewed: demoLeads.slice(0, 5).map((l) => ({
        name: l.businessName,
        views: l.demoViewsCount || 1,
        phone: l.phone,
        industry: l.industry,
      })),
      followUpsDueTomorrow: followUpsDue.map((l) => ({
        name: l.businessName,
        phone: l.phone,
        packageType: l.recommendedPackage,
      })),
      pipelineValueToday: pipelineValue,
    };
  }

  /**
   * Generates responsive HTML email template for the 6:00 PM digest
   */
  public static buildDigestHtml(metrics: DigestMetrics): string {
    const dateFormatted = new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const hotLeadsHtml =
      metrics.hotLeadsViewed.length > 0
        ? metrics.hotLeadsViewed
            .map(
              (h) => `
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 10px 12px; font-weight: 600; color: #1e293b;">${h.name}</td>
                <td style="padding: 10px 12px; color: #64748b; font-size: 13px;">${h.industry}</td>
                <td style="padding: 10px 12px; text-align: center;">
                  <span style="background-color: #fef3c7; color: #b45309; padding: 3px 8px; border-radius: 9999px; font-size: 11px; font-weight: bold;">
                    🔥 ${h.views}x views
                  </span>
                </td>
                <td style="padding: 10px 12px; color: #059669; font-size: 12px; font-family: monospace;">${h.phone || 'N/A'}</td>
              </tr>
            `
            )
            .join('')
        : `<tr><td colspan="4" style="padding: 16px; text-align: center; color: #94a3b8; font-size: 13px;">No demo views recorded today. Fresh pitches queued for tomorrow.</td></tr>`;

    const followUpsHtml =
      metrics.followUpsDueTomorrow.length > 0
        ? metrics.followUpsDueTomorrow
            .map(
              (f) => `
              <li style="margin-bottom: 8px; color: #334155; font-size: 13px;">
                <strong style="color: #0f172a;">${f.name}</strong> — <span style="color: #0284c7;">${f.packageType}</span> (${f.phone || 'WhatsApp'})
              </li>
            `
            )
            .join('')
        : `<p style="color: #94a3b8; font-size: 13px; font-style: italic;">No follow-ups due tomorrow. All touched leads in cadence.</p>`;

    return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Veltrix Leads — Daily Sales Digest</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px 16px;">
        <div style="max-width: 640px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header -->
          <div style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%); padding: 32px 28px; color: #ffffff;">
            <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #f97316; font-weight: 700; margin-bottom: 6px;">
              Veltrix Leads CRM • 6:00 PM WAT Daily Executive Digest
            </div>
            <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">
              Evening Sales & Pipeline Recap
            </h1>
            <p style="margin: 8px 0 0 0; font-size: 13px; color: #94a3b8;">
              ${dateFormatted} • Lagos & Abuja Outreach Engine
            </p>
          </div>

          <!-- Body -->
          <div style="padding: 28px;">
            
            <!-- 4 Metric Cards -->
            <div style="display: table; width: 100%; margin-bottom: 24px;">
              <table style="width: 100%; border-collapse: separate; border-spacing: 8px 0;">
                <tr>
                  <td style="width: 25%; background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 14px 10px; text-align: center;">
                    <div style="font-size: 22px; font-weight: 800; color: #1d4ed8;">${metrics.leadsPitchedToday}</div>
                    <div style="font-size: 11px; font-weight: 600; color: #2563eb; text-transform: uppercase; margin-top: 4px;">Pitched Today</div>
                  </td>
                  <td style="width: 25%; background-color: #fef3c7; border: 1px solid #fde68a; border-radius: 12px; padding: 14px 10px; text-align: center;">
                    <div style="font-size: 22px; font-weight: 800; color: #b45309;">${metrics.demoViewsToday}</div>
                    <div style="font-size: 11px; font-weight: 600; color: #d97706; text-transform: uppercase; margin-top: 4px;">Demo Views</div>
                  </td>
                  <td style="width: 25%; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 14px 10px; text-align: center;">
                    <div style="font-size: 22px; font-weight: 800; color: #15803d;">${metrics.newLeadsIngestedToday}</div>
                    <div style="font-size: 11px; font-weight: 600; color: #16a34a; text-transform: uppercase; margin-top: 4px;">Ingested</div>
                  </td>
                  <td style="width: 25%; background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 14px 10px; text-align: center;">
                    <div style="font-size: 18px; font-weight: 800; color: #c2410c;">₦${(metrics.pipelineValueToday / 1000).toFixed(0)}k</div>
                    <div style="font-size: 11px; font-weight: 600; color: #ea580c; text-transform: uppercase; margin-top: 4px;">Pipeline</div>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Demo Visitors Section -->
            <div style="margin-bottom: 24px;">
              <h3 style="margin: 0 0 10px 0; font-size: 14px; font-weight: 700; color: #0f172a; display: flex; align-items: center;">
                🔥 Hot Intent: Vendors Who Clicked Demo Today
              </h3>
              <table style="width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; font-size: 13px;">
                <thead>
                  <tr style="background-color: #f1f5f9; text-align: left; color: #475569; font-size: 11px; text-transform: uppercase;">
                    <th style="padding: 8px 12px;">Business</th>
                    <th style="padding: 8px 12px;">Industry</th>
                    <th style="padding: 8px 12px; text-align: center;">Views</th>
                    <th style="padding: 8px 12px;">WhatsApp</th>
                  </tr>
                </thead>
                <tbody>
                  ${hotLeadsHtml}
                </tbody>
              </table>
            </div>

            <!-- Follow-ups due tomorrow -->
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
              <h3 style="margin: 0 0 8px 0; font-size: 13px; font-weight: 700; color: #0f172a;">
                ⏰ Follow-Ups Scheduled for Tomorrow Morning:
              </h3>
              <ul style="margin: 0; padding-left: 20px;">
                ${followUpsHtml}
              </ul>
            </div>

            <!-- CTA button -->
            <div style="text-align: center; padding-top: 8px;">
              <a href="https://veltrixhub.ng" target="_blank" style="display: inline-block; background-color: #ea580c; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 28px; border-radius: 10px; box-shadow: 0 4px 6px -1px rgba(234, 88, 12, 0.3);">
                Open Veltrix Leads Dashboard
              </a>
            </div>

          </div>

          <!-- Footer -->
          <div style="background-color: #f1f5f9; padding: 16px 28px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;">
            Veltrix Hub • Official Leads & Sales Automation Engine • Sent automatically at 6:00 PM WAT
          </div>

        </div>
      </body>
    </html>
    `;
  }

  /**
   * Dispatch the daily digest email to admin
   */
  public static async sendDailyDigest(recipientOverride?: string): Promise<{ success: boolean; message: string; metrics: DigestMetrics }> {
    const adminEmail = recipientOverride || process.env.DEFAULT_ADMIN_EMAIL || 'officialveltrixhub@gmail.com';
    const metrics = await this.getTodayMetrics();
    const htmlContent = this.buildDigestHtml(metrics);

    console.log(`[Veltrix Daily Digest] Sending 6:00 PM executive digest to: ${adminEmail}...`);

    await sendPitchEmail({
      to: adminEmail,
      subject: `📊 Veltrix Leads Daily Digest (${metrics.leadsPitchedToday} Pitched, ${metrics.demoViewsToday} Demo Views) — ${new Date().toLocaleDateString('en-GB')}`,
      text: `Veltrix Leads 6:00 PM Daily Recap:\nPitched Today: ${metrics.leadsPitchedToday}\nDemo Views: ${metrics.demoViewsToday}\nIngested: ${metrics.newLeadsIngestedToday}\nPipeline: ₦${metrics.pipelineValueToday.toLocaleString()}`,
      html: htmlContent,
    });

    console.log(`[Veltrix Daily Digest] Successfully delivered daily sales digest to ${adminEmail}!`);

    return {
      success: true,
      message: `Daily executive sales digest sent to ${adminEmail}`,
      metrics,
    };
  }

  /**
   * Initialize 6:00 PM WAT cron schedule
   */
  public static initCron(): void {
    // 18:00 (6:00 PM) WAT Africa/Lagos timezone every day
    cron.schedule(
      '0 18 * * *',
      async () => {
        console.log('[Veltrix Cron] 📊 6:00 PM WAT reached. Triggering Evening Daily Sales Digest...');
        try {
          await DailyDigestService.sendDailyDigest();
        } catch (err: any) {
          console.error('[Veltrix Cron] Failed to send daily sales digest:', err.message);
        }
      },
      {
        timezone: 'Africa/Lagos',
      }
    );

    console.log('⏰ [Veltrix Leads] Daily 6:00 PM WAT Executive Sales Digest Cron initialized');
  }
}

