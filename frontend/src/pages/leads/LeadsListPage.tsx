import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import {
  Users,
  Search,
  Filter,
  Plus,
  Download,
  Trash2,
  Phone,
  Mail,
  Send,
  ExternalLink,
  RefreshCw,
  X,
  Sparkles,
  LayoutList,
  Kanban,
  UploadCloud,
  Eye,
  Zap,
  Instagram,
  MessageSquare,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getLeads,
  createLead,
  updateLeadStatus,
  deleteLead,
} from '../../services/leadService';
import { Lead } from '../../types';
import { LeadDetailDrawer } from '../../components/leads/LeadDetailDrawer';
import { CsvImportModal } from '../../components/leads/CsvImportModal';
import { LeadKanbanBoard } from '../../components/leads/LeadKanbanBoard';
import { WhatsAppQueueDrawer } from '../../components/outreach/WhatsAppQueueDrawer';
import { FollowUpBumpModal } from '../../components/followups/FollowUpBumpModal';
import { formatNigerianWhatsAppNumber, getDisplayPhoneNumber } from '../../utils/phoneUtils';
import { TARGET_LOCATION_GROUPS } from '../../config/nigerianLocations';

export const LeadsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status') || 'All';
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  // Drawer & Modals State
  const [selectedLeadForDrawer, setSelectedLeadForDrawer] = useState<Lead | null>(null);
  const [bumpLead, setBumpLead] = useState<Lead | null>(null);
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // WhatsApp Queue Mode State
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [isQueueDrawerOpen, setIsQueueDrawerOpen] = useState(false);
  const [queueLeads, setQueueLeads] = useState<Lead[]>([]);
  const [formData, setFormData] = useState({
    businessName: '',
    industry: 'Fashion and clothing businesses',
    city: 'Lagos',
    state: 'Lagos',
    phone: '',
    email: '',
    instagramUrl: '',
    hasWebsite: false,
    websiteUrl: '',
    catalogSizeEstimate: 'medium',
  });

  const pipelineStatuses = [
    'New',
    'Researching',
    'Qualified',
    'Contacted',
    'Replied',
    'Interested',
    'Meeting Scheduled',
    'Proposal Sent',
    'Won',
    'Lost',
  ];

  const filterTabs = ['All', 'WhatsApp Follow Up', ...pipelineStatuses];

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchLeads = async (searchOverride?: string) => {
    try {
      setLoading(true);
      const term = searchOverride !== undefined ? searchOverride.trim() : debouncedSearch;
      const isWhatsAppFollowUp = statusFilter === 'WhatsApp Follow Up';
      const res = await getLeads({
        ...(term ? { search: term } : {}),
        ...(isWhatsAppFollowUp
          ? { followUpFilter: 'whatsapp_followup', sortBy: 'lastContactedDate', sortOrder: 'desc' }
          : { status: statusFilter }),
        page,
        limit: 15,
      });
      setLeads(res.data);
      setTotalPages(res.pagination.totalPages);
      setTotalLeads(res.pagination.total);
    } catch (err: any) {
      toast.error('Failed to load leads from database');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [statusFilter, page, debouncedSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setPage(1);
    setDebouncedSearch(trimmed);
    fetchLeads(trimmed);
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllOnPage = () => {
    const pageIds = leads.map((l) => l._id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedLeadIds.includes(id));
    if (allSelected) {
      setSelectedLeadIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedLeadIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleStartQueue = async (mode: 'selected' | 'uncontacted' = 'selected') => {
    let targetLeads: Lead[] = [];
    if (mode === 'selected' && selectedLeadIds.length > 0) {
      targetLeads = leads.filter((l) => selectedLeadIds.includes(l._id));
    } else {
      // Find uncontacted leads on page first
      targetLeads = leads.filter(
        (l) =>
          ['New', 'Researching', 'Qualified'].includes(l.status) &&
          Boolean(formatNigerianWhatsAppNumber(l.phone))
      );

      // If none found on current page, fetch uncontacted leads with phone from DB
      if (targetLeads.length === 0) {
        try {
          const res = await getLeads({
            status: 'Uncontacted',
            hasPhone: 'true',
            limit: 30,
          });
          targetLeads = res.data;
        } catch {
          // ignore
        }
      }
    }

    if (targetLeads.length === 0) {
      toast.info('No uncontacted leads with valid phone numbers found for WhatsApp Queue.');
      return;
    }

    setQueueLeads(targetLeads);
    setIsQueueDrawerOpen(true);
  };

  const handleStatusChange = async (leadId: string, newStatus: string) => {
    try {
      const updated = await updateLeadStatus(leadId, newStatus);
      toast.success(`Pipeline status updated to ${newStatus}`);
      setLeads((prev) => prev.map((l) => (l._id === leadId ? updated : l)));
    } catch (err) {
      toast.error('Failed to update lead status');
    }
  };

  const handleDirectWhatsAppClick = async (lead: Lead) => {
    if (['New', 'Researching', 'Qualified'].includes(lead.status)) {
      try {
        const updated = await updateLeadStatus(
          lead._id,
          'Contacted',
          'Messaged via WhatsApp from Leads list'
        );
        setLeads((prev) => prev.map((l) => (l._id === lead._id ? updated : l)));
        toast.success(`Opened WhatsApp & marked "${lead.businessName}" as Contacted (48h follow-up set)`);
      } catch {
        // non-blocking so WhatsApp link always works
      }
    }
  };

  const handleDelete = async (leadId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await deleteLead(leadId);
      toast.success('Lead deleted');
      setLeads((prev) => prev.filter((l) => l._id !== leadId));
      setTotalLeads((c) => Math.max(0, c - 1));
    } catch (err) {
      toast.error('Failed to delete lead');
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.businessName.trim()) {
      toast.error('Business Name is required');
      return;
    }

    try {
      setSubmitting(true);
      await createLead(formData as any);
      toast.success('Lead created and qualified successfully!');
      setIsModalOpen(false);
      setFormData({
        businessName: '',
        industry: 'Fashion and clothing businesses',
        city: 'Lagos',
        state: 'Lagos',
        phone: '',
        email: '',
        instagramUrl: '',
        hasWebsite: false,
        websiteUrl: '',
        catalogSizeEstimate: 'medium',
      });
      fetchLeads();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create lead');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (leads.length === 0) {
      toast.info('No leads available to export');
      return;
    }

    const headers = ['Business Name', 'Industry', 'City', 'Phone', 'Email', 'Demo Views', 'Score', 'Recommended Package', 'Status'];
    const rows = leads.map((l) => [
      `"${l.businessName.replace(/"/g, '""')}"`,
      `"${l.industry}"`,
      `"${l.city}"`,
      `"${l.phone || ''}"`,
      `"${l.email || ''}"`,
      l.demoViewsCount || 0,
      l.qualification?.score || 0,
      `"${l.recommendedPackage}"`,
      `"${l.status}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Veltrix_Leads_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Leads CSV exported successfully');
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200">
        <div className="flex items-center justify-between sm:block">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Leads</h1>
            <p className="text-xs text-slate-500">{totalLeads} total prospects</p>
          </div>
          {/* Mobile direct Add Lead button */}
          <div className="sm:hidden">
            <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
              Add Lead
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* View Toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 transition-all ${
                viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Pipeline</span>
            </button>
          </div>

          <button
            onClick={() => handleStartQueue(selectedLeadIds.length > 0 ? 'selected' : 'uncontacted')}
            className="flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all"
            title="Start Rapid-Fire WhatsApp Outreach Queue"
          >
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span>Start Queue Mode {selectedLeadIds.length > 0 ? `(${selectedLeadIds.length})` : ''}</span>
          </button>

          <Button variant="outline" size="sm" onClick={() => fetchLeads()} icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}>
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsCsvModalOpen(true)} icon={<UploadCloud className="w-3.5 h-3.5 text-emerald-600" />}>
            <span className="hidden sm:inline">Import CSV</span>
          </Button>
          <div className="hidden sm:block">
            <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
              Add Lead
            </Button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <form onSubmit={handleSearch} className="w-full md:w-96 flex gap-2">
            <Input
              placeholder={
                statusFilter === 'WhatsApp Follow Up'
                  ? 'Search messaged WhatsApp contacts...'
                  : 'Search by business name, city, phone...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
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
                  fetchLeads('');
                }}
              >
                Clear
              </Button>
            )}
          </form>

          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Tab:
            </span>
            <div className="flex items-center gap-1.5 flex-nowrap">
              {filterTabs.map((status) => (
                <button
                  key={status}
                  onClick={() => {
                    setStatusFilter(status);
                    setPage(1);
                    setSearchParams(status === 'All' ? {} : { status }, { replace: true });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors shrink-0 flex items-center gap-1 ${
                    statusFilter === status
                      ? status === 'WhatsApp Follow Up'
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'bg-slate-900 text-white shadow-sm'
                      : status === 'WhatsApp Follow Up'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {status === 'WhatsApp Follow Up' && <MessageSquare className="w-3 h-3" />}
                  <span>{status}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Leads Table Container */}
      <Card>
        {loading ? (
          <div className="py-16 text-center">
            <RefreshCw className="w-8 h-8 text-slate-400 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Loading prospects from MongoDB Atlas...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-800">No leads in database</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No matching leads found. Use Business Discovery to find businesses or click "Add Lead" to register one manually.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setIsModalOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
                Create First Lead
              </Button>
            </div>
          </div>
        ) : viewMode === 'kanban' ? (
          <LeadKanbanBoard
            leads={leads}
            onSelectLead={(l) => setSelectedLeadForDrawer(l)}
            onStatusChange={handleStatusChange}
          />
        ) : (
          <div>
            {/* 1. Mobile Cards View (< md) */}
            <div className="space-y-3 block md:hidden">
              {/* Select All Bar on Mobile */}
              <div className="flex items-center justify-between px-1 py-1 text-xs text-slate-600 border-b border-slate-100">
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && leads.every((l) => selectedLeadIds.includes(l._id))}
                    onChange={toggleSelectAllOnPage}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                  <span>Select all on page ({leads.length})</span>
                </label>
                {selectedLeadIds.length > 0 && (
                  <span className="font-bold text-emerald-600">{selectedLeadIds.length} selected</span>
                )}
              </div>

              {leads.map((lead) => {
                const isSelected = selectedLeadIds.includes(lead._id);
                const score = lead.qualification?.score || 0;
                const waCleanPhone = formatNigerianWhatsAppNumber(lead.phone);
                const waUrl = waCleanPhone ? `https://wa.me/${waCleanPhone}` : null;
                const displayPhone = getDisplayPhoneNumber(lead.phone);
                const isAlreadyMessaged = ['Contacted', 'Replied', 'Interested', 'Meeting Scheduled', 'Proposal Sent'].includes(lead.status) || Boolean(lead.lastContactedDate);

                return (
                  <div
                    key={lead._id}
                    className={`p-3.5 rounded-xl border transition-all bg-white ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/30 ring-1 ring-emerald-500 shadow-xs'
                        : 'border-slate-200 shadow-2xs hover:border-slate-300'
                    }`}
                  >
                    {/* Top Row: Checkbox, Name, Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectLead(lead._id)}
                          className="mt-1 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0" onClick={() => setSelectedLeadForDrawer(lead)}>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-slate-900 text-sm truncate hover:text-brand-orange cursor-pointer">
                              {lead.businessName}
                            </h3>
                            {lead.demoViewsCount && lead.demoViewsCount > 0 ? (
                              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white inline-flex items-center gap-0.5 animate-pulse">
                                🔥 ({lead.demoViewsCount}x)
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {lead.industry} • <span className="font-medium text-slate-700">{lead.city}</span>
                          </p>
                          {lead.phone && (
                            <p className="text-[11px] font-mono text-slate-700 mt-0.5">
                              {displayPhone}
                            </p>
                          )}
                          {(lead.lastContactedDate || lead.nextFollowUpDate) && (
                            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 shrink-0" />
                              {lead.lastContactedDate
                                ? `Messaged ${new Date(lead.lastContactedDate).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })}`
                                : ''}
                              {lead.lastContactedDate && lead.nextFollowUpDate ? ' • ' : ''}
                              {lead.nextFollowUpDate
                                ? `Follow-up ${new Date(lead.nextFollowUpDate).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })}`
                                : ''}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Status Dropdown */}
                      <select
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-800 shrink-0"
                      >
                        {pipelineStatuses.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Middle Info: Score & Package */}
                    <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 font-medium">Readiness:</span>
                        <span
                          className={`px-1.5 py-0.2 rounded font-extrabold text-[11px] ${
                            score >= 70
                              ? 'bg-emerald-100 text-emerald-800'
                              : score >= 45
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {score}/100
                        </span>
                      </div>

                      <div className="truncate">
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
                      </div>
                    </div>

                    {/* Action Row: 1-Tap WhatsApp, Follow-Up, IG, Details, Delete */}
                    <div className="flex items-center gap-1.5 mt-3 pt-2.5 border-t border-slate-100 flex-wrap">
                      {waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => handleDirectWhatsAppClick(lead)}
                          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-98 transition-all"
                        >
                          <Phone className="w-3.5 h-3.5 fill-white" />
                          <span>{isAlreadyMessaged ? 'WA Chat' : 'WhatsApp'}</span>
                        </a>
                      ) : (
                        <button
                          disabled
                          className="flex-1 py-2 px-3 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold flex items-center justify-center gap-1 cursor-not-allowed"
                        >
                          <span>No Phone</span>
                        </button>
                      )}

                      {isAlreadyMessaged && (waUrl || lead.instagramUrl) && (
                        <button
                          type="button"
                          onClick={() => setBumpLead(lead)}
                          className="py-2 px-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                          title="Send WhatsApp Follow-Up Bump"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Follow Up</span>
                        </button>
                      )}

                      {lead.instagramUrl && (
                        <a
                          href={lead.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="py-2 px-2.5 rounded-xl border border-pink-200 bg-pink-50 text-pink-700 hover:bg-pink-100 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                          title="Instagram Profile"
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          <span className="text-[11px]">IG</span>
                        </a>
                      )}

                      <button
                        onClick={() => setSelectedLeadForDrawer(lead)}
                        className="py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-colors"
                      >
                        Details
                      </button>

                      <button
                        onClick={() => handleDelete(lead._id, lead.businessName)}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors rounded-xl hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2. Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-3 w-8">
                      <input
                        type="checkbox"
                        checked={leads.length > 0 && leads.every((l) => selectedLeadIds.includes(l._id))}
                        onChange={toggleSelectAllOnPage}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        title="Select all on page"
                      />
                    </th>
                    <th className="py-3 px-4 font-semibold">Business</th>
                    <th className="py-3 px-3 font-semibold">Location</th>
                    <th className="py-3 px-3 font-semibold">Readiness Score</th>
                    <th className="py-3 px-3 font-semibold">Recommended Package</th>
                    <th className="py-3 px-3 font-semibold">Contact Channels</th>
                    <th className="py-3 px-3 font-semibold">Pipeline Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map((lead) => {
                    const isSelected = selectedLeadIds.includes(lead._id);
                    const score = lead.qualification?.score || 0;
                    const waCleanPhone = formatNigerianWhatsAppNumber(lead.phone);
                    const waUrl = waCleanPhone ? `https://wa.me/${waCleanPhone}` : null;

                    return (
                      <tr
                        key={lead._id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-emerald-50/50' : ''
                        }`}
                      >
                        <td className="py-3.5 px-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectLead(lead._id)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <div
                              onClick={() => setSelectedLeadForDrawer(lead)}
                              className="font-semibold text-slate-900 text-sm hover:text-brand-orange cursor-pointer transition-colors"
                            >
                              {lead.businessName}
                            </div>
                            {lead.demoViewsCount && lead.demoViewsCount > 0 ? (
                              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white inline-flex items-center gap-0.5 shadow-2xs animate-pulse">
                                🔥 Viewed Demo ({lead.demoViewsCount}x)
                              </span>
                            ) : null}
                          </div>
                          <div className="text-[11px] text-slate-500">{lead.industry}</div>
                          {lead.instagramUrl && (
                            <a
                              href={lead.instagramUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-blue-600 hover:underline inline-flex items-center gap-0.5 mt-0.5"
                            >
                              Instagram Profile <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="font-medium text-slate-800">{lead.city}</span>
                          <div className="text-[10px] text-slate-400">Nigeria</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded font-bold text-xs ${
                                score >= 70
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : score >= 45
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {score}/100
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {lead.qualification?.priority || 'Standard'} Priority
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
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
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="space-y-1">
                            {lead.phone && (
                              <div className="flex items-center gap-1.5 text-slate-700">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <span>{lead.phone}</span>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => handleDirectWhatsAppClick(lead)}
                                    className="text-[10px] text-emerald-600 hover:underline font-semibold"
                                  >
                                    (WhatsApp)
                                  </a>
                                )}
                              </div>
                            )}
                            {lead.email && (
                              <div className="flex items-center gap-1.5 text-slate-600">
                                <Mail className="w-3 h-3 text-slate-400" />
                                <span className="truncate max-w-[140px]">{lead.email}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <select
                            value={lead.status}
                            onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                          >
                            {pipelineStatuses.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                          {lead.lastContactedDate && (
                            <div className="text-[10px] text-emerald-700 mt-1 font-medium">
                              Sent {new Date(lead.lastContactedDate).toLocaleDateString('en-NG', { month: 'short', day: 'numeric' })}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedLeadForDrawer(lead)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors"
                              title="View Full Profile & Notes"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {(['Contacted', 'Replied', 'Interested', 'Meeting Scheduled', 'Proposal Sent'].includes(lead.status) ||
                              Boolean(lead.lastContactedDate)) &&
                              (waUrl || lead.instagramUrl) && (
                                <button
                                  type="button"
                                  onClick={() => setBumpLead(lead)}
                                  className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-bold flex items-center gap-1 transition-colors"
                                  title="Send Follow-Up Bump"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Follow Up</span>
                                </button>
                              )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/outreach?leadId=${lead._id}`)}
                              icon={<Send className="w-3 h-3" />}
                            >
                              Pitch
                            </Button>
                            <button
                              onClick={() => handleDelete(lead._id, lead.businessName)}
                              className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded hover:bg-red-50"
                              title="Delete Lead"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 mt-4">
                <p className="text-xs text-slate-500">
                  Page <span className="font-semibold">{page}</span> of <span className="font-semibold">{totalPages}</span>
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

      {/* Add Lead Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Add Prospective Lead</h3>
                <p className="text-xs text-slate-500">Auto-scores e-commerce readiness upon submission</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name *</label>
                <Input
                  required
                  placeholder="e.g. Lagos Glamour Boutique"
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Industry</label>
                  <select
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:ring-1 focus:ring-slate-900"
                  >
                    <option value="Fashion and clothing businesses">Fashion & Apparel</option>
                    <option value="Perfume sellers">Perfume & Fragrance</option>
                    <option value="Cosmetics and beauty businesses">Cosmetics & Beauty</option>
                    <option value="Shoe and bag retailers">Shoe & Bag Retail</option>
                    <option value="Phone and gadget sellers">Phones & Gadgets</option>
                    <option value="Jewellery and accessories businesses">Jewellery & Accessories</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City / State</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:ring-1 focus:ring-slate-900"
                  >
                    {TARGET_LOCATION_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.options.map((opt) => (
                          <option key={`${group.label}-${opt.value}`} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
                  <Input
                    placeholder="+234..."
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                  <Input
                    type="email"
                    placeholder="contact@business.ng"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Instagram URL</label>
                <Input
                  placeholder="https://instagram.com/handle"
                  value={formData.instagramUrl}
                  onChange={(e) => setFormData({ ...formData, instagramUrl: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Catalog Size</label>
                  <select
                    value={formData.catalogSizeEstimate}
                    onChange={(e) => setFormData({ ...formData, catalogSizeEstimate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="small">Small (1 - 15 items)</option>
                    <option value="medium">Medium (16 - 50 items)</option>
                    <option value="large">Large (50+ items)</option>
                  </select>
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasWebsite}
                      onChange={(e) => setFormData({ ...formData, hasWebsite: e.target.checked })}
                      className="rounded text-slate-900"
                    />
                    <span>Already has website?</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={submitting} icon={<Sparkles className="w-3.5 h-3.5" />}>
                  {submitting ? 'Qualifying...' : 'Save & Qualify Lead'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lead Detail & History Drawer */}
      <LeadDetailDrawer
        lead={selectedLeadForDrawer}
        isOpen={Boolean(selectedLeadForDrawer)}
        onClose={() => setSelectedLeadForDrawer(null)}
        onLeadUpdated={(updated) => {
          if (updated) {
            setSelectedLeadForDrawer(updated);
            setLeads((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
          }
          fetchLeads();
        }}
      />

      {/* Direct Follow-Up Bump Modal */}
      <FollowUpBumpModal
        isOpen={Boolean(bumpLead)}
        lead={bumpLead}
        onClose={() => setBumpLead(null)}
        onFollowUpComplete={(updated) => {
          if (updated) {
            setLeads((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
          }
          fetchLeads();
        }}
      />

      {/* CSV Batch Import Modal */}
      <CsvImportModal
        isOpen={isCsvModalOpen}
        onClose={() => setIsCsvModalOpen(false)}
        onImportComplete={() => fetchLeads()}
      />

      {/* Floating Batch Outreach Queue Bar */}
      {selectedLeadIds.length > 0 && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-4 sm:px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 sm:gap-4 animate-in fade-in slide-in-from-bottom-3 duration-200 max-w-[92vw]">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-xs font-bold flex items-center justify-center border border-emerald-500/30">
              {selectedLeadIds.length}
            </span>
            <span className="text-xs font-semibold text-slate-200">
              {selectedLeadIds.length} {selectedLeadIds.length === 1 ? 'lead' : 'leads'} selected
            </span>
          </div>

          <div className="h-4 w-px bg-slate-700" />

          <button
            onClick={() => handleStartQueue('selected')}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-md shadow-emerald-600/30 flex items-center gap-1.5 transition-all"
          >
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span>Launch WhatsApp Queue</span>
          </button>

          <button
            onClick={() => setSelectedLeadIds([])}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Deselect
          </button>
        </div>
      )}

      {/* WhatsApp Queue Drawer */}
      <WhatsAppQueueDrawer
        isOpen={isQueueDrawerOpen}
        onClose={() => setIsQueueDrawerOpen(false)}
        leads={queueLeads}
        onLeadUpdated={(leadId, newStatus) => {
          setLeads((prev) =>
            prev.map((l) => (l._id === leadId ? { ...l, status: newStatus as any } : l))
          );
        }}
      />
    </div>
  );
};
