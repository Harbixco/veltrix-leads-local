import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import {
  Calendar,
  Clock,
  Phone,
  MessageSquare,
  Send,
  RefreshCw,
  Edit3,
  X,
  Zap,
  CheckCircle2,
  Eye,
  Mail,
  Instagram,
  Search,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { getLeads, updateLeadStatus, addLeadNote } from '../../services/leadService';
import { Lead } from '../../types';
import { FollowUpBumpModal } from '../../components/followups/FollowUpBumpModal';
import { WhatsAppQueueDrawer } from '../../components/outreach/WhatsAppQueueDrawer';
import { LeadDetailDrawer } from '../../components/leads/LeadDetailDrawer';
import { formatNigerianWhatsAppNumber, getDisplayPhoneNumber } from '../../utils/phoneUtils';
import { cleanInstagramHandle } from '../../utils/instagramUtils';

type FollowUpTab = 'today' | 'overdue' | 'whatsapp' | 'upcoming' | 'unscheduled' | 'stale';

interface FollowUpsPageProps {
  defaultTab?: FollowUpTab;
}

const VALID_TABS: FollowUpTab[] = ['today', 'overdue', 'whatsapp', 'upcoming', 'unscheduled', 'stale'];

const normalizeTabParam = (param: string | null): FollowUpTab | null => {
  if (!param) return null;
  if (param === 'contacted' || param === 'whatsapp_followup') return 'whatsapp';
  return VALID_TABS.includes(param as FollowUpTab) ? (param as FollowUpTab) : null;
};

export const FollowUpsPage: React.FC<FollowUpsPageProps> = ({ defaultTab }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = normalizeTabParam(searchParams.get('tab')) || defaultTab || 'today';

  const [activeTab, setActiveTab] = useState<FollowUpTab>(initialTab);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [counts, setCounts] = useState({
    today: 0,
    overdue: 0,
    whatsapp: 0,
    upcoming: 0,
    unscheduled: 0,
    stale: 0,
  });

  // Detail Drawer, Bump & Sprint Modals
  const [detailLead, setDetailLead] = useState<Lead | null>(null);
  const [bumpLead, setBumpLead] = useState<Lead | null>(null);
  const [isSprintQueueOpen, setIsSprintQueueOpen] = useState(false);
  const [sprintLeads, setSprintLeads] = useState<Lead[]>([]);

  // Note & Reschedule Modal
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  // Sync tab when URL or route changes
  useEffect(() => {
    const paramTab = normalizeTabParam(searchParams.get('tab'));
    const nextTab = paramTab || defaultTab || (location.pathname === '/whatsapp-follow-up' ? 'whatsapp' : null);
    if (nextTab && nextTab !== activeTab) {
      setActiveTab(nextTab);
      setPage(1);
    }
  }, [searchParams, defaultTab, location.pathname]);

  // Debounce live search inside the active tab
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectTab = (tab: FollowUpTab) => {
    setActiveTab(tab);
    setPage(1);
    if (tab === 'whatsapp' && location.pathname === '/whatsapp-follow-up') {
      return;
    }
    if (location.pathname === '/whatsapp-follow-up') {
      navigate(`/follow-ups?tab=${tab}`);
      return;
    }
    setSearchParams({ tab }, { replace: true });
  };

  const fetchTabLeads = useCallback(
    async (searchOverride?: string) => {
      try {
        setLoading(true);
        const term = searchOverride !== undefined ? searchOverride.trim() : debouncedSearch;
        const apiFilter = activeTab === 'whatsapp' ? 'whatsapp_followup' : activeTab;
        const res = await getLeads({
          followUpFilter: apiFilter,
          page,
          limit: 30,
          ...(term ? { search: term } : {}),
          ...(activeTab === 'whatsapp' ? { sortBy: 'lastContactedDate', sortOrder: 'desc' } : {}),
        });
        setLeads(res.data);
        setTotalPages(res.pagination.totalPages);
        setTotalItems(res.pagination.total);
      } catch {
        toast.error('Failed to load follow-ups');
      } finally {
        setLoading(false);
      }
    },
    [activeTab, page, debouncedSearch]
  );

  const fetchCounts = useCallback(async () => {
    try {
      const [todayRes, overdueRes, whatsappRes, upcomingRes, unscheduledRes, staleRes] =
        await Promise.all([
          getLeads({ followUpFilter: 'today', limit: 1 }),
          getLeads({ followUpFilter: 'overdue', limit: 1 }),
          getLeads({ followUpFilter: 'whatsapp_followup', limit: 1 }),
          getLeads({ followUpFilter: 'upcoming', limit: 1 }),
          getLeads({ followUpFilter: 'unscheduled', limit: 1 }),
          getLeads({ followUpFilter: 'stale', limit: 1 }),
        ]);
      setCounts({
        today: todayRes.pagination.total,
        overdue: overdueRes.pagination.total,
        whatsapp: whatsappRes.pagination.total,
        upcoming: upcomingRes.pagination.total,
        unscheduled: unscheduledRes.pagination.total,
        stale: staleRes.pagination.total,
      });
    } catch (err) {
      console.error('Failed to fetch follow-up counts:', err);
    }
  }, []);

  useEffect(() => {
    fetchTabLeads();
  }, [fetchTabLeads]);

  useEffect(() => {
    fetchCounts();
  }, [activeTab, fetchCounts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setPage(1);
    setDebouncedSearch(trimmed);
    fetchTabLeads(trimmed);
  };

  const handleStartFollowUpSprint = async (mode: 'due' | 'current' = 'due') => {
    try {
      setLoading(true);
      let candidateLeads: Lead[] = [];

      if (mode === 'current') {
        candidateLeads = leads;
      } else {
        const [todayRes, overdueRes] = await Promise.all([
          getLeads({ followUpFilter: 'today', limit: 50 }),
          getLeads({ followUpFilter: 'overdue', limit: 50 }),
        ]);
        const combined = [...overdueRes.data, ...todayRes.data];
        const uniqueMap = new Map<string, Lead>();
        combined.forEach((l) => uniqueMap.set(l._id, l));
        candidateLeads = Array.from(uniqueMap.values());
      }

      const withPhone = candidateLeads.filter((l) => Boolean(formatNigerianWhatsAppNumber(l.phone)));

      if (withPhone.length === 0) {
        toast.info('No contacts with valid Nigerian WhatsApp numbers found in this list.');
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
    } catch {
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
    } catch {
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

  const statusOptions = [
    'Contacted',
    'Replied',
    'Interested',
    'Meeting Scheduled',
    'Proposal Sent',
    'Won',
    'Lost',
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            {activeTab === 'whatsapp' ? 'WhatsApp Follow Up' : 'Follow-ups'}
          </h1>
          <p className="text-xs text-slate-500">
            {activeTab === 'whatsapp'
              ? `${totalItems} WhatsApp contact${totalItems === 1 ? '' : 's'} you already messaged`
              : 'Review WhatsApp & outreach contacts, view details, and send follow-ups'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(counts.today > 0 || counts.overdue > 0) && (
            <button
              onClick={() => handleStartFollowUpSprint('due')}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
              title="Launch Rapid-Fire Follow-Up Queue"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>Start Follow-Up Sprint ({counts.today + counts.overdue} Due)</span>
            </button>
          )}

          {activeTab === 'whatsapp' && counts.today + counts.overdue === 0 && leads.length > 0 && (
            <button
              onClick={() => handleStartFollowUpSprint('current')}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
              title="Message contacted leads in WhatsApp Queue"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>Follow-Up Queue ({leads.length})</span>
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
          onClick={() => handleSelectTab('today')}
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
          onClick={() => handleSelectTab('overdue')}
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
          onClick={() => handleSelectTab('whatsapp')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
            activeTab === 'whatsapp'
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>WhatsApp Follow Up</span>
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
              activeTab === 'whatsapp' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {counts.whatsapp}
          </span>
        </button>

        <button
          onClick={() => handleSelectTab('upcoming')}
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
          onClick={() => handleSelectTab('unscheduled')}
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
          onClick={() => handleSelectTab('stale')}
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

      {/* Quick Search within active tab */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="flex-1 max-w-md relative">
          <Input
            placeholder={
              activeTab === 'whatsapp'
                ? 'Search WhatsApp contacts you messaged (name, phone, city)...'
                : 'Search contacts by name, phone, city, or note...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
        <Button type="submit" variant="secondary" size="md">
          Search
        </Button>
        {searchQuery && (
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => {
              setSearchQuery('');
              setPage(1);
              setDebouncedSearch('');
              fetchTabLeads('');
            }}
          >
            Clear
          </Button>
        )}
      </form>

      {/* Leads List */}
      <Card>
        {loading ? (
          <div className="py-16 text-center">
            <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading contacts from MongoDB...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-800">
              {activeTab === 'whatsapp'
                ? debouncedSearch
                  ? `No WhatsApp contacts matching "${debouncedSearch}"`
                  : 'No WhatsApp follow-ups yet'
                : 'No follow-ups in this queue'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {activeTab === 'today'
                ? 'All set for today! Newly messaged WhatsApp contacts are auto-scheduled for 48 hours ahead and appear under WhatsApp Follow Up.'
                : activeTab === 'overdue'
                ? 'Great job! Zero overdue prospect follow-ups.'
                : activeTab === 'whatsapp'
                ? debouncedSearch
                  ? 'Try searching by business name, Nigerian phone number (e.g. 0803 or +234), city, or note.'
                  : 'Any WhatsApp contact you message will automatically appear here with their full details.'
                : 'No leads currently match this filter criteria.'}
            </p>
            {activeTab !== 'whatsapp' && counts.whatsapp > 0 && (
              <div className="pt-1">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleSelectTab('whatsapp')}
                  icon={<MessageSquare className="w-3.5 h-3.5" />}
                >
                  WhatsApp Follow Up ({counts.whatsapp})
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {leads.map((lead) => {
              const displayPhone = getDisplayPhoneNumber(lead.phone);
              const waClean = formatNigerianWhatsAppNumber(lead.phone);
              const waUrl = waClean ? `https://wa.me/${waClean}` : null;
              const igHandle = lead.instagramUrl ? cleanInstagramHandle(lead.instagramUrl) : '';
              const latestActivity =
                lead.activityHistory && lead.activityHistory.length > 0
                  ? lead.activityHistory[lead.activityHistory.length - 1]
                  : null;

              return (
                <div
                  key={lead._id}
                  className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 border-b border-slate-100 pb-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setDetailLead(lead)}
                          className="font-bold text-slate-900 text-base hover:text-brand-orange text-left transition-colors"
                          title="Open full contact details"
                        >
                          {lead.businessName}
                        </button>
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

                      <div className="flex items-center gap-2.5 text-xs text-slate-500 mt-1 flex-wrap">
                        <span>
                          {lead.industry} • <strong className="text-slate-700">{lead.city}</strong>
                        </span>
                        <span>•</span>
                        <span className="font-mono text-slate-800 font-semibold flex items-center gap-1">
                          <Phone className="w-3 h-3 text-emerald-600" /> {displayPhone}
                        </span>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded hover:bg-emerald-100"
                          >
                            WhatsApp <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                        {lead.instagramUrl && (
                          <a
                            href={lead.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-700 bg-pink-50 border border-pink-200 px-1.5 py-0.5 rounded hover:bg-pink-100"
                          >
                            <Instagram className="w-3 h-3" />
                            <span>{igHandle ? `@${igHandle}` : 'IG'}</span>
                          </a>
                        )}
                        {lead.email && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                            <Mail className="w-3 h-3 text-slate-400" /> {lead.email}
                          </span>
                        )}
                        <span>•</span>
                        <span>Score: {lead.qualification?.score || 0} pts</span>
                      </div>
                    </div>

                    {/* Status + Dates */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-800"
                      >
                        {!statusOptions.includes(lead.status) && (
                          <option value={lead.status}>{lead.status}</option>
                        )}
                        {statusOptions.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-3 text-[11px]">
                        {lead.lastContactedDate && (
                          <div className="text-right">
                            <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                              Last Messaged
                            </span>
                            <span className="font-semibold text-emerald-700 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {new Date(lead.lastContactedDate).toLocaleDateString('en-NG', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                        )}

                        {lead.nextFollowUpDate && (
                          <div className="text-right">
                            <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                              Follow-Up
                            </span>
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
                  </div>

                  {/* Notes / Last activity snippet */}
                  {lead.notes ? (
                    <div className="bg-slate-50 rounded-lg p-2.5 text-xs text-slate-700 border border-slate-200/60 font-mono whitespace-pre-line line-clamp-2">
                      {lead.notes}
                    </div>
                  ) : latestActivity ? (
                    <div className="bg-slate-50 rounded-lg px-2.5 py-2 text-xs text-slate-600 border border-slate-200/60 flex items-center justify-between gap-2">
                      <span className="truncate">
                        <strong className="text-slate-800">{latestActivity.action}</strong>
                        {latestActivity.notes ? ` — ${latestActivity.notes}` : ''}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(latestActivity.timestamp).toLocaleDateString('en-NG')}
                      </span>
                    </div>
                  ) : null}

                  {/* Action Bar */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1 text-xs">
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
                        Custom
                      </button>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailLead(lead)}
                        icon={<Eye className="w-3.5 h-3.5 text-slate-700" />}
                      >
                        Details
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openNoteModal(lead)}
                        icon={<Edit3 className="w-3 h-3" />}
                      >
                        Log Note
                      </Button>

                      {(waClean || lead.instagramUrl) && (
                        <button
                          type="button"
                          onClick={() => setBumpLead(lead)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 shadow-xs transition-colors"
                          title="Open 1-Click Follow-Up Dispatcher"
                        >
                          <MessageSquare className="w-3.5 h-3.5 fill-white" />
                          <span>Follow-Up Bump</span>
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

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-3 mt-2">
                <p className="text-xs text-slate-500">
                  Page <span className="font-semibold">{page}</span> of{' '}
                  <span className="font-semibold">{totalPages}</span> ({totalItems} contacts)
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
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

      {/* Full Lead Detail Drawer */}
      <LeadDetailDrawer
        lead={detailLead}
        isOpen={Boolean(detailLead)}
        onClose={() => setDetailLead(null)}
        onLeadUpdated={(updated) => {
          if (updated) {
            setDetailLead(updated);
            setLeads((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
          }
          fetchTabLeads();
          fetchCounts();
        }}
      />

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
