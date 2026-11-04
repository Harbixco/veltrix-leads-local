import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import {
  BarChart3,
  TrendingUp,
  MapPin,
  Target,
  ShoppingBag,
  DollarSign,
  RefreshCw,
  Sparkles,
  Award,
  Layers,
  ArrowRight,
  PieChart,
} from 'lucide-react';
import { getAnalyticsBreakdown } from '../../services/leadService';
import { AnalyticsBreakdown } from '../../types';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsBreakdown | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchBreakdown = async () => {
    try {
      setLoading(true);
      const res = await getAnalyticsBreakdown();
      setData(res);
    } catch (err) {
      console.error('Failed to load analytics breakdown:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBreakdown();
  }, []);

  const formatNaira = (val: number) => {
    return '₦' + val.toLocaleString('en-NG');
  };

  const funnelSteps = [
    { label: 'Discovered', count: data?.funnel.new ?? 0, color: 'bg-slate-400' },
    { label: 'Qualified', count: data?.funnel.qualified ?? 0, color: 'bg-blue-500' },
    { label: 'Contacted', count: data?.funnel.contacted ?? 0, color: 'bg-amber-500' },
    { label: 'Replied / Engaged', count: data?.funnel.replied ?? 0, color: 'bg-indigo-500' },
    { label: 'Meeting / Proposal', count: (data?.funnel.meeting ?? 0) + (data?.funnel.proposal ?? 0), color: 'bg-purple-500' },
    { label: 'Closed Won', count: data?.funnel.won ?? 0, color: 'bg-emerald-500' },
  ];

  const maxFunnel = Math.max(...funnelSteps.map((s) => s.count), 1);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Pipeline Analytics & Reporting</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent breakdown derived directly from prospect scoring and outreach pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="blue">Live Database Metrics</Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchBreakdown}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Pipeline Leads</p>
            <h3 className="text-xl font-bold text-slate-900">{data?.totalLeads ?? 0}</h3>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Gross Pipeline Value</p>
            <h3 className="text-xl font-bold text-slate-900">
              {data ? formatNaira(data.totalPipelineValue) : '₦0'}
            </h3>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">High Readiness Leads</p>
            <h3 className="text-xl font-bold text-slate-900">
              {data?.priorities.high ?? 0}{' '}
              <span className="text-xs font-normal text-slate-400">
                ({data && data.totalLeads > 0 ? Math.round((data.priorities.high / data.totalLeads) * 100) : 0}%)
              </span>
            </h3>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">Won Conversions</p>
            <h3 className="text-xl font-bold text-slate-900">
              {data?.funnel.won ?? 0} <span className="text-xs text-emerald-600 font-semibold">deals</span>
            </h3>
          </div>
        </div>
      </div>

      {/* Pipeline Funnel Velocity */}
      <Card
        title="Prospect Acquisition Funnel"
        description="Conversion progression from initial discovery to closed client store"
      >
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {funnelSteps.map((step, idx) => (
              <div
                key={step.label}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-2">
                  <span>Step {idx + 1}</span>
                  <span className={`w-2 h-2 rounded-full ${step.color}`} />
                </div>
                <div className="my-1">
                  <span className="text-2xl font-black text-slate-900">{step.count}</span>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">{step.label}</p>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2">
                  <div
                    className={`h-1.5 rounded-full ${step.color}`}
                    style={{ width: `${Math.max(6, Math.round((step.count / maxFunnel) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Industry & Geographic Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Industry Breakdown */}
        <Card
          title="Leads Discovered by Industry"
          description="Product-focused Nigerian retail segments in database"
        >
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading industries...</div>
          ) : !data?.industries || data.industries.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">No leads in database to chart.</div>
          ) : (
            <div className="space-y-3.5">
              {data.industries.map((ind) => (
                <div key={ind.industry} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-700 font-medium">
                    <span className="truncate max-w-[240px]">{ind.industry}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-slate-400 font-normal">{formatNaira(ind.potentialValue)}</span>
                      <strong className="text-slate-900 font-bold">{ind.count} leads</strong>
                      <span className="text-slate-400 text-[11px]">({ind.percentage}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-brand-orange h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(4, ind.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Geographic Density */}
        <Card
          title="Geographic Opportunity Density"
          description="Nigerian commercial centers ranked by qualified prospect volume"
        >
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading cities...</div>
          ) : !data?.cities || data.cities.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">No geographic distribution recorded yet.</div>
          ) : (
            <div className="space-y-3.5">
              {data.cities.map((city) => (
                <div key={city.city} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-700 font-medium">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                      <span className="font-semibold text-slate-900">{city.city}</span>
                      <span className="text-[10px] text-slate-400">Nigeria</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                        Avg Score: {city.avgScore} pts
                      </span>
                      <strong className="text-slate-900 font-bold">{city.count} leads</strong>
                      <span className="text-slate-400 text-[11px]">({city.percentage}%)</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-brand-navy h-2 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(4, city.percentage)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Package Match Distribution */}
      <Card
        title="Target E-Commerce Package Distribution"
        description="Recommended Veltrix Hub stores based on vendor catalog size and sales volume"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {data?.packages.map((pkg) => (
            <div
              key={pkg.name}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-sm text-slate-900">{pkg.name}</span>
                  <Badge
                    variant={
                      pkg.name.includes('Growth')
                        ? 'purple'
                        : pkg.name.includes('Business')
                        ? 'orange'
                        : 'blue'
                    }
                  >
                    {formatNaira(pkg.unitPrice)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {pkg.name.includes('Starter')
                    ? 'Instagram retailers needing WhatsApp checkout catalogue'
                    : pkg.name.includes('Business')
                    ? 'Expanding brands requiring Paystack gateway & custom domain'
                    : 'High-volume merchants with multi-category inventory'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-2xl font-black text-slate-900">{pkg.count}</span>
                  <span className="text-xs text-slate-500 ml-1">leads</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-700">{pkg.percentage}% of total</span>
                  <p className="text-[11px] text-slate-400">{formatNaira(pkg.count * pkg.unitPrice)} value</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
