import { DiscoveredBusiness } from './discoveryService.js';

interface ApifyActorRunResponse {
  data: {
    id: string;
    actId: string;
    defaultDatasetId: string;
    status: string;
  };
}

export interface InstagramVendorItem {
  id?: string;
  username?: string;
  fullName?: string;
  biography?: string;
  followersCount?: number;
  followsCount?: number;
  postsCount?: number;
  externalUrl?: string;
  externalUrls?: Array<{
    url?: string;
    link_type?: string;
    title?: string;
  }>;
  businessEmail?: string;
  businessPhoneNumber?: string;
  businessAddress?: any;
}

const extractNigerianPhone = (text: string): string | undefined => {
  if (!text) return undefined;

  // Match wa.me links with Nigerian format
  const waMatch = text.match(/wa\.me\/(?:234|0)?([789][01]\d{8})/i);
  if (waMatch && waMatch[1]) {
    return `+234${waMatch[1]}`;
  }

  // Match raw Nigerian phone number in bio
  const phoneMatch = text.match(/(?:\+?234\s?|0)([789][01]\d{1}[\s-]?\d{3}[\s-]?\d{4})/);
  if (phoneMatch && phoneMatch[1]) {
    const digitsOnly = phoneMatch[1].replace(/[\s-]/g, '');
    return `+234${digitsOnly}`;
  }

  return undefined;
};

const extractEmail = (text: string): string | undefined => {
  if (!text) return undefined;
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : undefined;
};

const isProperEcommerceWebsite = (url?: string): boolean => {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  // Filter out social links, bio tools, and WhatsApp
  const notStores = [
    'wa.me',
    'whatsapp.com',
    'wa.link',
    'instagram.com',
    'tiktok.com',
    'twitter.com',
    'facebook.com',
    'linktr.ee',
    'campsite.bio',
    'bio.link',
    'taplink.cc',
    'beacons.ai',
    'selar.co',
  ];
  return !notStores.some((ns) => lower.includes(ns));
};

