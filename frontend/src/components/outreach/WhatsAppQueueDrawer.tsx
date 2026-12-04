import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Send,
  ChevronRight,
  ChevronLeft,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  Phone,
  Instagram,
  Globe,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Volume2,
  Zap,
  Mail,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { Lead } from '../../types';
import { updateLeadStatus, generateAIPitch } from '../../services/leadService';
import { formatNigerianWhatsAppNumber, getDisplayPhoneNumber } from '../../utils/phoneUtils';
import { DEMO_STORES, getBestDemoForLead, getTrackedDemoUrl, DemoStore } from '../../config/demoStores';
import { cleanInstagramHandle, getInstagramDMUrl, generateInstagramDMPitch } from '../../utils/instagramUtils';

interface WhatsAppQueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  leads: Lead[];
  onLeadUpdated?: (leadId: string, newStatus: string) => void;
}

type PitchTone = 'naija_friendly' | 'roi_focused' | 'urgency_offer';

export const WhatsAppQueueDrawer: React.FC<WhatsAppQueueDrawerProps> = ({
  isOpen,
  onClose,
  leads,
  onLeadUpdated,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pitchTone, setPitchTone] = useState<PitchTone>('naija_friendly');
  const [selectedDemoId, setSelectedDemoId] = useState('fashion_wigs');
  const [demoUrl, setDemoUrl] = useState('https://www.veltrixhub.ng/demos/fashion');
  const [customPitchText, setCustomPitchText] = useState('');
  const [copied, setCopied] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [contactedCount, setContactedCount] = useState(0);
  const [skippedCount, setSkippedCount] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [quickNote, setQuickNote] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Timer while queue is active
  useEffect(() => {
    if (!isOpen || isCompleted || leads.length === 0) return;
    const interval = setInterval(() => {
      setElapsedSeconds((sec) => sec + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, isCompleted, leads.length]);

  // Reset when drawer opens
  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(0);
      setContactedCount(0);
      setSkippedCount(0);
      setElapsedSeconds(0);
      setIsCompleted(false);
      setQuickNote('');
    }
  }, [isOpen]);

  const currentLead = leads[currentIndex] as Lead | undefined;

  // Generate pitch based on lead and selected tone
  const generatePitchForLead = useCallback((lead: Lead, tone: PitchTone, demo: string): string => {
    const bizName = lead.businessName || 'there';
    const pkg = lead.recommendedPackage || 'Starter Store (₦85,000)';
    const industry = lead.industry || 'products';

    if (tone === 'roi_focused') {
      return `Hello ${bizName}! 👋

Quick question: With all the customer orders and inquiries you handle, how much time do you lose daily sending account details, calculating delivery, and manually verifying bank transfers in DMs?

We built a live ShopEase store demo tailored for businesses like yours with instant Paystack/card payments and automated WhatsApp checkout:
👉 ${demo}

We can set up a complete ${pkg} for ${bizName} in 48 hours so customers order easily without DM back-and-forth.

Would you be open to a quick 5-minute chat to see how this works?

Best regards,
Abiodun — Veltrix Hub (https://veltrixhub.ng)`;
    }

    if (tone === 'urgency_offer') {
      return `Hello ${bizName}! 👋 Hope business is going great today.

We're currently onboarding a cohort of 5 Nigerian retail stores for our ${pkg} setup, which comes with:
• Full online storefront with your own brand name
• Free .com.ng custom domain + Paystack card/transfer checkout
• Automated WhatsApp order notifications

See the live demo here:
👉 ${demo}

We have 2 setup slots remaining this week. Would you like us to reserve a slot for ${bizName}?

Warm regards,
Abiodun Kayode — Veltrix Hub (https://veltrixhub.ng)`;
    }

    // Default: Naija Business Friendly
    return `Hello ${bizName}! 👋

I came across your page and really love your ${industry} showcase!

I'm Abiodun from Veltrix Hub (https://veltrixhub.ng). We help Nigerian retailers build smooth online stores so customers can view items, select sizes/options, and order conveniently without waiting for DM replies.

We prepared a live demo showing exactly how it works:
👉 ${demo}

Would you be open to a quick 5-minute chat to see how we could set up a ${pkg} for ${bizName}?

Best regards,
Abiodun — Veltrix Hub`;
  }, []);

  // Update pitch text & auto-match demo when current lead or tone changes
  useEffect(() => {
    if (currentLead) {
      const bestDemo = getBestDemoForLead(currentLead.industry, currentLead.businessName);
      setSelectedDemoId(bestDemo.id);
      const trackedUrl = getTrackedDemoUrl(bestDemo, currentLead._id);
      setDemoUrl(trackedUrl);
      const generated = generatePitchForLead(currentLead, pitchTone, trackedUrl);
      setCustomPitchText(generated);
      setQuickNote('');
      setShowDetails(Boolean(currentLead.lastContactedDate || currentLead.notes));
    }
  }, [currentIndex, pitchTone, currentLead, generatePitchForLead]);

  const handleOpenInstagramDM = async () => {
    if (!currentLead) return;
    const igHandle = cleanInstagramHandle(currentLead.instagramUrl || currentLead.businessName);
    if (!igHandle) {
      toast.error('No Instagram handle found for this vendor');
      return;
    }
    const igPitch = generateInstagramDMPitch(currentLead, demoUrl);
    try {
      await navigator.clipboard.writeText(igPitch);
      toast.success(`📱 Instagram pitch copied! Opening @${igHandle} DM...`);
    } catch {
      toast.info(`Opening @${igHandle} DM...`);
    }

    window.open(getInstagramDMUrl(igHandle), '_blank', 'noopener,noreferrer');

    // Auto-update lead status to Contacted if not already
    if (currentLead.status === 'New' || currentLead.status === 'Researching' || currentLead.status === 'Qualified') {
      try {
        await updateLeadStatus(currentLead._id, 'Contacted', 'Pitched via Instagram DM');
        onLeadUpdated?.(currentLead._id, 'Contacted');
      } catch (err) {
        console.error('Failed to update lead status:', err);
      }
    }
  };

  const handleCopyPitch = () => {
    navigator.clipboard.writeText(customPitchText);
    setCopied(true);
    toast.success('Pitch text copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAIPersonalize = async () => {
    if (!currentLead) return;
    try {
      setLoadingAI(true);
      const res = await generateAIPitch(currentLead._id);
      const matching = res.variants.find((v) => {
        if (pitchTone === 'naija_friendly') return v.tone === 'friendly';
        if (pitchTone === 'roi_focused') return v.tone === 'roi';
        if (pitchTone === 'urgency_offer') return v.tone === 'urgency';
        return false;
      }) || res.variants[0];

      if (matching) {
        setCustomPitchText(matching.pitch);
        toast.success(`✨ Tailored AI hook loaded via ${res.aiProvider}!`);
      }
    } catch {
      toast.error('Failed to generate AI pitch');
    } finally {
      setLoadingAI(false);
    }
  };

  const advanceNext = useCallback((wasContacted = false) => {
    if (wasContacted) {
      setContactedCount((c) => c + 1);
    } else {
      setSkippedCount((s) => s + 1);
    }

    if (currentIndex + 1 >= leads.length) {
      setIsCompleted(true);
    } else {
      setCurrentIndex((idx) => idx + 1);
    }
  }, [currentIndex, leads.length]);

  const handleSendAndNext = useCallback(async () => {
    if (!currentLead) return;

    const waPhone = formatNigerianWhatsAppNumber(currentLead.phone);
    if (!waPhone) {
      toast.error(`"${currentLead.businessName}" has no valid Nigerian phone number to open WhatsApp.`);
      return;
    }

    // 1. Open WhatsApp Web popup
    const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(customPitchText)}`;
    window.open(waUrl, '_blank');

    // 2. Persist contacted status to database
    try {
      setSavingStatus(true);
      const noteText = quickNote.trim()
        ? `Outreach via WhatsApp Queue: ${quickNote.trim()}`
        : `Pitched via WhatsApp Queue Mode (${pitchTone})`;
      await updateLeadStatus(currentLead._id, 'Contacted', noteText);
      if (onLeadUpdated) {
        onLeadUpdated(currentLead._id, 'Contacted');
      }
      toast.success(`Opened WhatsApp & marked "${currentLead.businessName}" as Contacted`);
    } catch {
      toast.error('Failed to update lead status in database');
    } finally {
      setSavingStatus(false);
    }

    // 3. Advance to next lead
    advanceNext(true);
  }, [currentLead, customPitchText, quickNote, pitchTone, onLeadUpdated, advanceNext]);

  const handleSkipNext = useCallback(() => {
    if (!currentLead) return;
    toast.info(`Skipped "${currentLead.businessName}"`);
    advanceNext(false);
  }, [currentLead, advanceNext]);

  const handlePrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((idx) => idx - 1);
    }
  }, [currentIndex]);

  const handleMarkContactedWithoutOpening = useCallback(async () => {
    if (!currentLead) return;
    try {
      setSavingStatus(true);
      await updateLeadStatus(currentLead._id, 'Contacted', 'Marked Contacted manually during Queue Mode');
      if (onLeadUpdated) {
        onLeadUpdated(currentLead._id, 'Contacted');
      }
      toast.success(`Marked "${currentLead.businessName}" as Contacted`);
      advanceNext(true);
    } catch {
      toast.error('Failed to update status');
    } finally {
      setSavingStatus(false);
    }
  }, [currentLead, onLeadUpdated, advanceNext]);

  // Global Keyboard Navigation
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // If user is actively typing in a textarea or input, only trigger Send on Ctrl+Enter
      const isInputFocused =
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'INPUT';

      if (e.key === 'Escape') {
        onClose();
      } else if (isInputFocused) {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          handleSendAndNext();
        }
      } else {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSendAndNext();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleSkipNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrevious();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCompleted, handleSendAndNext, handleSkipNext, handlePrevious, onClose]);

  if (!isOpen) return null;

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = leads.length > 0 ? Math.round(((currentIndex + (isCompleted ? 1 : 0)) / leads.length) * 100) : 0;
  const waCleanPhone = currentLead ? formatNigerianWhatsAppNumber(currentLead.phone) : null;
  const displayPhone = currentLead ? getDisplayPhoneNumber(currentLead.phone) : '';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4 transition-opacity animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[90vh] overflow-hidden">
        
        {/* Top Progress & Queue Header */}
        <div className="bg-slate-900 text-white px-5 py-3.5 border-b border-slate-800 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <Zap className="w-4 h-4 fill-emerald-400" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold tracking-tight">WhatsApp Queue Mode</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Live Outreach Sprint
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Rapid-fire pitching with 1-click dispatch & auto-status updates
                </p>
              </div>
            </div>

            {/* Timer and Close Button */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 text-xs font-mono text-slate-300">
                <Clock className="w-3.5 h-3.5 text-brand-orange" />
                <span>{formatTimer(elapsedSeconds)}</span>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Exit Queue Mode (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Progress Bar & Stats */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 font-medium">
                {isCompleted ? (
                  <span className="text-emerald-400 font-bold">All {leads.length} leads processed!</span>
                ) : (
                  <>
                    Lead <span className="font-bold text-white">{currentIndex + 1}</span> of{' '}
                    <span className="font-bold text-white">{leads.length}</span>{' '}
                    <span className="text-slate-400">({leads.length - currentIndex} remaining)</span>
                  </>
                )}
              </span>
              <div className="flex items-center gap-3 text-slate-400">
                <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> {contactedCount} Contacted
                </span>
                <span className="text-slate-400">⏭️ {skippedCount} Skipped</span>
                <span className="font-mono font-bold text-white">{progressPercentage}%</span>
              </div>
            </div>

            {/* The Bar */}
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-300 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Content Body */}
        {isCompleted ? (
          /* Completion Screen */
          <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-4 overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Sprint Complete! 🎉</h3>
            <p className="text-xs text-slate-600 max-w-md">
              You just processed <span className="font-bold text-slate-900">{leads.length} leads</span> in{' '}
              <span className="font-bold text-slate-900">{formatTimer(elapsedSeconds)}</span>!
            </p>

            <div className="grid grid-cols-3 gap-3 w-full max-w-md my-4">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-emerald-700">{contactedCount}</div>
                <div className="text-[11px] font-semibold text-emerald-600 uppercase">Contacted</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-slate-700">{skippedCount}</div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Skipped</div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
                <div className="text-2xl font-bold text-blue-700">
                  {contactedCount > 0 ? `${Math.round(elapsedSeconds / contactedCount)}s` : '0s'}
                </div>
                <div className="text-[11px] font-semibold text-blue-600 uppercase">Avg / Lead</div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => {
                  setCurrentIndex(0);
                  setIsCompleted(false);
                  setContactedCount(0);
                  setSkippedCount(0);
                  setElapsedSeconds(0);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restart Queue
              </button>
              <button
                onClick={onClose}
                className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm transition-colors"
              >
                Done & View Pipeline
              </button>
            </div>
          </div>
        ) : !currentLead ? (
          <div className="p-8 text-center text-slate-500 text-xs">No leads loaded in queue.</div>
        ) : (
          /* Active Outreach Workspace */
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            
            {/* Lead Card Spotlight */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    {currentLead.businessName}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-800">
                    {currentLead.city}, Nigeria
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    {currentLead.industry}
                  </span>
                  {currentLead.demoViewsCount && currentLead.demoViewsCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center gap-1 shadow-xs animate-pulse">
                      🔥 Opened Demo ({currentLead.demoViewsCount}x)
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-600 pt-0.5 flex-wrap">
                  {/* Phone */}
                  <div className="flex items-center gap-1 font-mono font-medium">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{displayPhone}</span>
                    {waCleanPhone ? (
                      <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1 rounded border border-emerald-200">
                        WhatsApp Ready
                      </span>
                    ) : (
                      <span className="text-[10px] text-red-600 font-bold bg-red-50 px-1 rounded border border-red-200">
                        No Phone
                      </span>
                    )}
                  </div>

                  {/* Instagram with 1-click DM launcher */}
                  {currentLead.instagramUrl && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={currentLead.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-pink-600 hover:underline font-semibold"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        <span>IG Profile</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                      <button
                        type="button"
                        onClick={handleOpenInstagramDM}
                        className="px-2 py-0.5 rounded bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 active:scale-95 text-white text-[10px] font-bold flex items-center gap-1 shadow-2xs transition-all"
                        title="Copy tailored Instagram pitch and open direct message"
                      >
                        <Send className="w-2.5 h-2.5" />
                        <span>Send IG DM</span>
                      </button>
                    </div>
                  )}

                  {/* Website */}
                  <div className="flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-slate-400" />
                    <span>{currentLead.hasWebsite ? 'Has Website' : 'No Store Website'}</span>
                  </div>

                  {/* Email */}
                  {currentLead.email && (
                    <div className="flex items-center gap-1 text-slate-600">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span>{currentLead.email}</span>
                    </div>
                  )}

                  {/* Last Messaged indicator */}
                  {currentLead.lastContactedDate && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100/80 text-emerald-800 text-[10px] font-bold">
                      <Clock className="w-3 h-3" />
                      Messaged {new Date(currentLead.lastContactedDate).toLocaleDateString('en-NG')}
                    </span>
                  )}
                </div>

                {/* Expandable Notes & History Toggle */}
                {(currentLead.notes || currentLead.address || (currentLead.activityHistory && currentLead.activityHistory.length > 0)) && (
                  <div className="pt-1.5">
                    <button
                      type="button"
                      onClick={() => setShowDetails((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                    >
                      <FileText className="w-3 h-3 text-brand-orange" />
                      <span>{showDetails ? 'Hide Notes & Details' : 'Show Previous Notes & Details'}</span>
                      {showDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>

                    {showDetails && (
                      <div className="mt-2 p-2.5 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-700 space-y-1.5">
                        {currentLead.address && (
                          <div>
                            <strong className="text-slate-900">Address:</strong> {currentLead.address}
                          </div>
                        )}
                        {currentLead.notes && (
                          <div className="font-mono whitespace-pre-line bg-slate-50 p-2 rounded border border-slate-100">
                            {currentLead.notes}
                          </div>
                        )}
                        {currentLead.activityHistory && currentLead.activityHistory.length > 0 && (
                          <div className="text-[10px] text-slate-500">
                            <strong>Last Activity:</strong>{' '}
                            {currentLead.activityHistory[currentLead.activityHistory.length - 1].action}
                            {currentLead.activityHistory[currentLead.activityHistory.length - 1].notes
                              ? ` — ${currentLead.activityHistory[currentLead.activityHistory.length - 1].notes}`
                              : ''}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Badges / Scoring */}
              <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-medium">Readiness Score</div>
                  <div className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-200 inline-block">
                    {currentLead.qualification?.score || 0}/100
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-medium">Package Offer</div>
                  <div className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 inline-block">
                    {currentLead.recommendedPackage}
                  </div>
                </div>
              </div>
            </div>

            {/* Template & Pitch Workspace */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                {/* Tone Switcher Tabs */}
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200 overflow-x-auto">
                  <button
                    onClick={() => setPitchTone('naija_friendly')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all shrink-0 ${
                      pitchTone === 'naija_friendly'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    🇳🇬 Naija Friendly
                  </button>
                  <button
                    onClick={() => setPitchTone('roi_focused')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all shrink-0 ${
                      pitchTone === 'roi_focused'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    ⏱️ DM Relief & Time Saver
                  </button>
                  <button
                    onClick={() => setPitchTone('urgency_offer')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all shrink-0 ${
                      pitchTone === 'urgency_offer'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    🔥 3-Slot Urgent Offer
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAIPersonalize}
                    disabled={loadingAI}
                    className="px-2.5 py-1 rounded-md text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-500 hover:to-indigo-500 flex items-center gap-1 shadow-xs transition-all disabled:opacity-50"
                    title="Generate hyper-personalized AI hook for this specific lead"
                  >
                    <Sparkles className={`w-3 h-3 ${loadingAI ? 'animate-spin' : ''}`} />
                    <span>{loadingAI ? 'Generating...' : '✨ AI Personalize'}</span>
                  </button>

                  {/* Demo Store Selector */}
                  <div className="flex items-center gap-1.5 text-xs text-slate-600">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase">Demo:</span>
                    <select
                      value={selectedDemoId}
                      onChange={(e) => {
                        const chosen = DEMO_STORES.find((d) => d.id === e.target.value) || DEMO_STORES[0];
                        setSelectedDemoId(chosen.id);
                        const tracked = getTrackedDemoUrl(chosen, currentLead?._id);
                        setDemoUrl(tracked);
                        if (currentLead) {
                          setCustomPitchText(generatePitchForLead(currentLead, pitchTone, tracked));
                        }
                      }}
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900 shadow-2xs"
                    >
                      {DEMO_STORES.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Pitch Message Textarea */}
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={customPitchText}
                  onChange={(e) => setCustomPitchText(e.target.value)}
                  rows={8}
                  className="w-full rounded-xl border border-slate-200 p-3.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent font-sans leading-relaxed resize-none shadow-xs"
                  placeholder="Pitch message content..."
                />

                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <button
                    onClick={handleCopyPitch}
                    className="px-2 py-1 rounded-md bg-white/90 border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-white text-[11px] font-medium flex items-center gap-1 shadow-xs transition-colors backdrop-blur-xs"
                    title="Copy pitch message"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-600 font-bold">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Optional Quick Note */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Optional log note (e.g. 'Vendor responded to check back at 4pm')..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-800"
                />
                <button
                  type="button"
                  onClick={handleMarkContactedWithoutOpening}
                  disabled={savingStatus}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0"
                  title="Mark contacted in DB without opening WhatsApp tab"
                >
                  Mark Contacted Only
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Dispatch Action Bar */}
        {!isCompleted && currentLead && (
          <div className="bg-slate-50 border-t border-slate-200 px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
            {/* Keyboard Shortcuts Hint */}
            <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-500 font-mono">
              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">Enter</span> Send & Next
              <span className="text-slate-300">•</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">→</span> Skip
              <span className="text-slate-300">•</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">Esc</span> Close
            </div>

            {/* Main Action Buttons */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handlePrevious}
                disabled={currentIndex === 0}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>

              <button
                type="button"
                onClick={handleSkipNext}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 flex items-center gap-1 transition-colors shadow-xs"
              >
                Skip <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleSendAndNext}
                disabled={savingStatus || !waCleanPhone}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4 fill-white" />
                <span>Send WhatsApp & Next</span>
                <span className="hidden md:inline-block px-1.5 py-0.2 rounded bg-emerald-700/60 text-[10px] font-mono">
                  Enter ↵
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

