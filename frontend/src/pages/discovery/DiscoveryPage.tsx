import React, { useState } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Search, Plus, RefreshCw, Check } from 'lucide-react';
import { toast } from 'sonner';
import {
  searchDiscovery,
  importDiscoveredLead,
  importDiscoveredBatch,
  DiscoveredLeadItem,
} from '../../services/leadService';
import { TARGET_LOCATION_GROUPS } from '../../config/nigerianLocations';
import { formatNigerianWhatsAppNumber } from '../../utils/phoneUtils';

export const DiscoveryPage: React.FC = () => {
  const [engine, setEngine] = useState<'google' | 'instagram'>('google');
  const [city, setCity] = useState('Lagos');
  const [industry, setIndustry] = useState('Fashion and clothing businesses');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DiscoveredLeadItem[]>([]);
  const [sourceInfo, setSourceInfo] = useState<string>('');
  const [importingId, setImportingId] = useState<string | null>(null);
  const [importingBatch, setImportingBatch] = useState(false);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const industries = [
    'Fashion and clothing businesses',
    'Perfume sellers',
    'Cosmetics and beauty businesses',
    'Shoe and bag retailers',
    'Phone and gadget sellers',
    'Electronics retailers',
    'Jewellery and accessories businesses',
  ];

  const handleSearch = async (e?: React.FormEvent, overrideEngine?: 'google' | 'instagram') => {
    if (e) e.preventDefault();
    const activeEngine = overrideEngine || engine;
    try {
      setLoading(true);
      setNextPageToken(null);
      const res = await searchDiscovery({
        city,
        industry,
        keyword,
        engine: activeEngine,
      });
      setResults(res.data);
      setSourceInfo(res.source);
      setNextPageToken(res.nextPageToken || null);
      toast.success(`Found ${res.count} businesses`);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Discovery search failed';
      toast.error(msg, { duration: 6000 });
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (!nextPageToken || loadingMore) return;
    try {
      setLoadingMore(true);
      const res = await searchDiscovery({
        city,
        industry,
        keyword,
        pageToken: nextPageToken,
        engine,
      });
      setResults((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const newOnes = res.data.filter((p) => !existingIds.has(p.id));
        return [...prev, ...newOnes];
      });
      setNextPageToken(res.nextPageToken || null);
      toast.success(`Loaded ${res.data.length} more businesses`);
    } catch (err: any) {
      toast.error('Failed to load more businesses');
    } finally {
      setLoadingMore(false);
    }
  };

  const handleImportSingle = async (biz: DiscoveredLeadItem) => {
    try {
      setImportingId(biz.id);
      await importDiscoveredLead(biz);
      toast.success(`"${biz.businessName}" added to Leads`);
      setResults((prev) =>
        prev.map((item) => (item.id === biz.id ? { ...item, isAlreadyInCrm: true } : item))
      );
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to import lead');
    } finally {
      setImportingId(null);
    }
  };

  const handleDiscoveryWhatsApp = async (biz: DiscoveredLeadItem) => {
    try {
      await importDiscoveredLead(biz, { markContacted: true });
      setResults((prev) =>
        prev.map((item) => (item.id === biz.id ? { ...item, isAlreadyInCrm: true } : item))
      );
      toast.success(`Saved "${biz.businessName}" as Contacted for follow-up`);
    } catch {
      // non-blocking
    }
  };

  const handleImportAll = async () => {
    const unimported = results.filter((r) => !r.isAlreadyInCrm);
    if (unimported.length === 0) {
      toast.info('All businesses are already in your CRM');
      return;
    }

    try {
      setImportingBatch(true);
      const res = await importDiscoveredBatch(unimported);
      toast.success(`Imported ${res.count} businesses to Leads`);
      setResults((prev) => prev.map((item) => ({ ...item, isAlreadyInCrm: true })));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Batch import failed');
    } finally {
      setImportingBatch(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Discovery</h1>
          <p className="text-xs text-slate-500">Find prospective Nigerian businesses to pitch</p>
        </div>

        {/* Engine Switcher */}
        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setEngine('google');
              setResults([]);
              setSourceInfo('');
            }}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              engine === 'google'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Google Places
          </button>
          <button
            type="button"
            onClick={() => {
              setEngine('instagram');
              setResults([]);
              setSourceInfo('');
            }}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              engine === 'instagram'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Instagram (Apify)
          </button>
        </div>
      </div>

      {/* Clean Search Controls */}
      <Card>
        <form onSubmit={(e) => handleSearch(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Target City / State</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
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
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {engine === 'instagram' ? 'Vendor Category' : 'Industry'}
              </label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
              >
                {industries.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {engine === 'instagram' ? 'Instagram Keyword / Hashtag' : 'Optional Keyword'}
              </label>
              <Input
                placeholder={
                  engine === 'instagram'
                    ? 'e.g. wigs lagos, perfume abuja, #lagosboutique'
                    : 'e.g. Boutique, Scents, Gadgets'
                }
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              />
            </div>
          </div>

          {/* Quick Click Search Tags for Instagram */}
          {engine === 'instagram' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-slate-400 font-medium mr-1">High-Converting Tags:</span>
              {[
                'wigs lagos',
                'perfume lagos',
                'lagos boutique',
                'wigs abuja',
                'hair vendor abuja',
                '#lagosfashion',
                '#abujawigs',
              ].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setKeyword(tag);
                  }}
                  className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                    keyword === tag
                      ? 'bg-slate-900 text-white border-slate-900 font-medium'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading}
              icon={loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            >
              {loading
                ? engine === 'instagram'
                  ? 'Scraping Instagram via Apify...'
                  : 'Searching...'
                : engine === 'instagram'
                ? 'Scrape Instagram Vendors'
                : 'Search Businesses'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Clean Results Table */}
      <Card
        title={results.length > 0 ? `Results (${results.length})` : 'Results'}
        description={sourceInfo || undefined}
        action={
          results.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={importingBatch || results.every((r) => r.isAlreadyInCrm)}
              onClick={handleImportAll}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              {importingBatch ? 'Importing...' : 'Import All to Leads'}
            </Button>
          )
        }
      >
        {loading ? (
          <div className="py-12 text-center text-slate-500 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
            Searching {city}...
          </div>
        ) : results.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No businesses found. Choose a city and industry above, then click Search.
          </div>
        ) : (
          <>
            {/* 1. Mobile Cards View (< md) */}
            <div className="space-y-3 block md:hidden">
              {results.map((biz) => {
                const phoneFormatted = formatNigerianWhatsAppNumber(biz.phone) || (biz.phone ? biz.phone.replace(/[^0-9]/g, '') : '');
                const waUrl = phoneFormatted ? `https://wa.me/${phoneFormatted}` : null;
                const igHandleMatch = biz.source?.match(/@([a-zA-Z0-9._]+)/);
                const igHandle = igHandleMatch
                  ? igHandleMatch[1]
                  : biz.id?.startsWith('ig-')
                  ? biz.id.replace('ig-', '')
                  : null;

                return (
                  <div
                    key={biz.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{biz.businessName}</h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                          <span>{biz.industry}</span>
                          <span>•</span>
                          <span className="font-medium text-slate-700">{biz.city}</span>
                        </div>
                      </div>
                      <div>
                        {biz.hasWebsite ? (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-medium">
                            Website
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                            No Website
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                      {biz.phone ? (
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-700">{biz.phone}</span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => handleDiscoveryWhatsApp(biz)}
                              className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200"
                            >
                              WhatsApp
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs italic">No phone found</span>
                      )}

                      {igHandle && (
                        <a
                          href={`https://instagram.com/${igHandle}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-pink-700 bg-pink-50 px-2 py-0.5 rounded-md border border-pink-200"
                        >
                          @{igHandle}
                        </a>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      {biz.isAlreadyInCrm ? (
                        <div className="w-full py-2 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs flex items-center justify-center gap-1.5">
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span>Already In CRM</span>
                        </div>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full py-2"
                          disabled={importingId === biz.id}
                          onClick={() => handleImportSingle(biz)}
                          icon={<Plus className="w-3.5 h-3.5" />}
                        >
                          {importingId === biz.id ? 'Importing...' : 'Import to Leads'}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 2. Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Business</th>
                    <th className="py-2.5 px-3 font-semibold">Location</th>
                    <th className="py-2.5 px-3 font-semibold">Phone / WhatsApp</th>
                    <th className="py-2.5 px-3 font-semibold">Website</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((biz) => {
                    const phoneFormatted = formatNigerianWhatsAppNumber(biz.phone) || (biz.phone ? biz.phone.replace(/[^0-9]/g, '') : '');
                    const waUrl = phoneFormatted ? `https://wa.me/${phoneFormatted}` : null;

                    const igHandleMatch = biz.source?.match(/@([a-zA-Z0-9._]+)/);
                    const igHandle = igHandleMatch
                      ? igHandleMatch[1]
                      : biz.id?.startsWith('ig-')
                      ? biz.id.replace('ig-', '')
                      : null;

                    return (
                      <tr key={biz.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 text-sm">{biz.businessName}</div>
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <span>{biz.industry}</span>
                            {igHandle && (
                              <a
                                href={`https://instagram.com/${igHandle}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[10px] text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded font-medium hover:underline hover:bg-rose-100"
                              >
                                @{igHandle}
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          {biz.city}
                        </td>
                        <td className="py-3 px-3">
                          {biz.phone ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-slate-800">{biz.phone}</span>
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => handleDiscoveryWhatsApp(biz)}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold hover:underline"
                                >
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {biz.hasWebsite ? (
                            <span className="text-slate-500">Has Website</span>
                          ) : (
                            <span className="text-emerald-700 font-medium">No Website</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {biz.isAlreadyInCrm ? (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Added
                            </span>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={importingId === biz.id}
                              onClick={() => handleImportSingle(biz)}
                              icon={<Plus className="w-3 h-3" />}
                            >
                              {importingId === biz.id ? 'Adding...' : 'Add Lead'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {nextPageToken && (
              <div className="p-3 border-t border-slate-100 flex justify-center bg-slate-50/50">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  icon={loadingMore ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {loadingMore ? 'Loading next 20 businesses...' : 'Load More (+20 Businesses)'}
                </Button>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};
