import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Users,
  Send,
  CalendarCheck,
  Layers,
  FolderGit2,
  Settings,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  MessageSquare,
} from 'lucide-react';
import { getDashboardMetrics } from '../../services/leadService';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggle,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [followUpsDue, setFollowUpsDue] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const fetchFollowUps = async () => {
      try {
        const metrics = await getDashboardMetrics();
        if (isMounted && metrics && typeof metrics.followUpsDue === 'number') {
          setFollowUpsDue(metrics.followUpsDue);
        }
      } catch {
        // silent
      }
    };
    fetchFollowUps();
    const interval = setInterval(fetchFollowUps, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Discovery', path: '/discovery', icon: Compass },
    { name: 'Leads', path: '/leads', icon: Users },
    { name: 'Outreach', path: '/outreach', icon: Send },
    { name: 'Follow-ups', path: '/follow-ups', icon: CalendarCheck, badge: followUpsDue },
    { name: 'WhatsApp Follow Up', path: '/whatsapp-follow-up', icon: MessageSquare },
    { name: 'Campaigns', path: '/campaigns', icon: Layers },
    { name: 'Demos', path: '/demos', icon: FolderGit2 },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const renderNavLinks = (isMobile = false) => (
    <nav className="p-3 space-y-1 mt-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={() => {
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-brand-orange text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              } ${!isMobile && collapsed ? 'justify-center px-0' : ''}`
            }
            title={!isMobile && collapsed ? item.name : undefined}
          >
            <div className="relative shrink-0">
              <Icon className="w-4 h-4 transition-transform group-hover:scale-105" />
              {(!isMobile && collapsed) && item.badge && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-brand-navy animate-pulse" />
              )}
            </div>
            {(isMobile || !collapsed) && (
              <div className="flex items-center justify-between flex-1">
                <span>{item.name}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white shadow-xs animate-pulse">
                    {item.badge}
                  </span>
                ) : null}
              </div>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* 1. Desktop Fixed Sidebar */}
      <aside
        className={`hidden md:flex bg-brand-navy text-white flex-col justify-between transition-all duration-300 border-r border-slate-800 z-30 select-none ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Brand header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
            {!collapsed ? (
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-8 h-8 rounded-lg bg-brand-orange flex items-center justify-center font-black text-white text-base shadow-sm shrink-0">
                  V
                </div>
                <span className="font-bold text-sm tracking-wide text-white">
                  VELTRIX <span className="text-brand-orange">LEADS</span>
                </span>
              </div>
            ) : (
              <div className="mx-auto w-8 h-8 rounded-lg bg-brand-orange flex items-center justify-center font-black text-white text-base shadow-sm">
                V
              </div>
            )}

            <button
              onClick={onToggle}
              className={`p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors ${
                collapsed ? 'hidden' : 'block'
              }`}
              title="Collapse Sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Links */}
          {renderNavLinks(false)}
        </div>

        {/* Bottom info */}
        <div className="p-3 border-t border-white/10">
          {collapsed ? (
            <button
              onClick={onToggle}
              className="w-full flex justify-center p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Expand Sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <a
              href="https://veltrixhub.ng"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-xs text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              <span className="truncate">veltrixhub.ng</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-1 opacity-70" />
            </a>
          )}
        </div>
      </aside>

      {/* 2. Mobile Drawer Navigation */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden animate-in fade-in duration-200">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />

          {/* Drawer content */}
          <div className="relative w-72 max-w-[85vw] h-full bg-brand-navy text-white flex flex-col justify-between shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            <div>
              {/* Header */}
              <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-orange flex items-center justify-center font-black text-white text-base shadow-sm">
                    V
                  </div>
                  <span className="font-bold text-sm tracking-wide text-white">
                    VELTRIX <span className="text-brand-orange">LEADS</span>
                  </span>
                </div>
                <button
                  onClick={onCloseMobile}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Links */}
              {renderNavLinks(true)}
            </div>

            {/* Bottom link */}
            <div className="p-4 border-t border-white/10 space-y-3">
              <a
                href="https://veltrixhub.ng"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between text-xs text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
              >
                <span>Veltrix Hub Nigeria</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
