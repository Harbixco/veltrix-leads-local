import React, { useState } from 'react';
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
  Sparkles,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Save,
  MessageSquare,
  FileText,
  User,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { Lead } from '../../types';
import { addLeadNote, updateLead } from '../../services/leadService';
import { formatNigerianWhatsAppNumber } from '../../utils/phoneUtils';
import { cleanInstagramHandle, getInstagramDMUrl, generateInstagramDMPitch } from '../../utils/instagramUtils';
import { getBestDemoForLead } from '../../config/demoStores';

interface LeadDetailDrawerProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onLeadUpdated: () => void;
}

export const LeadDetailDrawer: React.FC<LeadDetailDrawerProps> = ({
  lead,
  isOpen,
  onClose,
  onLeadUpdated,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'profile' | 'qualification' | 'activity'>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    businessName: '',
    industry: '',
    city: '',
    phone: '',
    email: '',
    instagramUrl: '',
    websiteUrl: '',
  });

  // Note form state
  const [noteText, setNoteText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  if (!isOpen || !lead) return null;

  const score = lead.qualification?.score || 0;
  const breakdown = lead.qualification?.breakdown || {
    noStorePoints: 0,
    socialPresencePoints: 0,
    cataloguePoints: 0,
    contactAvailablePoints: 0,
  };

  const handleStartEdit = () => {
    setEditForm({
      businessName: lead.businessName,
      industry: lead.industry,
      city: lead.city,
      phone: lead.phone || '',
      email: lead.email || '',
      instagramUrl: lead.instagramUrl || '',
      websiteUrl: lead.websiteUrl || '',
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateLead(lead._id, editForm);
      toast.success('Lead updated successfully');
      setIsEditing(false);
      onLeadUpdated();
    } catch {
      toast.error('Failed to update lead');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    try {
      setSubmittingNote(true);
      await addLeadNote(lead._id, noteText.trim(), followUpDate || undefined);
      toast.success('Activity note logged');
      setNoteText('');
      setFollowUpDate('');
      onLeadUpdated();
    } catch {
      toast.error('Failed to save note');
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleOpenIGDM = async () => {
    if (!lead) return;
    const igHandle = cleanInstagramHandle(lead.instagramUrl || lead.businessName);
    if (!igHandle) {
      toast.error('No Instagram handle found');
      return;
    }
    const bestDemo = getBestDemoForLead(lead.industry, lead.businessName);
    const igPitch = generateInstagramDMPitch(lead, bestDemo.url);
    try {
      await navigator.clipboard.writeText(igPitch);
      toast.success(`📱 Pitch copied! Opening @${igHandle} Instagram DM...`);
    } catch {
      toast.info(`Opening @${igHandle} Instagram DM...`);
    }
    window.open(getInstagramDMUrl(igHandle), '_blank', 'noopener,noreferrer');
  };

  const cleanPhone = formatNigerianWhatsAppNumber(lead.phone);
  const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
        {/* Top Header */}
        <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-lg">
              {lead.businessName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-slate-900 leading-tight">{lead.businessName}</h2>
                {lead.demoViewsCount && lead.demoViewsCount > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white inline-flex items-center gap-0.5 shadow-2xs animate-pulse">
                    🔥 Viewed Demo ({lead.demoViewsCount}x)
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {lead.industry} • {lead.city}, Nigeria
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
            Notes & Timeline ({lead.activityHistory?.length || 0})
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-xs text-slate-700">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Status and Package Highlights */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1">
                    Pipeline Status
                  </span>
                  <Badge variant="blue">{lead.status}</Badge>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block mb-1">
                    Recommended Offer
                  </span>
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
                      label="Phone Number"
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
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone:
                      </span>
                      <div className="flex items-center gap-2 font-medium text-slate-900">
                        <span>{lead.phone || 'Not available'}</span>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-600 font-bold hover:underline"
                          >
                            (WhatsApp)
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400" /> Email:
                      </span>
                      <span className="font-medium text-slate-900">{lead.email || 'Not available'}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Instagram className="w-3.5 h-3.5 text-pink-500" /> Instagram:
                      </span>
                      {lead.instagramUrl ? (
                        <div className="flex items-center gap-2">
                          <a
                            href={lead.instagramUrl}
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

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-blue-500" /> Website:
                      </span>
                      {lead.hasWebsite && lead.websiteUrl ? (
                        <a
                          href={lead.websiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                        >
                          {lead.websiteUrl} <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      ) : (
                        <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded">
                          No Dedicated Store (High Opportunity)
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Follow-up Status */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-2 bg-slate-50/70">
                <span className="font-bold text-slate-900 text-xs uppercase tracking-wider block">
                  Scheduled Follow-up
                </span>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>
                      {lead.nextFollowUpDate
                        ? new Date(lead.nextFollowUpDate).toLocaleDateString('en-NG', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'No follow-up scheduled yet'}
                    </span>
                  </div>
                </div>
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
                <Badge variant={lead.qualification?.priority === 'High' ? 'green' : 'orange'}>
                  {lead.qualification?.priority || 'Standard'} Priority Prospect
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
              {lead.qualification?.reasons && lead.qualification.reasons.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Audited Reasons & Signals
                  </h4>
                  <ul className="space-y-1.5 bg-slate-50 rounded-xl p-3 border border-slate-200">
                    {lead.qualification.reasons.map((r, i) => (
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
                  Timeline History
                </h4>
                {!lead.activityHistory || lead.activityHistory.length === 0 ? (
                  <p className="text-slate-400 italic">No activity recorded yet.</p>
                ) : (
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                    {lead.activityHistory.map((act, idx) => (
                      <div key={idx} className="relative">
                        <span className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-brand-orange ring-4 ring-white" />
                        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                          <div className="flex items-center justify-between">
                            <strong className="text-slate-900 font-bold">{act.action}</strong>
                            <span className="text-[10px] text-slate-400">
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
        <div className="p-3 sm:p-4 border-t border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}

            {lead.instagramUrl && (
              <button
                type="button"
                onClick={handleOpenIGDM}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold text-xs hover:from-pink-600 transition-colors shadow-2xs"
                title="Copy pitch and open Instagram DM"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Instagram DM</span>
              </button>
            )}
          </div>

          <Button
            variant="primary"
            size="md"
            className="w-full sm:w-auto justify-center"
            onClick={() => navigate(`/outreach?leadId=${lead._id}`)}
            icon={<Send className="w-3.5 h-3.5" />}
          >
            Open in Outreach Studio
          </Button>
        </div>
      </div>
    </div>
  );
};
