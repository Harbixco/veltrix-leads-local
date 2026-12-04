import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { getDashboardMetrics } from '../../services/leadService';
import { SystemHealth } from '../../types';
import {
  Bell,
  LogOut,
  User as UserIcon,
  Database,
  CheckCircle2,
  AlertCircle,
  Menu,
  MessageSquare,
} from 'lucide-react';

interface TopbarProps {
  onToggleSidebar?: () => void;
  onOpenMobileMenu?: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar, onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [followUpsCount, setFollowUpsCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    const fetchHealth = async () => {
      try {
        const [healthData, metricsData] = await Promise.all([
          authService.checkHealth(),
          getDashboardMetrics().catch(() => null),
        ]);
        if (isMounted) {
          setHealth(healthData);
          if (metricsData) {
            setFollowUpsCount(metricsData.followUpsDue || 0);
          }
        }
      } catch (err) {
        if (isMounted) setHealth(null);
      }
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between z-20">
      {/* Left side: Mobile Toggle & Brand */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onOpenMobileMenu || onToggleSidebar}
          className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
          title="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="md:hidden flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-brand-orange text-white flex items-center justify-center font-black text-xs shadow-xs">
            V
          </div>
          <span className="hidden sm:inline font-extrabold text-xs tracking-wider text-slate-900">
            VELTRIX <span className="text-brand-orange">LEADS</span>
          </span>
        </div>
      </div>

      {/* Right side: WhatsApp Follow Up Quick Tab, Notifications, User Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate('/whatsapp-follow-up')}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-xs font-bold shadow-xs transition-all active:scale-98"
          title="View WhatsApp contacts you already messaged"
        >
          <MessageSquare className="w-3.5 h-3.5 fill-white shrink-0" />
          <span className="whitespace-nowrap">WhatsApp Follow Up</span>
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {followUpsCount > 0 && (
              <span className="absolute top-1 right-1 px-1 min-w-[16px] h-4 rounded-full bg-brand-orange text-white text-[9px] font-bold flex items-center justify-center">
                {followUpsCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {notifOpen && (
            <div
              className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50 animate-in fade-in slide-in-from-top-2 text-xs"
              onMouseLeave={() => setNotifOpen(false)}
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">Notifications</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                  {followUpsCount} alerts
                </span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {followUpsCount > 0 ? (
                  <div
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/follow-ups');
                    }}
                    className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 cursor-pointer hover:bg-amber-100/70 transition-colors"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                      <span>{followUpsCount} Follow-ups Due</span>
                    </div>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Prospects are awaiting scheduled re-contact. Click to view queue.
                    </p>
                  </div>
                ) : (
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Follow-up schedule is all clear for today!</span>
                  </div>
                )}

                <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600 flex items-center gap-2">
                  <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>MongoDB Atlas connection is live and healthy.</span>
                </div>
              </div>

              <div className="pt-2 mt-2 border-t border-slate-100 text-center">
                <button
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/follow-ups');
                  }}
                  className="text-brand-orange font-semibold text-[11px] hover:underline"
                >
                  Go to Follow-Up Queue →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-brand-navy text-white flex items-center justify-center font-semibold text-xs border border-brand-orange/40">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-slate-800 leading-tight">
                {user?.name || 'Veltrix Admin'}
              </span>
              <span className="text-[10px] text-slate-500 capitalize">
                {user?.role ? user.role.replace('_', ' ') : 'Administrator'}
              </span>
            </div>
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-2"
              onMouseLeave={() => setDropdownOpen(false)}
            >
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                <div className="mt-1">
                  <span className="inline-block text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-brand-orange-light text-brand-orange">
                    {user?.role || 'admin'}
                  </span>
                </div>
              </div>

              <div className="py-1">
                <div className="px-4 py-1.5 text-xs text-slate-600 flex items-center gap-2">
                  <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                  <span>Authorized Session</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
