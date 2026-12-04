import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import {
  Send,
  Mail,
  MessageSquare,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Zap,
  Sparkles,
  Eye,
  Clock,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSearchParams } from 'react-router-dom';
import {
  getLeads,
  getLeadById,
  updateLeadStatus,
  sendLeadEmail,
  generateAIPitch,
  AIPitchVariant,
} from '../../services/leadService';
import { Lead } from '../../types';
import { WhatsAppQueueDrawer } from '../../components/outreach/WhatsAppQueueDrawer';
import { LeadDetailDrawer } from '../../components/leads/LeadDetailDrawer';
import { FollowUpBumpModal } from '../../components/followups/FollowUpBumpModal';
import { formatNigerianWhatsAppNumber } from '../../utils/phoneUtils';
import { cleanInstagramHandle, getInstagramDMUrl } from '../../utils/instagramUtils';
import { DEMO_STORES, getBestDemoForLead, DemoStore } from '../../config/demoStores';

export const OutreachStudioPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const urlLeadId = searchParams.get('leadId');

  const [channel, setChannel] = useState<'Email' | 'WhatsApp' | 'Instagram DM'>('WhatsApp');
  const [leadFilter, setLeadFilter] = useState<'all' | 'uncontacted' | 'contacted'>('all');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [selectedDemo, setSelectedDemo] = useState<DemoStore>(DEMO_STORES[0]);
  const [copied, setCopied] = useState(false);
  const [markingContacted, setMarkingContacted] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [detailLead, setDetailLead] = useState<Lead | null>(null);
  const [bumpLead, setBumpLead] = useState<Lead | null>(null);

  // AI Pitch Generator State
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiVariants, setAiVariants] = useState<AIPitchVariant[]>([]);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [aiProvider, setAiProvider] = useState<string>('');
  const [customText, setCustomText] = useState<string>('');

  useEffect(() => {
    const loadLeads = async () => {
      try {
        const params: any = { limit: 100 };
        if (leadFilter === 'uncontacted') {
          params.status = 'Uncontacted';
        } else if (leadFilter === 'contacted') {
          params.followUpFilter = 'whatsapp_followup';
          params.sortBy = 'lastContactedDate';
          params.sortOrder = 'desc';
        }

        const res = await getLeads(params);
        let allLeads = res.data;
        if (urlLeadId) {
          const found = allLeads.find((l) => l._id === urlLeadId);
          if (!found) {
            try {
              const specificLead = await getLeadById(urlLeadId);
              if (specificLead) {
                allLeads = [specificLead, ...allLeads];
              }
            } catch {
              // ignore
            }
          }
          setSelectedLeadId(urlLeadId);
        } else if (allLeads.length > 0 && !allLeads.some((l) => l._id === selectedLeadId)) {
          setSelectedLeadId(allLeads[0]._id);
        }
        setLeads(allLeads);
      } catch {
        toast.error('Failed to load leads for outreach');
      }
    };
    loadLeads();
  }, [urlLeadId, leadFilter]);

  const selectedLead = leads.find((l) => l._id === selectedLeadId) || leads[0];

  // Auto-switch to matching demo store whenever selected lead changes
  useEffect(() => {
    if (selectedLead) {
      const best = getBestDemoForLead(selectedLead.industry, selectedLead.businessName);
      setSelectedDemo(best);
    }
  }, [selectedLeadId, leads]);

  const generatePitch = () => {
    const bizName = selectedLead?.businessName || '[Business Name]';
    const demoUrl = selectedDemo.url;
    const pkg = selectedLead?.recommendedPackage || selectedDemo.recommendedPackage;
    const featureHook = selectedDemo.samplePitchHook;

    if (channel === 'WhatsApp') {
      return `Hello ${bizName}! 👋

I came across your collection and love your product showcase.

I'm Abiodun from Veltrix Hub (https://veltrixhub.ng). We help Nigerian businesses build professional online stores so ${featureHook}.

We prepared a live interactive demo store tailored for your brand:
👉 ${demoUrl}

Would you be open to a quick 5-minute chat to see how we could set up a ${pkg} for ${bizName}?

Best regards,
Abiodun — Veltrix Hub`;
    }

    if (channel === 'Instagram DM') {
      return `Hi ${bizName}! Loved browsing your page 🔥

Quick question: Have you considered having a dedicated online store where your buyers can view prices, check stock, and place orders directly via WhatsApp / Paystack?

We built a live demo showing exactly how it works for businesses like yours:
👉 ${demoUrl}

Let me know if you'd like us to set up something similar for ${bizName}!`;
    }

    return `Subject: Professional Online Store Proposal for ${bizName}

Hello ${bizName} Team,

I came across ${bizName} and was very impressed by your product catalog.

I'm Abiodun from Veltrix Hub (https://veltrixhub.ng). We specialize in building high-converting e-commerce storefronts for Nigerian retailers, equipped with:
• WhatsApp direct checkout & Paystack payment integration
• Mobile-responsive product catalog & inventory tracking
• Transparent one-time package pricing: ${pkg}

We've put together a live demonstration store showcasing this experience:
${demoUrl}

Would you be interested in exploring how this could increase your sales and save you hours spent answering pricing questions manually?

Warm regards,

Abiodun Kayode
Lead Consultant, Veltrix Hub
WhatsApp/Call: +234 800 000 0000
Website: https://veltrixhub.ng`;
  };

  useEffect(() => {
    setCustomText('');
    setAiVariants([]);
    setAiProvider('');
  }, [selectedLeadId, channel]);

  const currentPitchText = customText || generatePitch();

  const handleGenerateAIPitch = async () => {
    if (!selectedLead) return;
    try {
      setGeneratingAI(true);
      const res = await generateAIPitch(selectedLead._id);
      setAiVariants(res.variants);
      setSelectedVariantIndex(0);
      setAiProvider(res.aiProvider);
      if (res.variants.length > 0) {
        setCustomText(res.variants[0].pitch);
      }
      toast.success(`Generated 3 AI pitch variants via ${res.aiProvider}!`);
    } catch {
      toast.error('Failed to generate AI pitch');
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleSelectVariant = (index: number) => {
    setSelectedVariantIndex(index);
    if (aiVariants[index]) {
      setCustomText(aiVariants[index].pitch);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(currentPitchText);
    setCopied(true);
    toast.success('Pitch copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppSend = async () => {
    if (!selectedLead?.phone) {
      toast.error('No phone number recorded for this lead');
      return;
    }
    const cleanPhone = formatNigerianWhatsAppNumber(selectedLead.phone);
    if (!cleanPhone) {
      toast.error('Invalid phone number format for WhatsApp');
      return;
    }
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(currentPitchText)}`;
    window.open(waUrl, '_blank');

    // Auto mark as contacted
    try {
      const updated = await updateLeadStatus(
        selectedLead._id,
        'Contacted',
        'Pitched via WhatsApp in Outreach Studio'
      );
      toast.success('Opened WhatsApp & updated status to Contacted');
      setLeads((prev) => prev.map((l) => (l._id === selectedLead._id ? updated : l)));
    } catch {
      // ignore
    }
  };

  const handleInstagramDMSend = async () => {
    if (!selectedLead) return;
    const igHandle = cleanInstagramHandle(selectedLead.instagramUrl || selectedLead.businessName);
    if (!igHandle) {
      toast.error('No Instagram profile or handle found for this lead');
      return;
    }

    try {
      await navigator.clipboard.writeText(currentPitchText);
      toast.success(`📱 Pitch copied! Opening @${igHandle} Instagram DM...`);
    } catch {
      toast.info(`Opening @${igHandle} Instagram DM...`);
    }

    window.open(getInstagramDMUrl(igHandle), '_blank', 'noopener,noreferrer');

    try {
      const updated = await updateLeadStatus(selectedLead._id, 'Contacted', 'Pitched via Instagram DM');
      setLeads((prev) => prev.map((l) => (l._id === selectedLead._id ? updated : l)));
    } catch {
      // ignore
    }
  };

  const handleSendEmail = async () => {
    if (!selectedLead) return;
    if (!selectedLead.email) {
      toast.error('No email recorded for this lead');
      return;
    }

    try {
      setSendingEmail(true);
      const subject = `Professional Online Store Proposal for ${selectedLead.businessName}`;
      const res = await sendLeadEmail({
        leadId: selectedLead._id,
        subject,
        body: currentPitchText,
      });
      toast.success(`Proposal email sent to ${selectedLead.email}!`);
      setLeads((prev) => prev.map((l) => (l._id === selectedLead._id ? res.data : l)));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to send email');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleMarkContacted = async () => {
    if (!selectedLead) return;
    try {
      setMarkingContacted(true);
      const updated = await updateLeadStatus(selectedLead._id, 'Contacted');
      toast.success(`Marked "${selectedLead.businessName}" as Contacted`);
      setLeads((prev) => prev.map((l) => (l._id === selectedLead._id ? updated : l)));
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setMarkingContacted(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Outreach</h1>
          <p className="text-xs text-slate-500">Send tailored messages with your demo store</p>
        </div>
        <button
          onClick={() => setIsQueueOpen(true)}
          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
          title="Open Rapid-Fire WhatsApp Outreach Queue"
        >
          <Zap className="w-3.5 h-3.5 fill-white" />
          <span>Launch Queue Mode ({leads.length})</span>
        </button>
      </div>

      {/* Channel Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        {(['WhatsApp', 'Email', 'Instagram DM'] as const).map((ch) => (
          <button
            key={ch}
            onClick={() => setChannel(ch)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
              channel === ch
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {ch === 'Email' && <Mail className="w-3.5 h-3.5 text-blue-500" />}
            {ch === 'WhatsApp' && <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />}
            {ch === 'Instagram DM' && <Send className="w-3.5 h-3.5 text-pink-500" />}
            <span>{ch}</span>
          </button>
        ))}
      </div>

      {/* Editor & Preview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Lead Selection & Target Config */}
        <Card title="Target Lead & Personalization" description="Select a lead to personalize message variables">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Select Prospective Lead
                </label>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px]">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'uncontacted', label: 'Uncontacted' },
                      { id: 'contacted', label: 'Already Contacted' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLeadFilter(tab.id)}
                      className={`px-2 py-0.5 rounded-md font-semibold transition-all ${
                        leadFilter === tab.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:ring-1 focus:ring-slate-900"
              >
                {leads.length === 0 ? (
                  <option value="">No leads match this filter</option>
                ) : (
                  leads.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.businessName} — {l.city} ({l.qualification?.score || 0} pts) • {l.status}
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedLead && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailLead(selectedLead)}
                    className="font-bold text-sm text-slate-900 hover:text-brand-orange text-left transition-colors"
                  >
                    {selectedLead.businessName}
                  </button>
                  <Badge variant="blue">{selectedLead.status}</Badge>
                </div>
                <div className="text-slate-600">
                  <span>Industry: </span>
                  <strong className="text-slate-900">{selectedLead.industry}</strong> •{' '}
                  <strong className="text-slate-900">{selectedLead.city}</strong>
                </div>
                <div className="text-slate-600">
                  <span>Matched Package: </span>
                  <strong className="text-slate-900">{selectedLead.recommendedPackage}</strong>
                </div>
                <div className="text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Phone: <strong className="font-mono text-slate-900">{selectedLead.phone || 'None'}</strong>
                  </span>
                  {selectedLead.email && (
                    <span>
                      Email: <strong className="text-slate-900">{selectedLead.email}</strong>
                    </span>
                  )}
                  {selectedLead.instagramUrl && (
                    <a
                      href={selectedLead.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-600 font-semibold hover:underline inline-flex items-center gap-0.5"
                    >
                      Instagram <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>

                {(selectedLead.lastContactedDate || selectedLead.nextFollowUpDate) && (
                  <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-3 text-[11px]">
                    {selectedLead.lastContactedDate && (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Messaged {new Date(selectedLead.lastContactedDate).toLocaleDateString('en-NG')}
                      </span>
                    )}
                    {selectedLead.nextFollowUpDate && (
                      <span className="text-slate-700 font-semibold flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-brand-orange" />
                        Follow-up {new Date(selectedLead.nextFollowUpDate).toLocaleDateString('en-NG')}
                      </span>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200/70 flex items-center gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDetailLead(selectedLead)}
                    icon={<Eye className="w-3 h-3" />}
                  >
                    View Full Details
                  </Button>
                  {selectedLead.phone && (
                    <button
                      type="button"
                      onClick={() => setBumpLead(selectedLead)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 transition-colors"
                    >
                      <MessageSquare className="w-3 h-3 fill-white" />
                      <span>Follow-Up Bump</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* 1-Click Multi-Store Demo Switcher */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Target Demo Store:
                </label>
                <a
                  href={selectedDemo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                >
                  <span>Open Live Demo</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {DEMO_STORES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setSelectedDemo(d);
                      setCustomText('');
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      selectedDemo.id === d.id
                        ? 'border-brand-orange bg-orange-50/70 ring-2 ring-brand-orange/20 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1 font-bold text-xs text-slate-900">
                      <span>{d.shortLabel}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1 font-mono">
                      {d.priceTag}
                    </div>
                  </button>
                ))}
              </div>

              <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <div className="font-bold text-slate-800 text-[10px] uppercase tracking-wider flex items-center justify-between">
                  <span>✨ Store Demo Highlights:</span>
                  <span className="font-mono text-brand-orange text-[10px] truncate max-w-[200px]">{selectedDemo.url}</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                  {selectedDemo.featureHighlights.map((fh, idx) => (
                    <li key={idx}>{fh}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                Personalized variables like business name, industry demo link, and recommended pricing package are
                dynamically substituted.
              </span>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={markingContacted || selectedLead?.status === 'Contacted'}
                onClick={handleMarkContacted}
                icon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {selectedLead?.status === 'Contacted' ? 'Already Contacted' : 'Mark as Contacted'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Right: Live Preview & Action Buttons */}
        <Card
          title="Outreach Message Workspace"
          description="Personalized message ready for one-click review and dispatch"
          action={
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleGenerateAIPitch}
                disabled={generatingAI || !selectedLead}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all disabled:opacity-50"
                title="Generate 3 AI hyper-personalized hooks for this lead"
              >
                <Sparkles className={`w-3.5 h-3.5 ${generatingAI ? 'animate-spin' : ''}`} />
                <span>{generatingAI ? 'Generating AI Hook...' : '✨ Generate AI Pitch'}</span>
              </button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleCopy}
                icon={copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>

              {channel === 'WhatsApp' && selectedLead?.phone && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleWhatsAppSend}
                  icon={<MessageSquare className="w-3.5 h-3.5" />}
                >
                  Send via WhatsApp
                </Button>
              )}

              {channel === 'Instagram DM' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleInstagramDMSend}
                  icon={<Send className="w-3.5 h-3.5" />}
                >
                  Open Instagram DM
                </Button>
              )}

              {channel === 'Email' && (
                selectedLead?.email ? (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={sendingEmail}
                    onClick={handleSendEmail}
                    icon={<Mail className="w-3.5 h-3.5" />}
                  >
                    {sendingEmail ? 'Sending from Gmail...' : 'Send via Official Gmail'}
                  </Button>
                ) : (
                  <span className="text-[11px] text-slate-400 italic">No email on lead</span>
                )
              )}
            </div>
          }
        >
          <div className="space-y-3">
            {/* AI Variants Selector (if generated) */}
            {aiVariants.length > 0 && (
              <div className="bg-purple-50/70 border border-purple-200/80 rounded-xl p-3 space-y-2 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-900 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-purple-600" /> Select AI Pitch Variant:
                  </span>
                  <span className="text-[10px] font-semibold text-purple-700 bg-purple-100/80 px-2 py-0.5 rounded-full border border-purple-200">
                    Engine: {aiProvider}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {aiVariants.map((v, idx) => (
                    <button
                      key={v.tone}
                      type="button"
                      onClick={() => handleSelectVariant(idx)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all text-left ${
                        selectedVariantIndex === idx
                          ? 'bg-purple-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 border border-purple-200 hover:bg-purple-100/50'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>

                {aiVariants[selectedVariantIndex]?.hookExplanation && (
                  <div className="text-[11px] text-purple-800 bg-white/70 rounded-lg p-2 border border-purple-100">
                    <span className="font-bold">🎯 Why this hook works:</span> {aiVariants[selectedVariantIndex].hookExplanation}
                  </div>
                )}
              </div>
            )}

            {/* Editable Pitch Area */}
            <div className="relative">
              <textarea
                rows={10}
                value={currentPitchText}
                onChange={(e) => setCustomText(e.target.value)}
                className="w-full rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs whitespace-pre-wrap leading-relaxed shadow-inner border border-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                placeholder="Pitch message content..."
              />

              {customText && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomText('');
                    setAiVariants([]);
                  }}
                  className="absolute bottom-3 right-3 text-[10px] text-slate-400 hover:text-white bg-slate-800/90 px-2 py-1 rounded border border-slate-700 transition-colors"
                >
                  Reset to Default
                </button>
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* WhatsApp Queue Drawer */}
      <WhatsAppQueueDrawer
        isOpen={isQueueOpen}
        onClose={() => setIsQueueOpen(false)}
        leads={leads}
        onLeadUpdated={(leadId, newStatus) => {
          setLeads((prev) =>
            prev.map((l) => (l._id === leadId ? { ...l, status: newStatus as any } : l))
          );
        }}
      />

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
        }}
      />

      {/* Follow-Up Bump Modal */}
      <FollowUpBumpModal
        isOpen={Boolean(bumpLead)}
        lead={bumpLead}
        onClose={() => setBumpLead(null)}
        onFollowUpComplete={(updated) => {
          if (updated) {
            setLeads((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));
          }
        }}
      />
    </div>
  );
};
