import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import {
  ExternalLink,
  ShoppingBag,
  Smartphone,
  ShieldCheck,
  Plus,
  Copy,
  Check,
  Sparkles,
  X,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

interface DemoItem {
  id: string;
  name: string;
  industry: string;
  package: string;
  url: string;
  highlights: string[];
}

const DEFAULT_DEMOS: DemoItem[] = [
  {
    id: 'demo_fashion_wigs',
    name: 'ShopEase – Luxury Fashion, Wigs & Boutique Demo',
    industry: 'Fashion, Wigs, Hair, Boutique & Apparel',
    package: 'Starter Store (₦85,000) / Business (₦180,000)',
    url: 'https://www.veltrixhub.ng/demos/fashion',
    highlights: [
      'Wig length, texture & dress size variant selectors',
      'Paystack card payments & direct transfer checkout',
      'Automated delivery fee calculation by Nigerian state',
      'Direct WhatsApp order notifications with customer order summary',
      'Mobile-first responsive design & verified trust badges',
    ],
  },
  {
    id: 'demo_tech_gadgets',
    name: 'TechHub – Phones, Laptops & Gadgets Demo',
    industry: 'Phones, Laptops, Gadgets & Electronics',
    package: 'Business Store (₦180,000) / Growth (₦300,000)',
    url: 'https://www.veltrixhub.ng/demos/tech-gadgets',
    highlights: [
      'Device condition grades (Brand New, UK-Used, Open Box)',
      'Built-in IMEI device & warranty verification portal',
      'Real-time order delivery tracking page (/tracking)',
      'Specifications breakdown & storage variant selectors',
      'Automated checkout with Paystack & WhatsApp notifications',
    ],
  },
  {
    id: 'demo_perfumes_scents',
    name: 'LuxeScent – Designer Perfumes & Fragrances Demo',
    industry: 'Perfumes, Scents, Fragrances & Cosmetics',
    package: 'Starter Store (₦85,000)',
    url: 'https://www.veltrixhub.ng/demos/fashion',
    highlights: [
      'Fragrance notes showcase (Top, Heart & Base notes)',
      'Bottle volume options (30ml, 50ml, 100ml)',
      'Gift packaging & scent combo bundling options',
      'Instant WhatsApp order & Paystack card payments',
    ],
  },
];

export const DemoLibraryPage: React.FC = () => {
  const [demos, setDemos] = useState<DemoItem[]>(() => {
    const saved = localStorage.getItem('veltrix_custom_demos');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return DEFAULT_DEMOS;
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    industry: 'Fashion and Clothing',
    package: 'Starter Store (₦85,000)',
    url: 'https://veltrixhub.ng/demos/',
    highlights: 'Mobile checkout, WhatsApp order, Product gallery',
  });

  const handleCopyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success('Demo link copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddDemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.url.trim()) {
      toast.error('Please enter demo name and valid URL');
      return;
    }

    const newDemo: DemoItem = {
      id: `custom_${Date.now()}`,
      name: formData.name.trim(),
      industry: formData.industry,
      package: formData.package,
      url: formData.url.trim(),
      highlights: formData.highlights.split(',').map((h) => h.trim()).filter(Boolean),
    };

    const updated = [newDemo, ...demos];
    setDemos(updated);
    localStorage.setItem('veltrix_custom_demos', JSON.stringify(updated));
    toast.success('Custom demo store registered successfully!');
    setIsModalOpen(false);
    setFormData({
      name: '',
      industry: 'Fashion and Clothing',
      package: 'Starter Store (₦85,000)',
      url: 'https://veltrixhub.ng/demos/',
      highlights: 'Mobile checkout, WhatsApp order, Product gallery',
    });
  };

  const handleDeleteDemo = (id: string) => {
    const updated = demos.filter((d) => d.id !== id);
    setDemos(updated);
    localStorage.setItem('veltrix_custom_demos', JSON.stringify(updated));
    toast.success('Demo removed');
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Demos</h1>
          <p className="text-xs text-slate-500">Live storefront demo links for outreach</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setIsModalOpen(true)} icon={<Plus className="w-3.5 h-3.5" />}>
          Add Demo
        </Button>
      </div>

      {/* Grid of Demos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {demos.map((d) => (
          <Card
            key={d.id}
            title={d.name}
            description={d.industry}
            action={<Badge variant="orange">{d.package}</Badge>}
          >
            <div className="space-y-3">
              <div className="bg-slate-100 rounded-lg p-3 text-xs text-slate-600 font-medium">
                <span className="block text-[11px] uppercase font-bold text-slate-400 mb-1">
                  Features Highlighted:
                </span>
                <ul className="space-y-1">
                  {d.highlights.map((h, i) => (
                    <li key={i} className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-orange" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                >
                  <span>Open Live Demo!</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={() => handleCopyUrl(d.id, d.url)}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                  title="Copy Demo Link"
                >
                  {copiedId === d.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>

                {d.id.startsWith('custom_') && (
                  <button
                    onClick={() => handleDeleteDemo(d.id)}
                    className="p-2 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-colors"
                    title="Delete Demo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Add Demo Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Add Live E-Commerce Demo</h3>
                <p className="text-xs text-slate-500">Configure new storefront to showcase during outreach</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDemo} className="space-y-3 text-xs">
              <Input
                label="Demo Title"
                placeholder="e.g. Luxury Handbags & Accessories Demo"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />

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
                  <option value="Food & grocery vendors">Food & grocery vendors</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Matched Package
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

              <Input
                label="Live Demo URL"
                placeholder="https://veltrixhub.ng/demos/..."
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                required
              />

              <Input
                label="Highlights (Comma-separated)"
                placeholder="e.g. WhatsApp checkout, Paystack payment, Mobile speed"
                value={formData.highlights}
                onChange={(e) => setFormData({ ...formData, highlights: e.target.value })}
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Register Demo
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
