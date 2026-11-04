import React, { useState, useRef } from 'react';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { batchImportLeads } from '../../services/leadService';
import { Lead } from '../../types';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete: () => void;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImportComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedLeads, setParsedLeads] = useState<Partial<Lead>[]>([]);
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);

  if (!isOpen) return null;

  const handleDownloadSample = () => {
    const sampleHeaders = 'Business Name,Industry,City,State,Phone,Email,Instagram URL,Website URL\n';
    const sampleRows =
      'Adire Elegance Hub,Fashion and clothing businesses,Lagos,Lagos,+2348011223344,sales@adirehub.ng,https://instagram.com/adirehub,\n' +
      'Zaria Fragrance Gallery,Perfume sellers,Abuja,FCT,+2348022334455,zariafragrance@gmail.com,https://instagram.com/zariafragrance,\n' +
      'Bodija Phone Pavilion,Phone and gadget sellers,Ibadan,Oyo,+2348033445566,,https://instagram.com/bodijagadgets,\n';

    const blob = new Blob([sampleHeaders + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Veltrix_Leads_Import_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Sample CSV template downloaded');
  };

  const parseCsvText = (text: string) => {
    const lines = text.split(/\r\n|\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      toast.error('CSV file must have a header row and at least 1 lead row');
      return;
    }

    const headerLine = lines[0].toLowerCase();
    const headers = headerLine.split(',').map((h) => h.trim().replace(/^"|"$/g, ''));

    const findIndex = (keywords: string[]) => {
      return headers.findIndex((h) => keywords.some((kw) => h.includes(kw)));
    };

    const nameIdx = findIndex(['business', 'name', 'company']);
    const industryIdx = findIndex(['industry', 'category', 'niche']);
    const cityIdx = findIndex(['city', 'town', 'location']);
    const stateIdx = findIndex(['state', 'region']);
    const phoneIdx = findIndex(['phone', 'whatsapp', 'mobile', 'tel']);
    const emailIdx = findIndex(['email', 'mail']);
    const instaIdx = findIndex(['instagram', 'ig']);
    const webIdx = findIndex(['website', 'site', 'url']);

    const leads: Partial<Lead>[] = [];

    for (let i = 1; i < lines.length; i++) {
      // Split with quotes handling
      const row = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((cell) =>
        cell.trim().replace(/^"|"$/g, '')
      );

      const bizName = nameIdx >= 0 ? row[nameIdx] : `Lead #${i}`;
      if (!bizName || !bizName.trim()) continue;

      leads.push({
        businessName: bizName.trim(),
        industry: (industryIdx >= 0 && row[industryIdx]) || 'Fashion and clothing businesses',
        city: (cityIdx >= 0 && row[cityIdx]) || 'Lagos',
        state: (stateIdx >= 0 && row[stateIdx]) || 'Lagos',
        country: 'Nigeria',
        phone: (phoneIdx >= 0 && row[phoneIdx]) || undefined,
        email: (emailIdx >= 0 && row[emailIdx]) || undefined,
        instagramUrl: (instaIdx >= 0 && row[instaIdx]) || undefined,
        websiteUrl: (webIdx >= 0 && row[webIdx]) || undefined,
        hasWebsite: Boolean(webIdx >= 0 && row[webIdx] && row[webIdx].includes('.')),
      });
    }

    setParsedLeads(leads);
    toast.success(`Successfully parsed ${leads.length} leads from CSV!`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        parseCsvText(content);
      }
    };
    reader.readAsText(file);
  };

  const handleExecuteImport = async () => {
    if (parsedLeads.length === 0) {
      toast.error('No valid leads to import');
      return;
    }

    try {
      setImporting(true);
      await batchImportLeads(parsedLeads);
      toast.success(`Successfully imported ${parsedLeads.length} leads into CRM!`);
      onImportComplete();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to complete batch import');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-4 max-h-[90vh] flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              Batch Import Leads via CSV
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Bulk import Instagram, WhatsApp, or directory spreadsheets. Each will be auto-qualified and scored.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Upload Zone & Actions */}
        <div className="space-y-4 flex-1 overflow-y-auto pr-1">
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <span className="text-slate-600">Need the correct column structure?</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadSample}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Download Sample CSV
            </Button>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 hover:border-slate-400 rounded-xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-slate-50"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-2" />
            <h4 className="font-semibold text-slate-800 text-sm">
              {fileName ? fileName : 'Click to select or drag and drop CSV file'}
            </h4>
            <p className="text-xs text-slate-500 mt-1">Columns supported: Business Name, Industry, City, Phone, Email, Instagram</p>
          </div>

          {/* Preview Table */}
          {parsedLeads.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Parsed Preview ({parsedLeads.length} leads detected)
                </span>
                <Badge variant="green">Ready for scoring</Badge>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-52 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] tracking-wider sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Business</th>
                      <th className="py-2 px-3">Industry</th>
                      <th className="py-2 px-3">City</th>
                      <th className="py-2 px-3">Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {parsedLeads.slice(0, 10).map((l, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-slate-900">{l.businessName}</td>
                        <td className="py-2 px-3 text-slate-600 truncate max-w-[120px]">{l.industry}</td>
                        <td className="py-2 px-3 text-slate-600">{l.city}</td>
                        <td className="py-2 px-3 text-slate-600">{l.phone || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedLeads.length > 10 && (
                <p className="text-[11px] text-slate-400 text-right">
                  ...and {parsedLeads.length - 10} more leads will be imported
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" onClick={onClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExecuteImport}
            disabled={parsedLeads.length === 0 || importing}
            icon={importing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : undefined}
          >
            {importing ? 'Importing & Auto-Scoring...' : `Import ${parsedLeads.length} Leads`}
          </Button>
        </div>
      </div>
    </div>
  );
};
