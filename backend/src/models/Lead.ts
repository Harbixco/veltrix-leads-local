import mongoose, { Document, Schema } from 'mongoose';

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

export interface ILeadActivity {
  action: string;
  notes?: string;
  user?: string;
  timestamp: Date;
}

export interface ILead extends Document {
  businessName: string;
  industry: string;
  category?: string;
  city: string;
  state: string;
  country: string;
  address?: string;
  websiteUrl?: string;
  hasWebsite: boolean;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  email?: string;
  emailVerificationStatus?: 'Verified' | 'Unverified' | 'Not Found';
  phone?: string;
  contactSource?: string;
  status: LeadStatus;
  qualification: {
    score: number;
    priority: 'High' | 'Medium' | 'Low';
    breakdown: {
      noStorePoints: number;
      socialPresencePoints: number;
      cataloguePoints: number;
      contactAvailablePoints: number;
    };
    reasons: string[];
  };
  recommendedPackage: PackageType;
  assignedTo?: mongoose.Types.ObjectId | string;
  notes?: string;
  nextFollowUpDate?: Date;
  lastContactedDate?: Date;
  demoViewsCount?: number;
  lastDemoViewedAt?: Date;
  lastDemoStoreViewed?: string;
  activityHistory: ILeadActivity[];
  createdAt: Date;
  updatedAt: Date;
}

const LeadActivitySchema = new Schema<ILeadActivity>(
  {
    action: { type: String, required: true },
    notes: { type: String },
    user: { type: String, default: 'System' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const LeadSchema = new Schema<ILead>(
  {
    businessName: { type: String, required: true, trim: true, index: true },
    industry: { type: String, required: true, trim: true, index: true },
    category: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, default: 'Lagos', trim: true },
    country: { type: String, default: 'Nigeria', trim: true },
    address: { type: String, trim: true },
    websiteUrl: { type: String, trim: true },
    hasWebsite: { type: Boolean, default: false },
    instagramUrl: { type: String, trim: true },
    facebookUrl: { type: String, trim: true },
    tiktokUrl: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    emailVerificationStatus: {
      type: String,
      enum: ['Verified', 'Unverified', 'Not Found'],
      default: 'Unverified',
    },
    phone: { type: String, trim: true },
    contactSource: { type: String, default: 'Direct Prospecting' },
    status: {
      type: String,
      enum: [
        'New',
        'Researching',
        'Qualified',
        'Contacted',
        'Replied',
        'Interested',
        'Meeting Scheduled',
        'Proposal Sent',
        'Won',
        'Lost',
        'Unqualified',
        'Do Not Contact',
      ],
      default: 'New',
      index: true,
    },
    qualification: {
      score: { type: Number, default: 0, min: 0, max: 100, index: true },
      priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
      breakdown: {
        noStorePoints: { type: Number, default: 0 },
        socialPresencePoints: { type: Number, default: 0 },
        cataloguePoints: { type: Number, default: 0 },
        contactAvailablePoints: { type: Number, default: 0 },
      },
      reasons: [{ type: String }],
    },
    recommendedPackage: {
      type: String,
      enum: ['Starter Store', 'Business Store', 'Growth Store'],
      default: 'Starter Store',
      index: true,
    },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String },
    nextFollowUpDate: { type: Date },
    lastContactedDate: { type: Date },
    demoViewsCount: { type: Number, default: 0 },
    lastDemoViewedAt: { type: Date },
    lastDemoStoreViewed: { type: String, trim: true },
    activityHistory: [LeadActivitySchema],
  },
  {
    timestamps: true,
  }
);

// Compound text index for fast keyword search across name, city, and phone
LeadSchema.index({ businessName: 'text', city: 'text', phone: 'text', industry: 'text' });

export const Lead = mongoose.model<ILead>('Lead', LeadSchema);
