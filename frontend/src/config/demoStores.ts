export interface DemoStore {
  id: string;
  name: string;
  shortLabel: string;
  icon: string;
  industry: string;
  categoryKeys: string[];
  recommendedPackage: string;
  priceTag: string;
  url: string;
  featureHighlights: string[];
  samplePitchHook: string;
}

export const DEMO_STORES: DemoStore[] = [
  {
    id: 'fashion_wigs',
    name: 'ShopEase — Fashion, Wigs & Boutique Demo',
    shortLabel: '👗 Fashion & Wigs',
    icon: '👗',
    industry: 'Fashion, Wigs, Hair, Boutique & Shoes',
    categoryKeys: ['fashion', 'wig', 'hair', 'boutique', 'cloth', 'dress', 'shoe', 'bag', 'apparel', 'braid'],
    recommendedPackage: 'Starter Store (₦85,000)',
    priceTag: '₦85,000',
    url: 'https://www.veltrixhub.ng/demos/fashion',
    featureHighlights: [
      'Wig length, hair texture & dress size variant selectors',
      'Paystack card payment & direct transfer checkout',
      'Automated delivery fee calculation by Nigerian state',
      'Direct WhatsApp order notifications with customer order summary',
    ],
    samplePitchHook: 'customers can browse your pieces, select sizes/lengths, and order conveniently without waiting for DM replies',
  },
  {
    id: 'tech_gadgets',
    name: 'TechHub — Phones, Laptops & Gadgets Demo',
    shortLabel: '📱 Tech & Gadgets',
    icon: '📱',
    industry: 'Phones, Laptops, Gadgets & Electronics',
    categoryKeys: ['gadget', 'phone', 'laptop', 'tech', 'electronics', 'apple', 'samsung', 'audio', 'computer', 'accessory'],
    recommendedPackage: 'Business Store (₦180,000)',
    priceTag: '₦180,000',
    url: 'https://www.veltrixhub.ng/demos/tech-gadgets',
    featureHighlights: [
      'Device condition grades (Brand New, UK-Used, Open Box)',
      'Built-in Warranty & IMEI device verification portal',
      'Real-time order delivery tracking page',
      'Paystack card checkout & automated sales receipts',
    ],
    samplePitchHook: 'customers can check device specs, select storage options, verify warranties, and order without manual DM back-and-forth',
  },
  {
    id: 'perfumes_beauty',
    name: 'LuxeScent — Designer Perfumes & Fragrances',
    shortLabel: '💎 Perfumes & Scents',
    icon: '💎',
    industry: 'Perfumes, Scents, Fragrances & Cosmetics',
    categoryKeys: ['perfume', 'scent', 'fragrance', 'cosmetic', 'beauty', 'oil', 'skincare', 'makeup'],
    recommendedPackage: 'Starter Store (₦85,000)',
    priceTag: '₦85,000',
    url: 'https://www.veltrixhub.ng/demos/fashion',
    featureHighlights: [
      'Fragrance notes showcase (Top, Heart & Base notes)',
      'Bottle volume options (30ml, 50ml, 100ml)',
      'Gift packaging & scent combo bundling',
      'Instant WhatsApp order & Paystack checkout',
    ],
    samplePitchHook: 'buyers can view fragrance notes, choose bottle volumes, and place orders directly without waiting for DM price queries',
  },
];

/**
 * Automatically detects the best demo store for a given lead
 */
export const getBestDemoForLead = (industry?: string, businessName?: string): DemoStore => {
  const text = `${industry || ''} ${businessName || ''}`.toLowerCase();
  for (const demo of DEMO_STORES) {
    if (demo.categoryKeys.some((k) => text.includes(k))) {
      return demo;
    }
  }
  // Default fallback is Fashion & Wigs Demo
  return DEMO_STORES[0];
};

/**
 * Returns the live demo URL for the pitch
 */
export const getTrackedDemoUrl = (demo: DemoStore, _leadId?: string): string => {
  return demo.url;
};

