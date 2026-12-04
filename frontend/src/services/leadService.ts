import { api } from './api';
import { Lead, DashboardMetrics } from '../types';

export interface LeadFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  city?: string;
  industry?: string;
  priority?: string;
  recommendedPackage?: string;
  minScore?: number;
  hasPhone?: boolean | string;
  followUpFilter?: 'today' | 'overdue' | 'upcoming' | 'unscheduled' | 'stale' | 'contacted' | 'whatsapp_followup';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface LeadsResponse {
  success: boolean;
  data: Lead[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const getLeads = async (params: LeadFilterParams = {}): Promise<LeadsResponse> => {
  const response = await api.get('/leads', { params });
  return response.data;
};

export const getLeadById = async (id: string): Promise<Lead> => {
  const response = await api.get(`/leads/${id}`);
  return response.data.data;
};

export const createLead = async (data: Partial<Lead>): Promise<Lead> => {
  const response = await api.post('/leads', data);
  return response.data.data;
};

export const updateLead = async (id: string, data: Partial<Lead>): Promise<Lead> => {
  const response = await api.put(`/leads/${id}`, data);
  return response.data.data;
};

export const updateLeadStatus = async (
  id: string,
  status: string,
  notes?: string
): Promise<Lead> => {
  const response = await api.patch(`/leads/${id}/status`, { status, notes });
  return response.data.data;
};

export const addLeadNote = async (
  id: string,
  note: string,
  nextFollowUpDate?: string
): Promise<Lead> => {
  const response = await api.post(`/leads/${id}/notes`, { note, nextFollowUpDate });
  return response.data.data;
};

export const recordFollowUp = async (
  id: string,
  data: {
    touchType: 'touch2' | 'touch3' | 'flash_offer' | 'custom';
    notes?: string;
    autoScheduleNext?: boolean;
  }
): Promise<Lead> => {
  const response = await api.post(`/leads/${id}/followup`, data);
  return response.data.data;
};

export interface AIPitchVariant {
  tone: 'friendly' | 'roi' | 'urgency';
  label: string;
  pitch: string;
  hookExplanation: string;
}

export interface AIPitchResult {
  leadId: string;
  businessName: string;
  aiProvider: string;
  variants: AIPitchVariant[];
}

export const generateAIPitch = async (leadId: string): Promise<AIPitchResult> => {
  const response = await api.post(`/leads/${leadId}/ai-pitch`);
  return response.data.data;
};

export const deleteLead = async (id: string): Promise<void> => {
  await api.delete(`/leads/${id}`);
};

export const batchImportLeads = async (leads: Partial<Lead>[]): Promise<{ count: number }> => {
  const response = await api.post('/leads/batch/import', { leads });
  return response.data;
};

export const getDashboardMetrics = async (): Promise<DashboardMetrics> => {
  const response = await api.get('/analytics/dashboard');
  return response.data.data;
};

export const getAnalyticsBreakdown = async (): Promise<import('../types').AnalyticsBreakdown> => {
  const response = await api.get('/analytics/breakdown');
  return response.data.data;
};

export interface DiscoveredLeadItem {
  id: string;
  businessName: string;
  industry: string;
  city: string;
  state: string;
  country: string;
  address: string;
  phone?: string;
  websiteUrl?: string;
  hasWebsite: boolean;
  rating?: number;
  userRatingsTotal?: number;
  readinessScoreEstimate: number;
  source: string;
  isAlreadyInCrm?: boolean;
}

export const searchDiscovery = async (params: {
  city: string;
  industry: string;
  keyword?: string;
  pageToken?: string;
  engine?: 'google' | 'instagram';
}): Promise<{ data: DiscoveredLeadItem[]; source: string; count: number; nextPageToken?: string }> => {
  const response = await api.get('/discovery/search', {
    params,
    timeout: 70000,
  });
  return response.data;
};

export const importDiscoveredLead = async (
  business: DiscoveredLeadItem,
  options?: { markContacted?: boolean }
): Promise<Lead> => {
  const response = await api.post('/discovery/import', {
    ...business,
    ...(options?.markContacted ? { markContacted: true } : {}),
  });
  return response.data.data;
};

export const importDiscoveredBatch = async (
  businesses: DiscoveredLeadItem[]
): Promise<{ count: number }> => {
  const response = await api.post('/discovery/import-batch', { businesses });
  return response.data;
};

export const sendLeadEmail = async (params: {
  leadId: string;
  subject: string;
  body: string;
}): Promise<{ success: boolean; message: string; data: Lead }> => {
  const response = await api.post('/leads/email/send', params);
  return response.data;
};

export interface ProspectingTarget {
  city: string;
  industry: string;
  keyword: string;
  description: string;
}

export interface ProspectingRunResult {
  success: boolean;
  timestamp: string;
  target: ProspectingTarget;
  searchedCount: number;
  newLeadsIngested: number;
  leads: Lead[];
  message: string;
}

export interface ProspectingStatus {
  todayIngestedCount: number;
  todayLeads: Lead[];
  lastRun: ProspectingRunResult | null;
  targets: ProspectingTarget[];
}

export const getProspectingStatus = async (): Promise<ProspectingStatus> => {
  const response = await api.get('/prospecting/status');
  return response.data.data;
};

export const triggerMorningProspecting = async (targetIndex?: number): Promise<ProspectingRunResult> => {
  const response = await api.post('/prospecting/run', { targetIndex });
  return response.data.data;
};

export const triggerDailyDigestNow = async (email?: string): Promise<{ success: boolean; message: string }> => {
  const response = await api.post('/analytics/daily-digest/send-now', { email });
  return response.data;
};

