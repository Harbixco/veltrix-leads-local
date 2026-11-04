import React, { useState } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Settings, Shield, Key, Sliders, DollarSign, Database, Check } from 'lucide-react';
import { toast } from 'sonner';

export const SettingsPage: React.FC = () => {
  const [starterPrice, setStarterPrice] = useState(() => localStorage.getItem('veltrix_price_starter') || '85000');
  const [businessPrice, setBusinessPrice] = useState(() => localStorage.getItem('veltrix_price_business') || '180000');
  const [growthPrice, setGrowthPrice] = useState(() => localStorage.getItem('veltrix_price_growth') || '300000');

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('veltrix_price_starter', starterPrice);
    localStorage.setItem('veltrix_price_business', businessPrice);
    localStorage.setItem('veltrix_price_growth', growthPrice);
    toast.success('Package pricing rules updated & persisted successfully');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Settings & Governance</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure company identity, package pricing, qualification rules, and external credentials
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Company Profile Card */}
        <Card title="Company Profile" description="Verified company details applied to all pitches">
          <div className="space-y-3 text-xs">
            <div>
              <span className="font-semibold text-slate-700">Company Name:</span>
              <p className="text-slate-900 font-medium">Veltrix Hub</p>
            </div>
            <div>
              <span className="font-semibold text-slate-700">Official Website:</span>
              <p className="text-brand-royal font-medium">https://veltrixhub.ng</p>
            </div>
            <div>
              <span className="font-semibold text-slate-700">Official Contact Email:</span>
              <p className="text-slate-900 font-medium">officialveltrixhub@gmail.com</p>
            </div>
            <div>
              <span className="font-semibold text-slate-700">Primary Market:</span>
              <p className="text-slate-900 font-medium">Nigeria (Lagos, Abuja, Ibadan, Osogbo & Nationally)</p>
            </div>
          </div>
        </Card>

        {/* Package Pricing Matrix */}
        <Card
          title="E-Commerce Package Pricing"
          description="Introductory package offers applied to automated recommendations"
        >
          <form onSubmit={handleSavePricing} className="space-y-3">
            <Input
              label="Starter Store (₦)"
              value={starterPrice}
              onChange={(e) => setStarterPrice(e.target.value)}
              helperText="Target: Instagram vendors needing product catalogue & WhatsApp checkout"
            />
            <Input
              label="Business Store (₦)"
              value={businessPrice}
              onChange={(e) => setBusinessPrice(e.target.value)}
              helperText="Target: Growing brands needing cart, checkout & Paystack gateway"
            />
            <Input
              label="Growth Store (₦)"
              value={growthPrice}
              onChange={(e) => setGrowthPrice(e.target.value)}
              helperText="Target: Established merchants requiring accounts, coupons & analytics"
            />
            <Button type="submit" variant="primary" size="sm" icon={<Check className="w-3.5 h-3.5" />}>
              Save Package Pricing
            </Button>
          </form>
        </Card>

        {/* External Service Credential Status */}
        <Card
          title="External Integrations Status"
          description="Managed securely on backend; never exposed to frontend code"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
              <div>
                <p className="text-xs font-semibold text-slate-800">Google Places API</p>
                <p className="text-[11px] text-slate-500">Business discovery & contact data</p>
              </div>
              <Badge variant="yellow">Configured via .env</Badge>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
              <div>
                <p className="text-xs font-semibold text-slate-800">Hunter.io API</p>
                <p className="text-[11px] text-slate-500">Domain search & email verification</p>
              </div>
              <Badge variant="yellow">Configured via .env</Badge>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50">
              <div>
                <p className="text-xs font-semibold text-slate-800">MongoDB Database</p>
                <p className="text-[11px] text-slate-500">Lead and contact data persistence</p>
              </div>
              <Badge variant="green">Active</Badge>
            </div>
          </div>
        </Card>

        {/* Lead Scoring Rules Configuration */}
        <Card
          title="Lead Qualification Scoring Weight Matrix"
          description="Transparent, deterministic criteria (100 pts max)"
        >
          <div className="space-y-2 text-xs">
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span>No functional online store (Instagram only):</span>
              <span className="font-bold text-brand-navy">40 pts</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span>Existing store with clear UX/checkout problems:</span>
              <span className="font-bold text-brand-navy">20 pts</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span>Active product-focused social media presence:</span>
              <span className="font-bold text-brand-navy">25 pts</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span>Suitable product catalogue available:</span>
              <span className="font-bold text-brand-navy">20 pts</span>
            </div>
            <div className="flex justify-between p-2 rounded bg-slate-50">
              <span>Public business contact verified:</span>
              <span className="font-bold text-brand-navy">15 pts</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
