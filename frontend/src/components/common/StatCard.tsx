import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  highlight?: boolean;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  highlight = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border p-5 transition-all shadow-sm ${
        highlight
          ? 'bg-gradient-to-br from-brand-navy to-brand-navy-light text-white border-brand-navy'
          : 'bg-white border-slate-200/90 text-slate-900'
      } ${onClick ? 'cursor-pointer hover:border-brand-orange/60 hover:shadow-md active:scale-[0.99]' : ''}`}
    >
      <div className="flex items-center justify-between">
        <p className={`text-xs font-semibold uppercase tracking-wider ${highlight ? 'text-slate-300' : 'text-slate-500'}`}>
          {title}
        </p>
        <div
          className={`p-2 rounded-lg ${
            highlight ? 'bg-white/10 text-brand-orange' : 'bg-slate-100 text-brand-navy'
          }`}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3">
        <h4 className="text-2xl font-bold tracking-tight">{value}</h4>
        {(subtitle || trend) && (
          <div className="mt-1 flex items-center gap-2">
            {trend && (
              <span
                className={`text-xs font-medium px-1.5 py-0.5 rounded ${
                  trend.isPositive
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {trend.value}
              </span>
            )}
            {subtitle && (
              <span className={`text-xs ${highlight ? 'text-slate-300' : 'text-slate-500'}`}>
                {subtitle}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
