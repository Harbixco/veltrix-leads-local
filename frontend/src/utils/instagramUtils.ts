import { Lead } from '../types';

/**
 * Strips URLs, query params, slashes, and '@' symbols to return a pristine Instagram username
 */
export const cleanInstagramHandle = (input?: string): string => {
  if (!input) return '';
  let str = input.trim();

  // Strip query strings & hash
  str = str.split('?')[0].split('#')[0];

  // Strip common URL prefixes
  str = str.replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, '');

  // Strip trailing slashes
  str = str.replace(/\/+$/, '');

  // Strip leading '@'
  str = str.replace(/^@+/, '');

  return str.trim();
};

/**
 * Returns deep link that opens Instagram Direct Message on mobile or web
 */
export const getInstagramDMUrl = (input?: string): string => {
  const handle = cleanInstagramHandle(input);
  if (!handle) return 'https://www.instagram.com/direct/inbox/';
  return `https://ig.me/m/${handle}`;
};

/**
 * Returns punchy, high-converting Instagram DM pitch text
 */
export const generateInstagramDMPitch = (lead: Lead, demoUrl: string): string => {
  const handle = cleanInstagramHandle(lead.instagramUrl || lead.businessName);
  const bizName = lead.businessName || `@${handle}`;
  const industry = lead.industry ? lead.industry.toLowerCase() : 'fashion';

  return `Hey @${handle} 👋 Love your ${industry} collection!

I'm Abiodun from Veltrix Hub (https://veltrixhub.ng). We set up fast online checkout stores for Nigerian brands so your customers can view your pieces, pick sizes/options, and pay with Paystack directly — without waiting for DM replies.

Here is a quick live store demo we set up:
👉 ${demoUrl}

Would you like us to set up something similar for ${bizName} this week?`;
};

