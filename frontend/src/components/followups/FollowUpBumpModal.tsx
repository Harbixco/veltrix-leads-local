import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  MessageSquare,
  Clock,
  Sparkles,
  Check,
  Copy,
  ExternalLink,
  Phone,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { Lead } from '../../types';
import { recordFollowUp } from '../../services/leadService';
import { formatNigerianWhatsAppNumber, getDisplayPhoneNumber } from '../../utils/phoneUtils';
import { getBestDemoForLead, getTrackedDemoUrl } from '../../config/demoStores';
import { cleanInstagramHandle, getInstagramDMUrl, generateInstagramDMPitch } from '../../utils/instagramUtils';

interface FollowUpBumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onFollowUpComplete: (updatedLead?: Lead) => void;
}

type TouchType = 'touch2' | 'touch3' | 'flash_offer' | 'custom';

export const FollowUpBumpModal: React.FC<FollowUpBumpModalProps> = ({
  isOpen,
  onClose,
  lead,
  onFollowUpComplete,
}) => {
  const [touchType, setTouchType] = useState<TouchType>('touch2');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [autoScheduleNext, setAutoScheduleNext] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [customNote, setCustomNote] = useState('');

  // Generate templates based on touch type & matched demo
  useEffect(() => {
    if (!lead) return;
    const bizName = lead.businessName || 'there';
    const bestDemo = getBestDemoForLead(lead.industry, lead.businessName);
    const demoUrl = getTrackedDemoUrl(bestDemo, lead._id);
    const pkg = lead.recommendedPackage || bestDemo.recommendedPackage;

    if (touchType === 'touch2') {
      setMessage(
        `Hello ${bizName}! 👋 Abiodun here from Veltrix Hub (https://veltrixhub.ng).\n\nJust following up to make sure you had a chance to check out the live demo store we prepared for your brand:\n👉 ${demoUrl}\n\nDid you have any questions about how the Paystack card checkout or automated WhatsApp order notifications work for your store?\n\nBest regards,\nAbiodun — Veltrix Hub`
      );
      setAutoScheduleNext(true);
    } else if (touchType === 'touch3') {
      setMessage(
        `Hello ${bizName}! 👋 Hope you're having a productive week.\n\nWe're currently onboarding 3 boutique stores this week for our ${pkg} setup, which comes with:\n• Free .com.ng custom domain\n• Automated Paystack card & transfer payments\n• Zero manual DM back-and-forth for orders\n\nLive demo store:\n👉 ${demoUrl}\n\nWe have 2 setup slots left before Friday. Would you like us to lock in a slot for ${bizName}?\n\nWarm regards,\nAbiodun Kayode — Veltrix Hub (https://veltrixhub.ng)`
      );
      setAutoScheduleNext(false);
    } else if (touchType === 'flash_offer') {
      setMessage(
        `Hello ${bizName}! 👋 Hope sales are soaring this week!\n\nWe're launching a limited Weekend Flash Offer for selected Nigerian retail brands:\n🎁 FREE .com.ng custom domain registration\n🎁 FREE logo refresh & Instagram bio store link banner\n🎁 Automated Paystack card payments & instant WhatsApp customer receipts\n\nSee how smooth the live store experience is:\n👉 ${demoUrl}\n\nCan I lock in one of the 3 promotional slots for ${bizName} before Sunday?\n\nWarm regards,\nAbiodun — Veltrix Hub (https://veltrixhub.ng)`
      );
      setAutoScheduleNext(false);
    } else {
      setMessage(
        `Hi ${bizName}! Just checking in from Veltrix Hub to see how things are going with your orders this week. Did you get a chance to review our online store proposal?\n👉 ${demoUrl}`
      );
      setAutoScheduleNext(false);
    }
  }, [lead, touchType]);

  if (!isOpen || !lead) return null;

  const waPhone = formatNigerianWhatsAppNumber(lead.phone);
  const displayPhone = getDisplayPhoneNumber(lead.phone);

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    toast.success('Follow-up message copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInstagramDispatch = async () => {
    if (!lead) return;
    const igHandle = cleanInstagramHandle(lead.instagramUrl || lead.businessName);
    if (!igHandle) {
      toast.error('No Instagram handle found for this vendor');
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      toast.success(`📱 Follow-up copied! Opening @${igHandle} Instagram DM...`);
    } catch {
      toast.info(`Opening @${igHandle} Instagram DM...`);
    }
    window.open(getInstagramDMUrl(igHandle), '_blank', 'noopener,noreferrer');
    await handleDispatch(false);
  };

  const handleDispatch = async (openWhatsApp = true) => {
    if (!waPhone && openWhatsApp) {
      toast.error('No valid Nigerian phone number found for this lead');
      return;
    }

    try {
      setSubmitting(true);

      // 1. Open WhatsApp Web if requested
      if (openWhatsApp && waPhone) {
        const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
        window.open(waUrl, '_blank');
      }

      // 2. Persist follow-up completion & auto-schedule next touchpoint
      const notePayload = customNote.trim() || undefined;
      const updatedLead = await recordFollowUp(lead._id, {
        touchType,
        notes: notePayload,
        autoScheduleNext: touchType === 'touch2' ? autoScheduleNext : false,
      });

      const nextMessage =
        touchType === 'touch2' && autoScheduleNext
          ? `Dispatched Touch 2 & automatically scheduled Touch 3 (Day 5) in 3 days!`
          : `Follow-up logged successfully!`;

      toast.success(nextMessage);
      onFollowUpComplete(updatedLead);
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record follow-up');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Zap className="w-4 h-4 fill-emerald-400" />
            </span>
            <div>
              <h3 className="text-sm font-bold tracking-tight">1-Click Follow-Up Dispatcher</h3>
              <p className="text-[11px] text-slate-400">
                Automated multi-touch follow-ups for {lead.businessName}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lead Spotlight Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">{lead.businessName}</span>
              <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                {lead.status}
              </span>
              <span className="px-2 py-0.2 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {lead.recommendedPackage}
              </span>
              {lead.demoViewsCount && lead.demoViewsCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center gap-1 shadow-xs animate-pulse">
                  🔥 Opened Demo ({lead.demoViewsCount}x)
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-3 text-slate-500 text-[11px] mt-0.5">
              <span>{lead.city}, Nigeria</span>
              <span>•</span>
              <span className="font-mono text-slate-700 font-medium flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-600" /> {displayPhone}
              </span>
            </div>
          </div>

          {lead.nextFollowUpDate && (
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Scheduled For</span>
              <span className="font-semibold text-slate-800 text-xs">
                {new Date(lead.nextFollowUpDate).toLocaleDateString('en-NG', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Touch Selector Tabs */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
              Select Follow-up Sequence Touchpoint:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setTouchType('touch2')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  touchType === 'touch2'
                    ? 'border-emerald-500 bg-emerald-50/60 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center gap-1">
                  <span>🔵 Touch 2 (48h)</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  Soft check-in on demo store & Paystack questions
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTouchType('touch3')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  touchType === 'touch3'
                    ? 'border-purple-500 bg-purple-50/60 ring-2 ring-purple-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center gap-1">
                  <span>🟣 Touch 3 (Day 5)</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  Urgency offer for weekly setup slot + free domain
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTouchType('flash_offer')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  touchType === 'flash_offer'
                    ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center gap-1">
                  <span>⚡ Flash Offer</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  14d re-activation: Free domain + logo refresh promo
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTouchType('custom')}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  touchType === 'custom'
                    ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="font-bold text-xs text-slate-900 flex items-center gap-1">
                  <span>✏️ Custom Bump</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                  Manual message or call notes
                </div>
              </button>
            </div>
          </div>

          {/* Editable Pitch Area */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                WhatsApp Bump Message:
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <textarea
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent leading-relaxed resize-none font-sans shadow-xs"
            />
          </div>

          {/* Touch 2 Auto-schedule Checkbox */}
          {touchType === 'touch2' && (
            <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 flex items-start gap-2.5">
              <input
                type="checkbox"
                id="autoSchedule"
                checked={autoScheduleNext}
                onChange={(e) => setAutoScheduleNext(e.target.checked)}
                className="mt-0.5 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
              <label htmlFor="autoSchedule" className="text-xs text-emerald-950 font-medium cursor-pointer">
                <span className="font-bold">Auto-schedule Touch 3 (Day 5 Urgency) in 3 days</span>
                <span className="block text-[11px] text-emerald-700 mt-0.5">
                  If the vendor doesn't reply to this bump, the CRM will automatically remind you on Day 5 with the urgency offer.
                </span>
              </label>
            </div>
          )}

          {/* Optional Log Note */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Optional Internal Log Note:
            </label>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="e.g. Sent via WhatsApp Web. Vendor saw the message immediately."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 border-t border-slate-200 px-4 sm:px-5 py-3.5 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => handleDispatch(false)}
            disabled={submitting}
            className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            title="Record that this follow-up was completed without opening WhatsApp"
          >
            Log Completed Only
          </button>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {lead.instagramUrl && (
              <button
                type="button"
                onClick={handleInstagramDispatch}
                disabled={submitting}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 active:scale-98 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all"
                title="Record follow-up and open Instagram Direct Message"
              >
                <Send className="w-3 h-3" />
                <span>IG DM Bump</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleDispatch(true)}
              disabled={submitting || !waPhone}
              className="flex-1 sm:flex-initial px-4 sm:px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5 fill-white" />
              <span>{submitting ? 'Dispatching...' : 'Send WhatsApp Bump & Save'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

