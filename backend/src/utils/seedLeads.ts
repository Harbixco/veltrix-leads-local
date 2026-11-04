import { Lead } from '../models/Lead.js';
import { computeQualification } from '../services/scoringService.js';

export const seedSampleLeads = async (): Promise<void> => {
  try {
    const existingCount = await Lead.countDocuments();
    if (existingCount > 0) {
      console.log(`[Veltrix Leads] Leads database already contains ${existingCount} leads. Skipping seed.`);
      return;
    }

    const sampleBusinesses = [
      {
        businessName: 'Luxe Glamour Apparel',
        industry: 'Fashion & Boutique',
        category: 'Women Luxury Clothing',
        city: 'Lagos',
        state: 'Lagos',
        country: 'Nigeria',
        address: 'Admiralty Way, Lekki Phase 1, Lagos',
        hasWebsite: false,
        websiteUrl: '',
        instagramUrl: 'https://instagram.com/luxeglamourapparel',
        facebookUrl: 'https://facebook.com/luxeglamourapparel',
        tiktokUrl: '',
        phone: '+2348023456781',
        email: 'orders@luxeglamour.ng',
        status: 'New' as const,
        catalogSizeEstimate: 'medium' as const,
      },
      {
        businessName: 'Oud & Amber Perfumery',
        industry: 'Perfume Sellers',
        category: 'Arabian Oils & Designer Scents',
        city: 'Abuja',
        state: 'FCT',
        country: 'Nigeria',
        address: 'Aminu Kano Crescent, Wuse 2, Abuja',
        hasWebsite: false,
        websiteUrl: '',
        instagramUrl: 'https://instagram.com/oudamberabuja',
        facebookUrl: '',
        tiktokUrl: 'https://tiktok.com/@oudamberabuja',
        phone: '+2348134567892',
        email: 'contact@oudamber.ng',
        status: 'Qualified' as const,
        catalogSizeEstimate: 'large' as const,
      },
      {
        businessName: 'PrimeTech Gadgets Hub',
        industry: 'Phone and gadget sellers',
        category: 'Smartphones, Audio & Accessories',
        city: 'Ibadan',
        state: 'Oyo',
        country: 'Nigeria',
        address: 'Ring Road, Ibadan, Oyo State',
        hasWebsite: false,
        websiteUrl: '',
        instagramUrl: 'https://instagram.com/primetech_ibadan',
        facebookUrl: 'https://facebook.com/primetechibadan',
        tiktokUrl: '',
        phone: '+2348076543210',
        email: 'sales@primetech.ng',
        status: 'Contacted' as const,
        catalogSizeEstimate: 'large' as const,
      },
      {
        businessName: 'Glow Essence Cosmetics',
        industry: 'Cosmetics and beauty businesses',
        category: 'Skincare, Makeup & Organic Beauty',
        city: 'Osogbo',
        state: 'Osun',
        country: 'Nigeria',
        address: 'Gbongan-Ibadan Road, Osogbo, Osun State',
        hasWebsite: false,
        websiteUrl: '',
        instagramUrl: 'https://instagram.com/glowessenceosun',
        facebookUrl: '',
        tiktokUrl: '',
        phone: '+2348145678901',
        email: 'hello@glowessence.ng',
        status: 'Interested' as const,
        catalogSizeEstimate: 'small' as const,
      },
      {
        businessName: 'Urban Kicks & Handbags',
        industry: 'Shoe and bag retailers',
        category: 'Italian Leather Shoes & Bags',
        city: 'Port Harcourt',
        state: 'Rivers',
        country: 'Nigeria',
        address: 'GRA Phase 2, Port Harcourt, Rivers State',
        hasWebsite: false,
        websiteUrl: '',
        instagramUrl: 'https://instagram.com/urbankicksph',
        facebookUrl: 'https://facebook.com/urbankicksph',
        tiktokUrl: '',
        phone: '+2348098765432',
        email: 'info@urbankicks.ng',
        status: 'Proposal Sent' as const,
        catalogSizeEstimate: 'medium' as const,
      },
    ];

    const leadsToInsert = sampleBusinesses.map((biz) => {
      const qual = computeQualification({
        hasWebsite: biz.hasWebsite,
        websiteUrl: biz.websiteUrl,
        instagramUrl: biz.instagramUrl,
        facebookUrl: biz.facebookUrl,
        tiktokUrl: biz.tiktokUrl,
        phone: biz.phone,
        email: biz.email,
        catalogSizeEstimate: biz.catalogSizeEstimate,
        industry: biz.industry,
      });

      return {
        ...biz,
        qualification: {
          score: qual.score,
          priority: qual.priority,
          breakdown: qual.breakdown,
          reasons: qual.reasons,
        },
        recommendedPackage: qual.recommendedPackage,
        activityHistory: [
          {
            action: 'Lead Imported',
            notes: 'Initial prospecting seed for Nigerian retail commercial hubs',
            user: 'Veltrix Hub System',
            timestamp: new Date(),
          },
        ],
      };
    });

    await Lead.insertMany(leadsToInsert);
    console.log(`[Veltrix Leads] Successfully seeded ${leadsToInsert.length} baseline Nigerian leads.`);
  } catch (error: any) {
    console.warn(`[Veltrix Leads] Seeding leads note: ${error.message}`);
  }
};