export const searchInstagramVendorsApify = async (
  query: string,
  city: string = 'Lagos',
  industry: string = 'Fashion & Luxury Retail',
  limit: number = 15
): Promise<{ businesses: DiscoveredBusiness[]; source: string }> => {
  const rawTokens = process.env.APIFY_API_TOKEN || '';
  const tokens = rawTokens
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error('APIFY_API_TOKEN is not configured in backend/.env');
  }

  // Determine query parameters
  const isHashtag = query.startsWith('#') || query.startsWith('tag:');
  const cleanTerm = query.replace(/^[#]|tag:/, '').trim();

  const cityLower = city.toLowerCase();
  const alreadyHasCity = cleanTerm.toLowerCase().includes(cityLower);
  const formattedSearch = alreadyHasCity ? cleanTerm : `${cleanTerm} ${city}`;

  const runPayload: any = isHashtag
    ? {
        directUrls: [`https://www.instagram.com/explore/tags/${cleanTerm}/`],
        resultsType: 'posts',
        resultsLimit: Math.min(limit, 30),
      }
    : {
        search: formattedSearch,
        searchType: 'user',
        resultsType: 'details',
        resultsLimit: Math.min(limit, 20),
        searchLimit: Math.min(limit, 20),
      };

  let activeToken = '';
  let runJson: ApifyActorRunResponse | null = null;
  let lastError = '';

  // Loop through available tokens until one has valid credits
  for (const token of tokens) {
    try {
      const runRes = await fetch(
        `https://api.apify.com/v2/acts/apify~instagram-scraper/runs?token=${token}&maxTotalChargeUsd=0.05`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(runPayload),
        }
      );

      if (!runRes.ok) {
        const errorBody = await runRes.text();
        lastError = errorBody;
        continue; // Try next token in pool
      }

      runJson = (await runRes.json()) as ApifyActorRunResponse;
      activeToken = token;
      break;
    } catch (err: any) {
      lastError = err.message;
    }
  }

  if (!runJson || !activeToken) {
    throw new Error(
      tokens.length > 1
        ? `All ${tokens.length} Apify tokens in your pool have exhausted their monthly credits.`
        : 'Apify free monthly credit ($5) was reached on this token. You can add another free token (comma-separated) or use Google Places.'
    );
  }

  const runId = runJson.data?.id;
  const datasetId = runJson.data?.defaultDatasetId;

  if (!runId || !datasetId) {
    throw new Error('Apify did not return a valid run ID or dataset ID');
  }

  // Poll for completion (up to 35 seconds so full batch of profiles is collected)
  const startTime = Date.now();
  let completed = false;

  while (Date.now() - startTime < 35000) {
    await new Promise((resolve) => setTimeout(resolve, 3500));
    try {
      const statusRes = await fetch(
        `https://api.apify.com/v2/actor-runs/${runId}?token=${activeToken}`
      );
      if (statusRes.ok) {
        const statusJson = (await statusRes.json()) as any;
        const st = statusJson.data?.status;
        if (st === 'SUCCEEDED' || st === 'FAILED' || st === 'ABORTED' || st === 'TIMED-OUT') {
          completed = true;
          break;
        }
      }
    } catch {
      // Continue polling
    }
  }

  // Fetch dataset items (whether run finished or is still collecting)
  const datasetRes = await fetch(
    `https://api.apify.com/v2/datasets/${datasetId}/items?token=${activeToken}`
  );

  if (!datasetRes.ok) {
    throw new Error('Failed to retrieve Instagram items from Apify dataset');
  }

  const items = (await datasetRes.json()) as any[];

  if (!Array.isArray(items) || items.length === 0) {
    return {
      businesses: [],
      source: 'Apify Instagram Scraper (No vendor profiles matched query)',
    };
  }

  const businesses: DiscoveredBusiness[] = [];
  const seenUsernames = new Set<string>();

  for (const item of items) {
    const username = (item.username || item.ownerUsername || '').trim();
    if (!username || seenUsernames.has(username.toLowerCase())) {
      continue;
    }
    seenUsernames.add(username.toLowerCase());

    const fullName = item.fullName || item.ownerFullName || username;
    const bio = item.biography || item.caption || '';

    // Extract phone from external URLs, fields, or bio
    let phone: string | undefined = item.businessPhoneNumber;
    if (!phone && Array.isArray(item.externalUrls)) {
      for (const eu of item.externalUrls) {
        if (eu.url) {
          phone = extractNigerianPhone(eu.url);
          if (phone) break;
        }
      }
    }
    if (!phone && item.externalUrl) {
      phone = extractNigerianPhone(item.externalUrl);
    }
    if (!phone) {
      phone = extractNigerianPhone(bio);
    }
    // Also scan recent post captions (Nigerian vendors frequently put phone in post captions)
    if (!phone && Array.isArray(item.latestPosts)) {
      for (const p of item.latestPosts) {
        if (p.caption) {
          phone = extractNigerianPhone(p.caption);
          if (phone) break;
        }
      }
    }

    // Extract email from bio or recent posts
    let email = item.businessEmail;
    if (!email) {
      email = extractEmail(bio);
    }
    if (!email && Array.isArray(item.latestPosts)) {
      for (const p of item.latestPosts) {
        if (p.caption) {
          email = extractEmail(p.caption);
          if (email) break;
        }
      }
    }

    const externalUrl = item.externalUrl || (Array.isArray(item.externalUrls) && item.externalUrls[0]?.url);
    const hasWebsite = isProperEcommerceWebsite(externalUrl);

    // Score: High if active on Instagram with phone and NO proper e-commerce store
    const readinessScore = !hasWebsite ? (phone ? 95 : 85) : 40;

    businesses.push({
      id: item.id || `ig-${username}`,
      businessName: fullName,
      industry: industry || 'Fashion & Luxury Retail',
      city,
      state: city,
      country: 'Nigeria',
      address: `${city}, Nigeria (Instagram: @${username})`,
      phone,
      websiteUrl: hasWebsite ? externalUrl : undefined,
      hasWebsite,
      rating: item.followersCount ? Math.min(5, Math.max(3.8, item.followersCount / 2000)) : 4.5,
      userRatingsTotal: item.followersCount || 100,
      readinessScoreEstimate: readinessScore,
      source: `Instagram (@${username} • ${item.followersCount || 0} followers)`,
    });
  }

  // Sort: Businesses with phone and no website first
  businesses.sort((a, b) => {
    if (a.phone && !b.phone) return -1;
    if (!a.phone && b.phone) return 1;
    if (!a.hasWebsite && b.hasWebsite) return -1;
    if (a.hasWebsite && !b.hasWebsite) return 1;
    return b.readinessScoreEstimate - a.readinessScoreEstimate;
  });

  return {
    businesses,
    source: `Apify Instagram Engine (${businesses.length} vendor profiles extracted)`,
  };
};
