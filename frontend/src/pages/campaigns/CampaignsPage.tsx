import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import {
  Layers,
  Plus,
  Sparkles,
  MapPin,
  Target,
  Send,
  Users,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { getLeads } from '../../services/leadService';
import { TARGET_LOCATION_GROUPS } from '../../config/nigerianLocations';

interface CampaignItem {
  id: string;
  name: string;
  location: string;
  industry: string;
  package: string;
  demoUrl: string;
  status: 'Active' | 'Draft' | 'Completed';
  leadsCount?: number;
}

const DEFAULT_CAMPAIGNS: CampaignItem[] = [
  {
    id: 'camp_lagos_fashion',
    name: 'Lagos Boutique & Fashion Retailers',
    location: 'Lagos',
    industry: 'Fashion and clothing businesses',
    package: 'Starter Store (₦85,000)',
    demoUrl: 'https://www.veltrixhub.ng/demos/gadgets',
    status: 'Active',
  },
  {
    id: 'camp_abuja_perfumes',
    name: 'Abuja Perfume & Fragrance Sellers',
    location: 'Abuja',
    industry: 'Perfume sellers',
    package: 'Business Store (₦180,000)',
    demoUrl: 'https://www.veltrixhub.ng/demos/gadgets',
    status: 'Active',
  },
  {
    id: 'camp_cosmetics_nationwide',
    name: 'Nationwide Cosmetics, Hair & Beauty Brands',
    location: 'Lagos',
    industry: 'Cosmetics and beauty businesses',
    package: 'Business Store (₦180,000)',
    demoUrl: 'https://www.veltrixhub.ng/demos/gadgets',
    status: 'Active',
  },
];

export const CampaignsPage: React.FC = () => {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() => {
    const saved = localStorage.getItem('veltrix_custom_campaigns');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return DEFAULT_CAMPAIGNS;
  });

  const [leadCounts, setLeadCounts] = useState<Record<string, number>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    location: 'Lagos',
    industry: 'Fashion and clothing businesses',
    package: 'Starter Store (₦85,000)',
    demoUrl: 'https://veltrixhub.ng/demos/fashion',
    status: 'Active' as const,
  });

  useEffect(() => {
    // Fetch live counts for campaigns
    const fetchLeadCounts = async () => {
      try {
        const counts: Record<string, number> = {};
        for (const camp of campaigns) {
          const res = await getLeads({
            city: camp.location !== 'All' ? camp.location : undefined,
            industry: camp.industry,
            limit: 1,
          });
          counts[camp.id] = res.pagination.total;
        }
        setLeadCounts(counts);
      } catch (err) {
        console.error('Failed to fetch campaign lead counts:', err);
      }
    };
    fetchLeadCounts();
  }, [campaigns]);

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Campaign name is required');
      return;
    }

    const newCamp: CampaignItem = {
      id: `camp_${Date.now()}`,
      name: formData.name.trim(),
      location: formData.location,
      industry: formData.industry,
      package: formData.package,
      demoUrl: formData.demoUrl,
      status: formData.status,
    };

    const updated = [newCamp, ...campaigns];
    setCampaigns(updated);
    localStorage.setItem('veltrix_custom_campaigns', JSON.stringify(updated));
    toast.success('Campaign created successfully!');
    setIsModalOpen(false);
    setFormData({
      name: '',
      location: 'Lagos',
      industry: 'Fashion and clothing businesses',
      package: 'Starter Store (₦85,000)',
      demoUrl: 'https://veltrixhub.ng/demos/fashion',
      status: 'Active',
    });
  };

  const handleDeleteCampaign = (id: string) => {
    const updated = campaigns.filter((c) => c.id !== id);
    setCampaigns(updated);
    localStorage.setItem('veltrix_custom_campaigns', JSON.stringify(updated));
    toast.success('Campaign deleted');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Campaign Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Group prospects by industry, location, and tailored e-commerce demo to execute systematic outreach
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
          New Campaign
        </Button>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((camp) => {
          const totalEnrolled = leadCounts[camp.id] ?? 0;

          return (
            <Card
              key={camp.id}
              title={camp.name}
              action={<Badge variant={camp.status === 'Active' ? 'green' : 'orange'}>{camp.status}</Badge>}
            >
              <div className="space-y-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium text-slate-800">{camp.location}, Nigeria</span>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="w-3.5 h-3.5 text-slate-400" />
                  <span>{camp.industry}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-brand-orange" />
                  <span className="font-semibold text-slate-900">{camp.package}</span>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between font-semibold">
                  <span className="text-slate-500">Matching Leads in CRM:</span>
                  <span className="text-slate-900 text-sm font-bold bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {totalEnrolled} prospects
                  </span>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate('/outreach')}
                    icon={<Send className="w-3.5 h-3.5" />}
                  >
                    Start Outreach
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/leads')}
                    icon={<Users className="w-3.5 h-3.5" />}
                  >
                    View Leads
                  </Button>

                  {camp.id.startsWith('camp_') && camp.id !== 'camp_lagos_fashion' && (
                    <button
                      onClick={() => handleDeleteCampaign(camp.id)}
                      className="p-2 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                      title="Delete Campaign"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* New Campaign Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Target Campaign</h3>
                <p className="text-xs text-slate-500">Group outreach efforts by geography and industry</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-3 text-xs">
              <Input
                label="Campaign Name"
                placeholder="e.g. Lekki Boutique Vendors Acquisition"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Target City / State
                </label>
                <select
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-900"
                >
                  {TARGET_LOCATION_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((opt) => (
                        <option key={`${group.label}-${opt.value}`} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Target Industry
                </label>
                <select
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-900"
                >
                  <option value="Fashion and clothing businesses">Fashion and clothing businesses</option>
                  <option value="Perfume sellers">Perfume sellers</option>
                  <option value="Cosmetics and beauty businesses">Cosmetics and beauty businesses</option>
                  <option value="Shoe and bag retailers">Shoe and bag retailers</option>
                  <option value="Phone and gadget sellers">Phone and gadget sellers</option>
                  <option value="Jewellery and accessories businesses">Jewellery and accessories businesses</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Promoted Package
                </label>
                <select
                  value={formData.package}
                  onChange={(e) => setFormData({ ...formData, package: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 p-2 text-xs text-slate-900"
                >
                  <option value="Starter Store (₦85,000)">Starter Store (₦85,000)</option>
                  <option value="Business Store (₦180,000)">Business Store (₦180,000)</option>
                  <option value="Growth Store (₦300,000)">Growth Store (₦300,000)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Create Campaign
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
