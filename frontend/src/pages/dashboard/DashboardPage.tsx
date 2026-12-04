import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { StatCard } from '../../components/common/StatCard';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import {
  Users,
  Target,
  Send,
  DollarSign,
  Compass,
  RefreshCw,
  ArrowRight,
  Zap,
  Sun,
  Sparkles,
  Clock,
  MapPin,
  CheckCircle2,
  ChevronDown,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getDashboardMetrics,
  getProspectingStatus,
  triggerMorningProspecting,
  triggerDailyDigestNow,
  getLeadById,
  ProspectingStatus,
} from '../../services/leadService';
import { DashboardMetrics, Lead } from '../../types';
import { WhatsAppQueueDrawer } from '../../components/outreach/WhatsAppQueueDrawer';
import { LeadDetailDrawer } from '../../components/leads/LeadDetailDrawer';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalLeads: 0,
    qualifiedLeads: 0,
    leadsAwaitingContact: 0,
    contactedLeads: 0,
    interestedProspects: 0,
    scheduledMeetings: 0,
    proposalsSent: 0,
    convertedClients: 0,
    conversionRate: 0,
    estimatedPipelineValue: 0,
    followUpsDue: 0,
    recentActivity: [],
  });

  const [prospectingStatus, setProspectingStatus] = useState<ProspectingStatus | null>(null);
  const [isProspectingLoading, setIsProspectingLoading] = useState(false);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [selectedTargetIndex, setSelectedTargetIndex] = useState<number>(0);
  const [sendingDigest, setSendingDigest] = useState(false);
  const [detailLead, setDetailLead] = useState<Lead | null>(null);

  const handleOpenActivityLead = async (leadId: string) => {
    try {
      const lead = await getLeadById(leadId);
      setDetailLead(lead);
    } catch {
      toast.error('Could not load lead details');
    }
  };

  const handleSendDigest = async () => {
    try {
      setSendingDigest(true);
      toast.info('Generating & sending 6:00 PM Daily Sales Digest to admin email...');
      const res = await triggerDailyDigestNow();
      toast.success(res.message || 'Daily sales digest delivered to your email!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send daily sales digest');
    } finally {
      setSendingDigest(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const data = await getDashboardMetrics();
      setMetrics(data);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProspecting = async () => {
    try {
      setIsProspectingLoading(true);
      const status = await getProspectingStatus();
      setProspectingStatus(status);
    } catch (err) {
      console.error('Failed to load prospecting status:', err);
    } finally {
      setIsProspectingLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
    fetchProspecting();
  }, []);

  const handleRunMorningProspecting = async (targetIndex?: number) => {
    try {
      setIsRunningBatch(true);
      toast.info('Scanning Lagos & Abuja commercial districts for fresh uncontacted leads...');
      const res = await triggerMorningProspecting(targetIndex ?? selectedTargetIndex);
      if (res.success) {
        toast.success(res.message || `Ingested ${res.newLeadsIngested} fresh leads!`);
        await Promise.all([fetchProspecting(), fetchMetrics()]);
      } else {
        toast.error(res.message || 'Prospecting batch failed');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to trigger morning prospecting batch');
    } finally {
      setIsRunningBatch(false);
    }
  };

  const todayIngestedCount = prospectingStatus?.todayIngestedCount || 0;
  const todayLeads: Lead[] = (prospectingStatus?.todayLeads as any) || [];

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Dashboard</h1>
          <p className="text-xs text-slate-500">Overview of your leads and pipeline</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSendDigest}
            disabled={sendingDigest}
            icon={<Mail className={`w-3.5 h-3.5 ${sendingDigest ? 'animate-bounce text-brand-orange' : 'text-slate-600'}`} />}
            title="Preview & dispatch the 6:00 PM Daily Sales Digest email to officialveltrixhub@gmail.com"
          >
            {sendingDigest ? 'Sending Digest...' : 'Send Daily Digest'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchMetrics();
              fetchProspecting();
            }}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading || isProspectingLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/discovery')}
            icon={<Compass className="w-3.5 h-3.5" />}
          >
            Find Businesses
          </Button>
        </div>
      </div>

      {/* ☀️ Morning Prospecting Banner (Phase 5) */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-emerald-500/10 p-5 shadow-sm transition-all">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                <Sun className="w-3.5 h-3.5 text-amber-600 animate-spin-slow" />
                <span>Morning Prospecting Engine</span>
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Scheduled 8:00 AM WAT
              </span>

              {prospectingStatus?.lastRun && (
                <span className="text-[11px] text-slate-500 hidden sm:inline">
                  Last run: {new Date(prospectingStatus.lastRun.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>

            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              {todayIngestedCount > 0 ? (
                <>
                  <span>☀️ Good morning! {todayIngestedCount} fresh hot leads ingested today</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-emerald-600 text-white font-normal">Ready</span>
                </>
              ) : (
                <>
                  <span>Daily Morning Prospecting Batch (Lagos & Abuja)</span>
                </>
              )}
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {todayIngestedCount > 0
                ? `Targeted high-readiness vendors with verified WhatsApp numbers and no active website storefront. Launch Queue Mode to dispatch pitches in 60 seconds.`
                : `Automated daily scan pulls 20 verified boutiques, wig salons, fragrance stores, and gadget shops across Lekki, Ikeja, Wuse 2, and Maitama.`}
            </p>

            {/* Target rotation indicator */}
            {prospectingStatus?.targets && prospectingStatus.targets.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-brand-orange" />
                  Target Rotation:
                </span>
                <select
                  value={selectedTargetIndex}
                  onChange={(e) => setSelectedTargetIndex(Number(e.target.value))}
                  className="text-xs bg-white/90 border border-slate-200 rounded-lg px-2 py-1 text-slate-800 focus:outline-none focus:ring-1 focus:ring-brand-orange"
                >
                  {prospectingStatus.targets.map((t, idx) => (
                    <option key={idx} value={idx}>
                      {t.description} ({t.city})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full lg:w-auto">
            {todayIngestedCount > 0 && (
              <button
                onClick={() => setIsQueueOpen(true)}
                className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/30 flex items-center gap-2 transition-all"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>Start Queue Mode ({todayIngestedCount} Leads)</span>
              </button>
            )}

            <Button
              variant={todayIngestedCount > 0 ? 'outline' : 'primary'}
              size="md"
              className="w-full sm:w-auto justify-center"
              onClick={() => handleRunMorningProspecting()}
              disabled={isRunningBatch}
              icon={
                isRunningBatch ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-brand-orange" />
                ) : (
                  <Sparkles className="w-4 h-4 text-brand-orange" />
                )
              }
            >
              {isRunningBatch
                ? 'Prospecting...'
                : todayIngestedCount > 0
                ? 'Run Next Batch (20)'
                : 'Run Batch Now (20 Leads)'}
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Focused Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          title="Total Leads"
          value={metrics.totalLeads}
          icon={<Users className="w-5 h-5 text-brand-royal" />}
          onClick={() => navigate('/leads')}
        />

        <StatCard
          title="High Priority"
          value={metrics.qualifiedLeads}
          icon={<Target className="w-5 h-5 text-emerald-600" />}
          onClick={() => navigate('/leads?status=Qualified')}
        />

        <StatCard
          title="Contacted"
          value={metrics.contactedLeads}
          subtitle="Tap to view & follow up"
          icon={<Send className="w-5 h-5 text-blue-500" />}
          onClick={() => navigate('/follow-ups?tab=contacted')}
        />

        <StatCard
          title="Deals Won"
          value={metrics.convertedClients}
          highlight={true}
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          onClick={() => navigate('/leads?status=Won')}
        />
      </div>

      {/* 2 Essential Panels: Follow-ups and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title="Follow-ups"
          action={
            <Button variant="ghost" size="sm" onClick={() => navigate('/follow-ups')}>
              View All
            </Button>
          }
        >
          {metrics.followUpsDue > 0 ? (
            <div className="py-4 text-center space-y-3">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-50 text-amber-700 font-bold text-lg">
                {metrics.followUpsDue}
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {metrics.followUpsDue} follow-up{metrics.followUpsDue > 1 ? 's' : ''} due
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate('/follow-ups')}
                icon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Open Queue
              </Button>
            </div>
          ) : (
            <div className="py-6 text-center space-y-2.5">
              <p className="text-slate-400 text-xs">No follow-ups due today.</p>
              {metrics.contactedLeads > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/follow-ups?tab=contacted')}
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  View Contacted Leads ({metrics.contactedLeads})
                </Button>
              )}
            </div>
          )}
        </Card>

        <Card title="Recent Activity">
          {metrics.recentActivity && metrics.recentActivity.length > 0 ? (
            <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
              {metrics.recentActivity.slice(0, 5).map((act, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleOpenActivityLead(act.id)}
                  className="w-full py-2.5 flex items-center justify-between text-xs text-left hover:bg-slate-50 px-1.5 -mx-1.5 rounded-lg transition-colors"
                >
                  <div>
                    <span className="font-semibold text-slate-800 hover:text-brand-orange">
                      {act.leadName}
                    </span>
                    <p className="text-slate-500 text-[11px]">{act.action}</p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {new Date(act.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-slate-400 text-xs">
              No recent activity recorded.
            </div>
          )}
        </Card>
      </div>

      {/* Lead Detail Drawer (from Recent Activity) */}
      <LeadDetailDrawer
        lead={detailLead}
        isOpen={Boolean(detailLead)}
        onClose={() => setDetailLead(null)}
        onLeadUpdated={(updated) => {
          if (updated) setDetailLead(updated);
          fetchMetrics();
        }}
      />

      {/* WhatsApp Queue Drawer preloaded with today's ingested batch */}
      <WhatsAppQueueDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        leads={todayLeads}
        onLeadUpdated={(_leadId, _newStatus) => {
          fetchMetrics();
          fetchProspecting();
        }}
      />
    </div>
  );
};
