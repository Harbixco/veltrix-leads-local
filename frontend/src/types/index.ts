export type UserRole = 'super_admin' | 'admin' | 'team_member';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  lastLogin?: string;
  createdAt?: string;
}

export type LeadStatus =
  | 'New'
  | 'Researching'
  | 'Qualified'
  | 'Contacted'
  | 'Replied'
  | 'Interested'
  | 'Meeting Scheduled'
  | 'Proposal Sent'
  | 'Won'
  | 'Lost'
  | 'Unqualified'
  | 'Do Not Contact';

export type PackageType = 'Starter Store' | 'Business Store' | 'Growth Store';

export interface LeadQualification {
  score: number;
  priority: 'High' | 'Medium' | 'Low';
  breakdown: {
    noStorePoints: number;
    socialPresencePoints: number;
    cataloguePoints: number;
    contactAvailablePoints: number;
  };
  reasons: string[];
}

export interface Lead {
  _id: string;
  businessName: string;
  industry: string;
  category?: string;
  city: string;
  state: string;
  country: string;
  address?: string;
  websiteUrl?: string;
  hasWebsite?: boolean;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  email?: string;
  emailVerificationStatus?: 'Verified' | 'Unverified' | 'Not Found';
  phone?: string;
  contactSource?: string;
  status: LeadStatus;
  qualification: LeadQualification;
  recommendedPackage: PackageType;
  assignedTo?: string;
  notes?: string;
  nextFollowUpDate?: string;
  lastContactedDate?: string;
  demoViewsCount?: number;
  lastDemoViewedAt?: string;
  lastDemoStoreViewed?: string;
  activityHistory?: Array<{
    action: string;
    notes?: string;
    user?: string;
    timestamp: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsBreakdown {
  totalLeads: number;
  totalPipelineValue: number;
  industries: Array<{
    industry: string;
    count: number;
    potentialValue: number;
    percentage: number;
  }>;
  cities: Array<{
    city: string;
    count: number;
    avgScore: number;
    percentage: number;
  }>;
  packages: Array<{
    name: string;
    count: number;
    percentage: number;
    unitPrice: number;
  }>;
  funnel: {
    new: number;
    qualified: number;
    contacted: number;
    replied: number;
    meeting: number;
    proposal: number;
    won: number;
    lost: number;
  };
  priorities: {
    high: number;
    medium: number;
    low: number;
  };
}

export interface DashboardMetrics {
  totalLeads: number;
  qualifiedLeads: number;
  leadsAwaitingContact: number;
  contactedLeads: number;
  interestedProspects: number;
  scheduledMeetings: number;
  proposalsSent: number;
  convertedClients: number;
  conversionRate: number;
  estimatedPipelineValue: number;
  followUpsDue: number;
  recentActivity: Array<{
    id: string;
    action: string;
    leadName: string;
    timestamp: string;
    user: string;
  }>;
}

export interface SystemHealth {
  status: string;
  service: string;
  database: {
    connected: boolean;
    host: string | null;
    databaseName: string | null;
  };
  environment: string;
  timestamp: string;
}
