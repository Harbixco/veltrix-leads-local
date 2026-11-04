import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle2,
  Phone,
  MessageSquare,
  Send,
  CalendarCheck,
  RefreshCw,
  Plus,
  ArrowRight,
  ExternalLink,
  Edit3,
  X,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { getLeads, updateLeadStatus, addLeadNote } from '../../services/leadService';
import { Lead } from '../../types';
import { FollowUpBumpModal } from '../../components/followups/FollowUpBumpModal';
import { WhatsAppQueueDrawer } from '../../components/outreach/WhatsAppQueueDrawer';
import { formatNigerianWhatsAppNumber, getDisplayPhoneNumber } from '../../utils/phoneUtils';

export const FollowUpsPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'today' | 'overdue' | 'upcoming' | 'unscheduled' | 'stale'>('today');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [counts, setCounts] = useState({ today: 0, overdue: 0, upcoming: 0, unscheduled: 0, stale: 0 });

  // Bump & Sprint Modals
  const [bumpLead, setBumpLead] = useState<Lead | null>(null);
  const [isSprintQueueOpen, setIsSprintQueueOpen] = useState(false);
  const [sprintLeads, setSprintLeads] = useState<Lead[]>([]);

  // Note & Reschedule Modal
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  const fetchTabLeads = async () => {
    try {
      setLoading(true);
      const res = await getLeads({ followUpFilter: activeTab, limit: 50 });
      setLeads(res.data);
    } catch (err) {
      toast.error('Failed to load follow-ups');
    } finally {
      setLoading(false);
    }
  };

  const fetchCounts = async () => {
    try {
      const [todayRes, overdueRes, upcomingRes, unscheduledRes, staleRes] = await Promise.all([
        getLeads({ followUpFilter: 'today', limit: 1 }),
        getLeads({ followUpFilter: 'overdue', limit: 1 }),
        getLeads({ followUpFilter: 'upcoming', limit: 1 }),
        getLeads({ followUpFilter: 'unscheduled', limit: 1 }),
        getLeads({ followUpFilter: 'stale', limit: 1 }),
      ]);
      setCounts({
        today: todayRes.pagination.total,
        overdue: overdueRes.pagination.total,
        upcoming: upcomingRes.pagination.total,
        unscheduled: unscheduledRes.pagination.total,
        stale: staleRes.pagination.total,
      });
    } catch (err) {
      console.error('Failed to fetch follow-up counts:', err);
    }
  };

  useEffect(() => {
    fetchTabLeads();
    fetchCounts();
  }, [activeTab]);

  const handleStartFollowUpSprint = async () => {
    try {
      setLoading(true);
      const [todayRes, overdueRes] = await Promise.all([
        getLeads({ followUpFilter: 'today', limit: 50 }),
        getLeads({ followUpFilter: 'overdue', limit: 50 }),
      ]);
      const combined = [...overdueRes.data, ...todayRes.data];
      // Deduplicate by ID
      const uniqueMap = new Map<string, Lead>();
      combined.forEach((l) => uniqueMap.set(l._id, l));
      const uniqueList = Array.from(uniqueMap.values());
      const withPhone = uniqueList.filter((l) => Boolean(formatNigerianWhatsAppNumber(l.phone)));

      if (withPhone.length === 0) {
        toast.info('No pending follow-ups with valid Nigerian phone numbers found.');
        return;
      }

      setSprintLeads(withPhone);
      setIsSprintQueueOpen(true);
    } catch {
      toast.error('Failed to load sprint follow-ups');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickReschedule = async (lead: Lead, daysAhead: number) => {
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + daysAhead);
      const isoStr = targetDate.toISOString();

      await addLeadNote(lead._id, `Follow-up rescheduled (+${daysAhead} days)`, isoStr);
      toast.success(`Follow-up set for ${targetDate.toLocaleDateString()}`);
      fetchTabLeads();
      fetchCounts();
    } catch (err) {
      toast.error('Failed to reschedule');
    }
  };

  const handleStatusChange = async (leadId: string, status: string) => {
    try {
      await updateLeadStatus(leadId, status);
      toast.success(`Status updated to ${status}`);
      fetchTabLeads();
      fetchCounts();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNote.trim()) {
      toast.error('Please enter a note');
      return;
    }

    try {
      setSubmittingNote(true);
      await addLeadNote(selectedLead._id, newNote.trim(), nextDate || undefined);
      toast.success('Note logged & follow-up updated');
      setIsNoteModalOpen(false);
      setNewNote('');
      setNextDate('');
      setSelectedLead(null);
      fetchTabLeads();
      fetchCounts();
    } catch (err) {
      toast.error('Failed to log note');
    } finally {
      setSubmittingNote(false);
    }
  };

  const openNoteModal = (lead: Lead) => {
    setSelectedLead(lead);
    setNewNote('');
    if (lead.nextFollowUpDate) {
      setNextDate(new Date(lead.nextFollowUpDate).toISOString().slice(0, 10));
    } else {
      setNextDate('');
    }
    setIsNoteModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Follow-ups</h1>
          <p className="text-xs text-slate-500">Scheduled touchpoints and reminders</p>
        </div>
        <div className="flex items-center gap-2">
          {(counts.today > 0 || counts.overdue > 0) && (
            <button
              onClick={handleStartFollowUpSprint}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
              title="Launch Rapid-Fire Follow-Up Queue"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>Start Follow-Up Sprint ({counts.today + counts.overdue} Due)</span>
            </button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchTabLeads();
              fetchCounts();
            }}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
        <button
          onClick={() => setActiveTab('today')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
            activeTab === 'today'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>Today</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === 'today' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {counts.today}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('overdue')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
            activeTab === 'overdue'
              ? 'bg-rose-700 text-white shadow-sm'
              : 'bg-white text-rose-700 border border-rose-200 hover:bg-rose-50'
          }`}
        >
          <span>Overdue</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === 'overdue' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-800'
            }`}
          >
            {counts.overdue}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('upcoming')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
            activeTab === 'upcoming'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>Upcoming</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === 'upcoming' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {counts.upcoming}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('unscheduled')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
            activeTab === 'unscheduled'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>Unscheduled</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === 'unscheduled' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {counts.unscheduled}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('stale')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
            activeTab === 'stale'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50'
          }`}
        >
          <span>⚡ Stale (14d+ Cold)</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === 'stale' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {counts.stale}
          </span>
        </button>
      </div>

      {/* Leads List */}
      <Card>
        {loading ? (
          <div className="py-16 text-center">
            <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading follow-ups from MongoDB...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-800">No follow-ups in this queue</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {activeTab === 'today'
                ? 'All set for today! No pending scheduled follow-ups.'
                : activeTab === 'overdue'
                ? 'Great job! Zero overdue prospect follow-ups.'
                : 'No leads currently match this filter criteria.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {leads.map((lead) => {
              const displayPhone = getDisplayPhoneNumber(lead.phone);
              const waClean = formatNigerianWhatsAppNumber(lead.phone);

              return (
                <div
                  key={lead._id}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-base">{lead.businessName}</h4>
                        <Badge variant="blue">{lead.status}</Badge>
                        <Badge
                          variant={
                            lead.recommendedPackage === 'Growth Store'
                              ? 'purple'
                              : lead.recommendedPackage === 'Business Store'
                              ? 'orange'
                              : 'blue'
                          }
                        >
                          {lead.recommendedPackage}
                        </Badge>
                        {lead.demoViewsCount && lead.demoViewsCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center gap-1 shadow-xs animate-pulse">
                            🔥 Opened Demo ({lead.demoViewsCount}x)
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-slate-500 mt-0.5 flex-wrap">
                        <span>{lead.industry} • {lead.city}, Nigeria</span>
                        <span>•</span>
                        <span className="font-mono text-slate-700 font-medium flex items-center gap-1">
                          <Phone className="w-3 h-3 text-emerald-600" /> {displayPhone}
                        </span>
                        <span>•</span>
                        <span>Score: {lead.qualification?.score || 0} pts</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {lead.nextFollowUpDate && (
                        <div className="text-right text-xs">
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Scheduled Date</span>
                          <span
                            className={`font-semibold ${
                              new Date(lead.nextFollowUpDate) < new Date()
                                ? 'text-red-600'
                                : 'text-slate-800'
                            }`}
                          >
                            {new Date(lead.nextFollowUpDate).toLocaleDateString('en-NG', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Notes / Last activity snippet */}
                  {lead.notes && (
                    <div className="bg-slate-50 rounded-lg p-2.5 text-xs text-slate-700 border border-slate-200/60 font-mono whitespace-pre-line line-clamp-2">
                      {lead.notes}
                    </div>
                  )}

                  {/* Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-slate-500 font-semibold mr-1">Quick Reschedule:</span>
                      <button
                        onClick={() => handleQuickReschedule(lead, 1)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                      >
                        +1 Day
                      </button>
                      <button
                        onClick={() => handleQuickReschedule(lead, 3)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                      >
                        +3 Days
                      </button>
                      <button
                        onClick={() => handleQuickReschedule(lead, 7)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                      >
                        +1 Week
                      </button>
                      <button
                        onClick={() => openNoteModal(lead)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors flex items-center gap-1"
                      >
                        <Calendar className="w-3 h-3 text-slate-500" />
                        Custom Date
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openNoteModal(lead)}
                        icon={<Edit3 className="w-3 h-3" />}
                      >
                        Log Note
                      </Button>

                      {waClean && (
                        <button
                          type="button"
                          onClick={() => setBumpLead(lead)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 shadow-xs transition-colors"
                          title="Open 1-Click Follow-Up Dispatcher"
                        >
                          <MessageSquare className="w-3.5 h-3.5 fill-white" />
                          <span>Send Follow-Up Bump</span>
                        </button>
                      )}

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/outreach?leadId=${lead._id}`)}
                        icon={<Send className="w-3 h-3" />}
                      >
                        Outreach Studio
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Note & Custom Reschedule Modal */}
      {isNoteModalOpen && selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Log Follow-up & Activity</h3>
                <p className="text-xs text-slate-500">{selectedLead.businessName}</p>
              </div>
              <button
                onClick={() => setIsNoteModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Activity / Conversation Summary
                </label>
                <textarea
                  required
                  rows={4}
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="e.g. Sent sample boutique demo. Lead asked about Paystack setup and delivery fees. Promised to confirm on Friday."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Next Follow-up Date (Optional)
                </label>
                <input
                  type="date"
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2 text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setIsNoteModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submittingNote}>
                  {submittingNote ? 'Saving...' : 'Save Activity Note'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1-Click Follow-Up Bump Modal */}
      <FollowUpBumpModal
        isOpen={Boolean(bumpLead)}
        lead={bumpLead}
        onClose={() => setBumpLead(null)}
        onFollowUpComplete={() => {
          fetchTabLeads();
          fetchCounts();
        }}
      />

      {/* Rapid-Fire Sprint Drawer for Today's Follow-ups */}
      <WhatsAppQueueDrawer
        isOpen={isSprintQueueOpen}
        onClose={() => setIsSprintQueueOpen(false)}
        leads={sprintLeads}
        onLeadUpdated={() => {
          fetchTabLeads();
          fetchCounts();
        }}
      />
    </div>
  );
};
