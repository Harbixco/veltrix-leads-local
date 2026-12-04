import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Compass,
  Users,
  Send,
  CalendarCheck,
  MessageSquare,
} from 'lucide-react';
import { getDashboardMetrics } from '../../services/leadService';

export const MobileBottomNav: React.FC = () => {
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
    { name: 'Leads', path: '/leads', icon: Users },
    { name: 'Discovery', path: '/discovery', icon: Compass },
    { name: 'WhatsApp Follow Up', path: '/whatsapp-follow-up', icon: MessageSquare },
    { name: 'Outreach', path: '/outreach', icon: Send },
    { name: 'Follow-ups', path: '/follow-ups', icon: CalendarCheck, badge: followUpsDue },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 py-1.5 flex items-stretch justify-around shadow-lg">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex-1 min-w-0 flex flex-col items-center justify-center py-1 px-0.5 rounded-xl transition-all relative ${
                isActive
                  ? item.path === '/whatsapp-follow-up'
                    ? 'text-emerald-700 font-bold'
                    : 'text-brand-orange font-bold'
                  : 'text-slate-500 hover:text-slate-900 font-medium'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="relative">
                  <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1 -right-2 px-1 min-w-[14px] h-3.5 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center animate-pulse shadow-xs">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[9px] mt-0.5 leading-[1.1] text-center tracking-tight break-words max-w-full">
                  {item.name}
                </span>
                {isActive && (
                  <span
                    className={`w-1 h-1 rounded-full mt-0.5 ${
                      item.path === '/whatsapp-follow-up' ? 'bg-emerald-600' : 'bg-brand-orange'
                    }`}
                  />
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
};

