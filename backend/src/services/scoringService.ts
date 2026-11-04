export interface QualificationInput {
  hasWebsite?: boolean;
  websiteUrl?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  phone?: string;
  email?: string;
  catalogSizeEstimate?: 'small' | 'medium' | 'large' | number;
  industry?: string;
}

export interface LeadQualificationResult {
  score: number;
  priority: 'High' | 'Medium' | 'Low';
  breakdown: {
    noStorePoints: number;
    socialPresencePoints: number;
    cataloguePoints: number;
    contactAvailablePoints: number;
  };
  reasons: string[];
  recommendedPackage: 'Starter Store' | 'Business Store' | 'Growth Store';
}

export const computeQualification = (data: QualificationInput): LeadQualificationResult => {
  let score = 0;
  const reasons: string[] = [];
  const breakdown = {
    noStorePoints: 0,
    socialPresencePoints: 0,
    cataloguePoints: 0,
    contactAvailablePoints: 0,
  };

  // 1. Existing website check (Max 35 points)
  const hasWebsite = Boolean(data.hasWebsite || (data.websiteUrl && data.websiteUrl.trim().length > 0));
  if (!hasWebsite) {
    breakdown.noStorePoints = 35;
    score += 35;
    reasons.push('No existing e-commerce storefront detected (prime prospect)');
  } else {
    breakdown.noStorePoints = 5;
    score += 5;
    reasons.push('Existing website detected (may require redesign or migration)');
  }

  // 2. Active social selling presence (Max 25 points)
  let socialPoints = 0;
  if (data.instagramUrl && data.instagramUrl.trim().length > 0) {
    socialPoints += 15;
  }
  if (data.facebookUrl && data.facebookUrl.trim().length > 0) {
    socialPoints += 5;
  }
  if (data.tiktokUrl && data.tiktokUrl.trim().length > 0) {
    socialPoints += 5;
  }
  socialPoints = Math.min(25, socialPoints);
  breakdown.socialPresencePoints = socialPoints;
  score += socialPoints;

  if (socialPoints >= 15) {
    reasons.push('Active commercial presence across social media channels');
  }

  // 3. Catalog size & inventory indicator (Max 25 points)
  let cataloguePoints = 15; // baseline assumption for social merchants
  if (typeof data.catalogSizeEstimate === 'number') {
    if (data.catalogSizeEstimate > 50) cataloguePoints = 25;
    else if (data.catalogSizeEstimate > 15) cataloguePoints = 20;
    else cataloguePoints = 15;
  } else if (data.catalogSizeEstimate === 'large') {
    cataloguePoints = 25;
  } else if (data.catalogSizeEstimate === 'medium') {
    cataloguePoints = 20;
  } else if (data.catalogSizeEstimate === 'small') {
    cataloguePoints = 15;
  }
  breakdown.cataloguePoints = cataloguePoints;
  score += cataloguePoints;
  reasons.push('Inventory variety requires automated catalog and checkout management');

  // 4. Reachable contact channels (Max 15 points)
  let contactPoints = 0;
  if (data.phone && data.phone.trim().length > 0) {
    contactPoints += 10;
  }
  if (data.email && data.email.trim().length > 0) {
    contactPoints += 5;
  }
  breakdown.contactAvailablePoints = contactPoints;
  score += contactPoints;

  if (contactPoints >= 10) {
    reasons.push('Direct contact channels (WhatsApp/Phone/Email) available for pitch');
  }

  // Priority classification
  let priority: 'High' | 'Medium' | 'Low' = 'Low';
  if (score >= 70) {
    priority = 'High';
  } else if (score >= 45) {
    priority = 'Medium';
  }

  // Determine recommended package
  let recommendedPackage: 'Starter Store' | 'Business Store' | 'Growth Store' = 'Starter Store';
  const ind = (data.industry || '').toLowerCase();

  if (breakdown.cataloguePoints >= 25 || ind.includes('gadget') || ind.includes('electronic')) {
    recommendedPackage = 'Growth Store';
  } else if (breakdown.cataloguePoints >= 20 || ind.includes('perfume') || ind.includes('shoe') || ind.includes('bag')) {
    recommendedPackage = 'Business Store';
  } else {
    recommendedPackage = 'Starter Store';
  }

  return {
    score: Math.min(100, Math.max(0, score)),
    priority,
    breakdown,
    reasons,
    recommendedPackage,
  };
};
