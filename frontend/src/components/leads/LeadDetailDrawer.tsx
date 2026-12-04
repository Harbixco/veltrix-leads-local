import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import {
  X,
  Send,
  Phone,
  Mail,
  Instagram,
  Globe,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  Edit2,
  Save,
  MessageSquare,
  ExternalLink,
  Copy,
  Check,
  Zap,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { Lead, LeadStatus } from '../../types';
import { addLeadNote, updateLead, updateLeadStatus } from '../../services/leadService';
import { formatNigerianWhatsAppNumber, getDisplayPhoneNumber } from '../../utils/phoneUtils';
import { cleanInstagramHandle, getInstagramDMUrl, generateInstagramDMPitch } from '../../utils/instagramUtils';
import { getBestDemoForLead } from '../../config/demoStores';
import { FollowUpBumpModal } from '../followups/FollowUpBumpModal';

interface LeadDetailDrawerProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onLeadUpdated: (updatedLead?: Lead) => void;
}

const PIPELINE_STATUSES: LeadStatus[] = [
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
  'Unqualified',
  'Do Not Contact',
];

export const LeadDetailDrawer: React.FC<LeadDetailDrawerProps> = ({
  lead,
  isOpen,
  onClose,
  onLeadUpdated,
}) => {
  const navigate = useNavigate();
  const [currentLead, setCurrentLead] = useState<Lead | null>(lead);
  const [activeTab, setActiveTab] = useState<'profile' | 'qualification' | 'activity'>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [isBumpOpen, setIsBumpOpen] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [editForm, setEditForm] = useState({
    businessName: '',
    industry: '',
    city: '',
    phone: '',
    email: '',
    instagramUrl: '',
    websiteUrl: '',
    address: '',
  });

  // Note form state
  const [noteText, setNoteText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    setCurrentLead(lead);
    setIsEditing(false);
    setActiveTab('profile');
  }, [lead?._id, lead]);

  if (!isOpen || !currentLead) return null;

  const score = currentLead.qualification?.score || 0;
  const breakdown = currentLead.qualification?.breakdown || {
    noStorePoints: 0,
    socialPresencePoints: 0,
    cataloguePoints: 0,
    contactAvailablePoints: 0,
  };

  const handleStartEdit = () => {
    setEditForm({
      businessName: currentLead.businessName,
      industry: currentLead.industry,
      city: currentLead.city,
      phone: currentLead.phone || '',
      email: currentLead.email || '',
      instagramUrl: currentLead.instagramUrl || '',
      websiteUrl: currentLead.websiteUrl || '',
      address: currentLead.address || '',
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await updateLead(currentLead._id, editForm);
      setCurrentLead(updated);
      toast.success('Lead updated successfully');
      setIsEditing(false);
      onLeadUpdated(updated);
    } catch {
      toast.error('Failed to update lead');
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      setUpdatingStatus(true);
      const updated = await updateLeadStatus(currentLead._id, newStatus);
      setCurrentLead(updated);
      toast.success(`Status updated to ${newStatus}`);
      onLeadUpdated(updated);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleQuickReschedule = async (daysAhead: number) => {
    try {
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + daysAhead);
      const isoStr = targetDate.toISOString();
      const updated = await addLeadNote(currentLead._id, `Follow-up rescheduled (+${daysAhead} days)`, isoStr);
      setCurrentLead(updated);
      toast.success(`Follow-up set for ${targetDate.toLocaleDateString('en-NG')}`);
      onLeadUpdated(updated);
    } catch {
      toast.error('Failed to reschedule follow-up');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    try {
      setSubmittingNote(true);
      const updated = await addLeadNote(currentLead._id, noteText.trim(), followUpDate || undefined);
      setCurrentLead(updated);
      toast.success('Activity note logged');
      setNoteText('');
      setFollowUpDate('');
      onLeadUpdated(updated);
    } catch {
      toast.error('Failed to save note');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleCopyPhone = () => {
    if (!currentLead.phone) return;
    navigator.clipboard.writeText(currentLead.phone);
    setCopiedPhone(true);
    toast.success('Phone number copied!');
    setTimeout(() => setCopiedPhone(false), 1800);
  };

  const handleWhatsAppOpen = async () => {
    if (['New', 'Researching', 'Qualified'].includes(currentLead.status)) {
      try {
        const updated = await updateLeadStatus(
          currentLead._id,
          'Contacted',
          'Messaged via WhatsApp from Lead Details'
        );
        setCurrentLead(updated);
        onLeadUpdated(updated);
        toast.success(`Marked "${currentLead.businessName}" as Contacted (48h follow-up set)`);
      } catch {
        // non-blocking
      }
    }
  };

  const handleOpenIGDM = async () => {
    const igHandle = cleanInstagramHandle(currentLead.instagramUrl || currentLead.businessName);
    if (!igHandle) {
      toast.error('No Instagram handle found');
      return;
    }
    const bestDemo = getBestDemoForLead(currentLead.industry, currentLead.businessName);
    const igPitch = generateInstagramDMPitch(currentLead, bestDemo.url);
    try {
      await navigator.clipboard.writeText(igPitch);
      toast.success(`📱 Pitch copied! Opening @${igHandle} Instagram DM...`);
    } catch {
      toast.info(`Opening @${igHandle} Instagram DM...`);
    }
    window.open(getInstagramDMUrl(igHandle), '_blank', 'noopener,noreferrer');
    if (['New', 'Researching', 'Qualified'].includes(currentLead.status)) {
      try {
        const updated = await updateLeadStatus(currentLead._id, 'Contacted', 'Pitched via Instagram DM');
        setCurrentLead(updated);
        onLeadUpdated(updated);
      } catch {
        // non-blocking
      }
    }
  };

  const cleanPhone = formatNigerianWhatsAppNumber(currentLead.phone);
  const displayPhone = getDisplayPhoneNumber(currentLead.phone);
  const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : null;
  const sortedActivity = [...(currentLead.activityHistory || [])].reverse();

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
        {/* Top Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-lg shrink-0">
              {currentLead.businessName.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 leading-tight truncate">
                  {currentLead.businessName}
                </h2>
                {currentLead.demoViewsCount && currentLead.demoViewsCount > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white inline-flex items-center gap-0.5 shadow-2xs animate-pulse">
                    🔥 Viewed Demo ({currentLead.demoViewsCount}x)
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {currentLead.industry} • {currentLead.city}, Nigeria
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 px-4 sm:px-6 gap-4 sm:gap-6 text-xs font-semibold text-slate-500 overflow-x-auto">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 border-b-2 transition-colors shrink-0 ${
              activeTab === 'profile'
                ? 'border-brand-orange text-brand-orange'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            Overview & Contact
          </button>
          <button
            onClick={() => setActiveTab('qualification')}
            className={`py-3 border-b-2 transition-colors shrink-0 flex items-center gap-1.5 ${
              activeTab === 'qualification'
                ? 'border-brand-orange text-brand-orange'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            <span>Qualification Breakdown</span>
            <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-800 font-bold">
              {score} pts
            </span>
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`py-3 border-b-2 transition-colors shrink-0 ${
              activeTab === 'activity'
                ? 'border-brand-orange text-brand-orange'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            Notes & Timeline ({currentLead.activityHistory?.length || 0})
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs text-slate-700">
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Status and Package Highlights */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1.5">
                    Pipeline Status
                  </label>
                  <select
                    value={currentLead.status}
                    disabled={updatingStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                  >
                    {PIPELINE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1.5">
                    Recommended Offer
                  </span>
                  <Badge
                    variant={
                      currentLead.recommendedPackage === 'Growth Store'
                        ? 'purple'
                        : currentLead.recommendedPackage === 'Business Store'
                        ? 'orange'
                        : 'blue'
                    }
                  >
                    {currentLead.recommendedPackage}
                  </Badge>
                </div>
              </div>

              {/* Contact Information */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Contact Channels
                  </span>
                  {!isEditing && (
                    <button
                      onClick={handleStartEdit}
                      className="text-brand-orange font-semibold hover:underline inline-flex items-center gap-1 text-xs"
                    >
                      <Edit2 className="w-3 h-3" /> Edit Info
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <form onSubmit={handleSaveEdit} className="space-y-3 pt-1">
                    <Input
                      label="Business Name"
                      value={editForm.businessName}
                      onChange={(e) => setEditForm({ ...editForm, businessName: e.target.value })}
                    />
                    <Input
                      label="Phone / WhatsApp Number"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                    <Input
                      label="Email Address"
                      value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                    <Input
                      label="Instagram URL"
                      value={editForm.instagramUrl}
                      onChange={(e) => setEditForm({ ...editForm, instagramUrl: e.target.value })}
                    />
                    <Input
                      label="Address / District"
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                    />
                    <div className="flex justify-end gap-2 pt-2">
                      <Button variant="outline" size="sm" onClick={() => setIsEditing(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" variant="primary" size="sm" icon={<Save className="w-3.5 h-3.5" />}>
                        Save Details
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 flex items-center gap-2 shrink-0">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> WhatsApp / Phone:
                      </span>
                      <div className="flex items-center gap-2 font-medium text-slate-900">
                        <span className="font-mono">{displayPhone}</span>
                        {currentLead.phone && (
                          <button
                            type="button"
                            onClick={handleCopyPhone}
                            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                            title="Copy phone number"
                          >
                            {copiedPhone ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={handleWhatsAppOpen}
                            className="text-emerald-600 font-bold hover:underline"
                          >
                            (Open Chat)
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 flex items-center gap-2 shrink-0">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> Email:
                      </span>
                      <span className="font-medium text-slate-900 truncate">{currentLead.email || 'Not available'}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 flex items-center gap-2 shrink-0">
                        <Instagram className="w-3.5 h-3.5 text-pink-500" /> Instagram:
                      </span>
                      {currentLead.instagramUrl ? (
                        <div className="flex items-center gap-2">
                          <a
                            href={currentLead.instagramUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-pink-600 hover:underline flex items-center gap-1"
                          >
                            View Profile <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                          <button
                            type="button"
                            onClick={handleOpenIGDM}
                            className="px-2 py-0.5 rounded bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 text-white text-[10px] font-bold flex items-center gap-1 shadow-2xs transition-all"
                            title="Open direct message on Instagram"
                          >
                            <Send className="w-2.5 h-2.5" />
                            <span>Send IG DM</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-400 font-medium">None linked</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 flex items-center gap-2 shrink-0">
                        <Globe className="w-3.5 h-3.5 text-blue-500" /> Website:
                      </span>
                      {currentLead.hasWebsite && currentLead.websiteUrl ? (
                        <a
                          href={currentLead.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-blue-600 hover:underline flex items-center gap-1 truncate max-w-[240px]"
                        >
                          {currentLead.websiteUrl} <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded">
                          No Dedicated Store (High Opportunity)
                        </span>
                      )}
                    </div>

                    {(currentLead.address || currentLead.contactSource) && (
                      <div className="flex items-start justify-between gap-2 pt-1 border-t border-slate-100">
                        <span className="text-slate-500 flex items-center gap-2 shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> Location / Source:
                        </span>
                        <span className="text-right text-slate-700">
                          {currentLead.address || `${currentLead.city}, ${currentLead.state || 'Nigeria'}`}
                          {currentLead.contactSource && (
                            <span className="block text-[10px] text-slate-400 mt-0.5">
                              {currentLead.contactSource}
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Outreach & Follow-up Tracking */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/70">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Outreach & Follow-Up History
                  </span>
                  {currentLead.lastDemoViewedAt && (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                      Demo seen {new Date(currentLead.lastDemoViewedAt).toLocaleDateString('en-NG')}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-white rounded-lg border border-slate-200/80 p-2.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                      Last Messaged
                    </span>
                    <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        {currentLead.lastContactedDate
                          ? new Date(currentLead.lastContactedDate).toLocaleString('en-NG', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Not messaged yet'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-lg border border-slate-200/80 p-2.5">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                      Scheduled Follow-Up
                    </span>
                    <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                      <span
                        className={
                          currentLead.nextFollowUpDate && new Date(currentLead.nextFollowUpDate) < new Date()
                            ? 'text-rose-600 font-bold'
                            : ''
                        }
                      >
                        {currentLead.nextFollowUpDate
                          ? new Date(currentLead.nextFollowUpDate).toLocaleDateString('en-NG', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : 'None scheduled'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Reschedule Pills */}
                <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                  <span className="text-[11px] font-semibold text-slate-500">Quick Reschedule:</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickReschedule(1)}
                      className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px]"
                    >
                      +1 Day
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickReschedule(3)}
                      className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px]"
                    >
                      +3 Days
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickReschedule(7)}
                      className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold text-[11px]"
                    >
                      +1 Week
                    </button>
                  </div>
                </div>
              </div>

              {/* Notes & Recent Activity Snapshot */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-white">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-400" /> Notes & Latest Activity
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('activity')}
                    className="text-brand-orange font-semibold hover:underline text-[11px]"
                  >
                    Add Note / View All ({sortedActivity.length})
                  </button>
                </div>

                {currentLead.notes ? (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs text-slate-700 whitespace-pre-line font-mono">
                    {currentLead.notes}
                  </div>
                ) : sortedActivity.length > 0 ? (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs space-y-0.5">
                    <div className="font-semibold text-slate-800">{sortedActivity[0].action}</div>
                    {sortedActivity[0].notes && (
                      <p className="text-slate-600">{sortedActivity[0].notes}</p>
                    )}
                    <span className="text-[10px] text-slate-400 block">
                      {new Date(sortedActivity[0].timestamp).toLocaleString('en-NG')}
                    </span>
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No conversation notes recorded yet.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'qualification' && (
            <div className="space-y-6">
              {/* Total Score Meter */}
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Verified E-Commerce Readiness Score
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span
                    className={`text-4xl font-black ${
                      score >= 70
                        ? 'text-emerald-600'
                        : score >= 45
                        ? 'text-amber-600'
                        : 'text-slate-600'
                    }`}
                  >
                    {score}
                  </span>
                  <span className="text-xl text-slate-400 font-bold">/ 100</span>
                </div>
                <Badge variant={currentLead.qualification?.priority === 'High' ? 'green' : 'orange'}>
                  {currentLead.qualification?.priority || 'Standard'} Priority Prospect
                </Badge>
              </div>

              {/* Point Allocation Breakdown */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Qualification Point Criteria
                </h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white">
                    <span className="text-slate-700">No functional store (Vendor relies on Instagram/WhatsApp):</span>
                    <strong className="text-slate-900 font-mono text-sm">{breakdown.noStorePoints} / 40 pts</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white">
                    <span className="text-slate-700">Active product-focused social media channel:</span>
                    <strong className="text-slate-900 font-mono text-sm">{breakdown.socialPresencePoints} / 25 pts</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white">
                    <span className="text-slate-700">Sufficient product catalogue volume:</span>
                    <strong className="text-slate-900 font-mono text-sm">{breakdown.cataloguePoints} / 20 pts</strong>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-white">
                    <span className="text-slate-700">Verified Nigerian phone or business contact:</span>
                    <strong className="text-slate-900 font-mono text-sm">{breakdown.contactAvailablePoints} / 15 pts</strong>
                  </div>
                </div>
              </div>

              {/* Qualification Reasons */}
              {currentLead.qualification?.reasons && currentLead.qualification.reasons.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Audited Reasons & Signals
                  </h4>
                  <ul className="space-y-1.5 bg-slate-50 rounded-xl p-3 border border-slate-200">
                    {currentLead.qualification.reasons.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-brand-orange shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-6">
              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">
                  Log New Conversation / Activity
                </span>
                <textarea
                  required
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="e.g. Sent sample fashion demo. Lead replied on WhatsApp saying they are interested in Starter package..."
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-500 font-medium">Set Next Follow-up:</span>
                    <input
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-800"
                    />
                  </div>
                  <Button type="submit" variant="primary" size="sm" disabled={submittingNote}>
                    {submittingNote ? 'Saving...' : 'Post Activity'}
                  </Button>
                </div>
              </form>

              {/* Activity History Timeline */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Timeline History (Latest First)
                </h4>
                {sortedActivity.length === 0 ? (
                  <p className="text-slate-400 italic">No activity recorded yet.</p>
                ) : (
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {sortedActivity.map((act, idx) => (
                      <div key={idx} className="relative">
                        <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-brand-orange ring-4 ring-white" />
                        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <strong className="text-slate-900 font-bold">{act.action}</strong>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(act.timestamp).toLocaleString()}
                            </span>
                          </div>
                          {act.notes && <p className="text-slate-600 whitespace-pre-line">{act.notes}</p>}
                          <span className="text-[10px] text-slate-400 block">Logged by {act.user || 'System'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Action Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50 flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {waUrl && (
              <button
                type="button"
                onClick={() => setIsBumpOpen(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 transition-colors shadow-xs"
                title="Send follow-up template on WhatsApp and log follow-up"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>Send Follow-Up</span>
              </button>
            )}

            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                onClick={handleWhatsAppOpen}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 font-semibold text-xs hover:bg-emerald-100 transition-colors"
                title="Open direct WhatsApp chat"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Chat</span>
              </a>
            )}

            {currentLead.instagramUrl && (
              <button
                type="button"
                onClick={handleOpenIGDM}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold text-xs hover:from-pink-600 transition-colors shadow-2xs"
                title="Copy pitch and open Instagram DM"
              >
                <Send className="w-3.5 h-3.5" />
                <span>IG DM</span>
              </button>
            )}
          </div>

          <Button
            variant="outline"
            size="sm"
            className="w-full justify-center"
            onClick={() => navigate(`/outreach?leadId=${currentLead._id}`)}
            icon={<Send className="w-3.5 h-3.5" />}
          >
            Open in Outreach Studio
          </Button>
        </div>
      </div>

      {/* Integrated 1-Click Follow-Up Bump Modal */}
      <FollowUpBumpModal
        isOpen={isBumpOpen}
        lead={currentLead}
        onClose={() => setIsBumpOpen(false)}
        onFollowUpComplete={(updatedLead) => {
          if (updatedLead) setCurrentLead(updatedLead);
          onLeadUpdated(updatedLead);
        }}
      />
    </div>
  );
};
