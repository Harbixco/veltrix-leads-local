import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import {
  Send,
  Phone,
  MessageSquare,
  Sparkles,
  ExternalLink,
  ChevronRight,
  MoreVertical,
} from 'lucide-react';
import { Lead, LeadStatus } from '../../types';

interface LeadKanbanBoardProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onStatusChange: (leadId: string, status: string) => void;
}

const KANBAN_STAGES: Array<{ status: LeadStatus; label: string; color: string }> = [
  { status: 'New', label: 'New In CRM', color: 'border-slate-300 bg-slate-50' },
  { status: 'Qualified', label: 'Qualified', color: 'border-blue-300 bg-blue-50/40' },
  { status: 'Contacted', label: 'Pitch Sent', color: 'border-amber-300 bg-amber-50/40' },
  { status: 'Replied', label: 'Engaged / Replied', color: 'border-indigo-300 bg-indigo-50/40' },
  { status: 'Proposal Sent', label: 'Proposal Sent', color: 'border-purple-300 bg-purple-50/40' },
  { status: 'Won', label: 'Closed Won 🎉', color: 'border-emerald-400 bg-emerald-50/50' },
];

export const LeadKanbanBoard: React.FC<LeadKanbanBoardProps> = ({
  leads,
  onSelectLead,
  onStatusChange,
}) => {
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 overflow-x-auto pb-4">
      {KANBAN_STAGES.map((col) => {
        const columnLeads = leads.filter((l) => {
          if (col.status === 'Qualified') {
            return l.status === 'Qualified' || l.status === 'Researching';
          }
          if (col.status === 'Replied') {
            return l.status === 'Replied' || l.status === 'Interested';
          }
          if (col.status === 'Proposal Sent') {
            return l.status === 'Proposal Sent' || l.status === 'Meeting Scheduled';
          }
          return l.status === col.status;
        });

        return (
          <div
            key={col.status}
            className={`flex flex-col rounded-xl border ${col.color} p-3 min-w-[240px] max-h-[75vh] flex-1`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
              <span className="font-bold text-xs text-slate-800 uppercase tracking-wider">
                {col.label}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white text-slate-700 text-xs font-bold shadow-xs border border-slate-200">
                {columnLeads.length}
              </span>
            </div>

            {/* Column Cards */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
              {columnLeads.length === 0 ? (
                <div className="py-8 text-center text-[11px] text-slate-400 italic">No prospects</div>
              ) : (
                columnLeads.map((lead) => {
                  const score = lead.qualification?.score || 0;
                  const phoneFormatted = lead.phone ? lead.phone.replace(/[^0-9]/g, '') : '';
                  const waUrl = phoneFormatted ? `https://wa.me/${phoneFormatted}` : null;

                  return (
                    <div
                      key={lead._id}
                      onClick={() => onSelectLead(lead)}
                      className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs hover:shadow-md hover:border-slate-300 transition-all cursor-pointer space-y-2 group"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs leading-snug group-hover:text-brand-orange transition-colors">
                            {lead.businessName}
                          </h4>
                          {lead.demoViewsCount && lead.demoViewsCount > 0 ? (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white inline-flex items-center gap-0.5 shadow-2xs animate-pulse mt-0.5">
                              🔥 Viewed Demo ({lead.demoViewsCount}x)
                            </span>
                          ) : null}
                        </div>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[10px] font-bold shrink-0 ${
                            score >= 70
                              ? 'bg-emerald-100 text-emerald-800'
                              : score >= 45
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {score}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 truncate">{lead.industry}</p>
                      <div className="text-[10px] text-slate-400">{lead.city}, Nigeria</div>

                      <div className="pt-1 flex items-center justify-between border-t border-slate-100">
                        <Badge
                          variant={
                            lead.recommendedPackage === 'Growth Store'
                              ? 'purple'
                              : lead.recommendedPackage === 'Business Store'
                              ? 'orange'
                              : 'blue'
                          }
                        >
                          {lead.recommendedPackage.replace(' Store', '')}
                        </Badge>

                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded text-emerald-600 hover:bg-emerald-50"
                              title="WhatsApp"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            onClick={() => navigate(`/outreach?leadId=${lead._id}`)}
                            className="p-1 rounded text-slate-400 hover:text-brand-orange hover:bg-orange-50 transition-colors"
                            title="Pitch"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>

                          <select
                            value={lead.status}
                            onChange={(e) => onStatusChange(lead._id, e.target.value)}
                            className="text-[10px] bg-slate-50 border border-slate-200 rounded px-1 py-0.5 text-slate-700"
                          >
                            {KANBAN_STAGES.map((s) => (
                              <option key={s.status} value={s.status}>
                                Move: {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
