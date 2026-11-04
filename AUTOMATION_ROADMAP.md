# Veltrix Leads — High-Impact Automation Roadmap

> **Platform:** Veltrix Leads CRM & Sales Outreach Engine  
> **Company:** Veltrix Hub ([veltrixhub.ng](https://veltrixhub.ng))  
> **Target Audience:** Nigerian Boutique, Wig, Fashion, Perfume & Gadget Vendors  
> **Offer Structure:** Starter Store (₦85,000) • Business Store (₦180,000) • Growth Store (₦300,000+)  
> **Active Demo:** [ShopEase Luxury Fashion & Beauty Demo](https://www.veltrixhub.ng/demos/gadgets)  
> **Last Updated:** October 2026

---

## 1. Current Verified Platform Status

- **Database:** MongoDB Atlas live with real Nigerian leads and 0 mock/dummy records.
- **Google Places Multi-District Live API:** Active with Google Cloud key (`AIzaSy...`). Scans 6 commercial districts in parallel per Nigerian city (e.g. Wuse 2, Maitama, Gwarinpa, Lekki, Ikeja, Victoria Island), delivering 100+ high-quality leads per search with phone numbers and 0 websites.
- **Apify Instagram Vendor Discovery:** Active with multi-token pool rotation and safety cost cap ($0.05/search). Extracts Instagram handles (`@handle`), post captions, WhatsApp phone numbers (`+234...`), and follower counts.
- **Official Gmail Integration:** Active with `officialveltrixhub@gmail.com` SMTP engine for 1-click proposal dispatch and automatic lead status updates.

---

## 2. Priority Automations Roadmap

### Automation 1: WhatsApp "Queue Mode" (Rapid-Fire Outreach Dispatcher)
* **Goal:** Pitch 30 vendors in under 5 minutes without manual tab switching.
* **Problem Solved:** Currently, clicking into each lead, clicking WhatsApp, waiting for WhatsApp Web, and returning to the CRM takes 1–2 minutes per lead.
* **How It Works:**
  1. In the **Leads List** or **Outreach Studio**, select a batch of 10–30 uncontacted leads.
  2. Click **"Start Outreach Queue"**.
  3. A persistent bottom drawer appears with:
     - Vendor Name, City, Instagram `@handle`, and Phone Number.
     - Pre-filled custom pitch message with live ShopEase demo link.
     - **"Send WhatsApp & Next"** button (or keyboard shortcut: `Enter` or `Spacebar`).
  4. The system opens WhatsApp Web in a popup tab, marks the lead as `Contacted` in the database, increments outreach statistics, and instantly loads the next lead.

---

### Automation 2: Automated 48-Hour Follow-Up Scheduler & Reminder Engine
* **Goal:** Double response and conversion rates through disciplined multi-touch follow-ups.
* **The Reality in Nigeria:** Over 80% of vendors miss or delay reading initial outreach messages because their WhatsApp and Instagram DMs are flooded with customer queries and payment confirmations. Conversions happen on touchpoint 2 and 3.
* **How It Works:**
  1. **Auto-Trigger:** Whenever a lead is contacted (via WhatsApp or Gmail), the backend automatically schedules a **Follow-Up task for 48 hours later**.
  2. **Smart Due Queue:** The [Follow-ups Page](file:///c:/Users/HP/Desktop/veltrix-leads/frontend/src/pages/followups/FollowUpsPage.tsx) shows a **"Due Today"** badge counter.
  3. **One-Click Bump Templates:**
     - **Touch 2 (48h Bump):** *"Hi [Name], just following up to make sure you saw the ShopEase demo store link. Did you have any questions about how the Paystack integration works?"*
     - **Touch 3 (Day 5 Urgency):** *"Hi [Name], we're onboarding 3 boutique stores this week for our Starter Store setup (₦85,000) with a free .com.ng domain. Let me know if you want to lock in a slot before Friday."*

---

### Automation 3: AI Hyper-Personalized Pitch Generator (Gemini / OpenAI API)
* **Goal:** Increase pitch response rates from ~5% to 25%+ with custom contextual hooks.
* **Problem Solved:** Generic pitch templates look like automated broadcasts and are easily ignored by busy store owners.
* **How It Works:**
  1. The backend feeds the lead's metadata (Business Name, City, Category, Instagram Bio, Follower Count, Recent Post Snippets) into an AI prompt.
  2. In <1 second, the AI generates a natural, highly tailored 3-sentence hook:
     > *"Saw your luxury braided wigs on Instagram @bertolux — your handmade lightweight units look stunning! Noticed you take orders manually in DMs with bank transfers. With your volume, how much time do you lose daily sending account details and calculating delivery? We built an automated ShopEase online store that accepts Paystack/cards and automates shipping for you..."*
  3. Generates 3 tone variants: **Direct & Professional**, **Casual & Friendly (Naija Business Style)**, or **Urgent / ROI-Focused**.

---

### Automation 4: Scheduled Daily "Morning Prospecting" Cron Job
* **Goal:** Wake up every morning to a fresh list of 20 uncontacted hot leads waiting on your dashboard.
* **How It Works:**
  1. A backend cron job (running via `node-cron` every morning at **8:00 AM WAT**).
  2. Queries Google Places and Instagram for high-demand niches (alternating Lagos and Abuja across Fashion, Perfumes, and Beauty).
  3. Automatically runs deduplication checks against existing CRM records.
  4. Tags qualified leads into a **"Today's Morning Batch"** queue with high readiness scores.
  5. Displays a prominent morning banner on the dashboard: *"☀️ Good morning! 20 fresh leads ingested today — [Start Outreach Queue]"*.

---

### Automation 5: Multi-Store Demo Switcher in Outreach Studio
* **Goal:** Pitch the exact demo store that matches the vendor's niche in 1 click.
* **How It Works:**
  1. Outreach Studio provides a 1-click **Demo Store Selector**:
     - **Fashion, Wigs & Beauty:** `https://www.veltrixhub.ng/demos/gadgets` (ShopEase Store)
     - **Perfumes & Scents:** Custom Perfume Demo Link
     - **Phones, Laptops & Gadgets:** Electronics Store Demo Link
  2. Changing the demo dynamically updates:
     - The demo link in the pitch text.
     - The feature highlights (e.g. wig length options vs perfume fragrance notes vs phone IMEI/warranty).
     - The recommended package pricing (Starter ₦85k vs Business ₦180k).

---

## 3. Recommended Implementation Order

| Phase | Feature | Complexity | Impact | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | **WhatsApp "Queue Mode"** | Low (Frontend UI drawer) | ⚡ **Immediate 5x Speedup** | ✅ **Completed** |
| **Phase 2** | **Automated 48h Follow-up Trigger** | Low-Medium (DB trigger + reminders) | 💰 **Highest Revenue Impact** | ✅ **Completed** |
| **Phase 3** | **AI Personalized Pitch Generator** | Medium (Gemini API integration) | 🎯 **2x–3x Response Rate** | ✅ **Completed** |
| **Phase 4** | **Multi-Store Demo Switcher** | Low (Template toggle) | 🛍️ **Higher Pitch Relevance** | ✅ **Completed** |
| **Phase 5** | **Morning Prospecting Cron Job** | Medium (Background scheduler) | ⏰ **Zero-Effort Daily Pipeline** | ✅ **Completed** |
| **Phase 6** | **Demo Store "Click & View" Tracker** | Low-Medium (Redirect API + Intent Score) | 🔥 **Instant Hot Lead Detection** | ✅ **Completed** |
| **Phase 7** | **6:00 PM WAT Executive Sales Digest** | Low (Cron + HTML Email via Gmail) | 📊 **Hands-Free Daily Sales Summary** | ✅ **Completed** |
| **Phase 8** | **Multi-Channel Instagram DM Deep Link** | Low (Handle cleanup + `ig.me` dispatcher) | 📱 **Dual-Channel Outreach Coverage** | ✅ **Completed** |
| **Phase 9** | **14-Day Stale Lead Re-Activation Offer** | Low-Medium (Filter + Flash Offer Generator)| 🔄 **Recover Dormant Pipeline** | ✅ **Completed** |
| **Phase 10** | **Cloud Production Deployment on Vercel** | Medium (Serverless API + Vite SPA + Vercel Crons) | 🚀 **Live Anywhere, 24/7 Automated Pipeline** | ✅ **Completed** |

---

## 4. Production Deployment Overview (Vercel)

- **Frontend (Web App):** [https://veltrix-leads.vercel.app](https://veltrix-leads.vercel.app)
  - Vite SPA with client-side routing rewrites (`vercel.json`).
  - Securely wired to production backend via `VITE_API_URL`.
- **Backend (API):** [https://veltrix-leads-api.vercel.app](https://veltrix-leads-api.vercel.app)
  - Serverless Express application (`api/index.ts`) with cached MongoDB Atlas connection pooling.
  - Fully authenticated JWT security and seeded admin (`officialveltrixhub@gmail.com`).
- **Automated Vercel Crons:**
  - **8:00 AM WAT (`0 7 * * *` UTC):** Ingests 20 fresh leads daily from Nigerian commercial districts via `/api/prospecting/cron`.
  - **6:00 PM WAT (`0 17 * * *` UTC):** Dispatches daily executive sales digest email to `officialveltrixhub@gmail.com` via `/api/analytics/daily-digest/cron`.

---

## 5. Extended Automation Specifications

### Phase 6: Demo Store "Click & View" Real-Time Tracker
* **Goal:** Detect the exact second a vendor clicks the demo link, bump their readiness to 95% (Hot Prospect), and log store visit count.
* **How It Works:**
  1. Pitch links use a tracking URL: `https://veltrix-leads-api.vercel.app/api/tracker/demo/:leadId?store=fashion` (or fallback directly to live VeltrixHub demo store).
  2. Endpoint registers click event in Lead document:
     - Increments `demoViewsCount`
     - Sets `lastDemoViewedAt = new Date()`
     - Sets `status = 'Interested'` or appends high-priority tag if previously `Contacted`
     - Adds entry to `activityHistory`: *"Lead viewed [Fashion] Demo store from WhatsApp/Email"*
  3. Immediately 302 redirects lead to target demo store (`https://www.veltrixhub.ng/demos/fashion` or `/demos/gadgets`).
  4. Frontend UI displays a pulsing **🔥 Viewed Demo (2x)** badge on the lead card.

### Phase 7: 6:00 PM WAT Daily Executive Sales Digest
* **Goal:** Automated daily 6:00 PM WAT email report to `officialveltrixhub@gmail.com`.
* **How It Works:**
  1. Vercel cron triggers `/api/analytics/daily-digest/cron` every day at 17:00 UTC (18:00 WAT).
  2. Aggregates today's leads contacted, follow-ups sent, new pipeline added, and follow-ups due tomorrow.
  3. Sends responsive HTML email via configured Gmail SMTP.
  4. Includes manual "Send Test Digest" button in Dashboard.

### Phase 8: Multi-Channel Instagram DM Deep-Link Engine
* **Goal:** 1-click Instagram DM launcher for fashion, wig, and perfume vendors on Instagram.
* **How It Works:**
  1. Cleans Instagram handles (`@handle` -> `handle`).
  2. Generates direct message URL `https://ig.me/m/{handle}`.
  3. Adds "Open Instagram DM" button in WhatsApp Queue Drawer, Lead Drawer, and Outreach Studio.
  4. Copies Instagram-tailored pitch variant to clipboard automatically.

### Phase 9: 14-Day Stale Lead Flash Offer Re-Activation
* **Goal:** Automatically resurrect leads who went cold after 14 days with an irresistible limited-time offer.
* **How It Works:**
  1. Backend filter query finds leads where `status == 'Contacted'` and `updatedAt <= now - 14 days`.
  2. Follow-Ups page adds a **"14-Day Stale Leads"** tab.
  3. Provides 1-click **"Flash Offer"** template: *"Free .com.ng domain + free logo refresh for 3 brands this weekend"*.

---

## 6. Target Geography & Multi-District Engine (All 36 States + FCT)

The platform supports **all 36 Nigerian States + FCT Abuja**, plus major commercial hubs:
- **Lagos:** Lekki Phase 1, Ikeja, Victoria Island, Surulere, Yaba, Ikoyi.
- **Abuja FCT:** Wuse 2, Maitama, Gwarinpa, Garki, Jabi, Utako.
- **Port Harcourt:** GRA Phase 2, Peter Odili Road, Trans Amadi, Aba Road.
- **Ibadan:** Bodija, Ring Road, Dugbe, Jericho, Oluyole.
- **Commercial Hubs:** Kano, Kaduna, Onitsha, Aba, Warri, Asaba, Benin City, Enugu, Owerri, Uyo, Calabar, Abeokuta, Akure, Osogbo, Ilorin, Jos, and all 36 States.
- **District Mapping:** Defined in [`backend/src/services/discoveryService.ts`](file:///c:/Users/HP/Desktop/veltrix-leads/backend/src/services/discoveryService.ts) and shared in [`frontend/src/config/nigerianLocations.ts`](file:///c:/Users/HP/Desktop/veltrix-leads/frontend/src/config/nigerianLocations.ts) with grouped `<optgroup>` UI dropdowns.

---

## 7. WhatsApp Outbound Playbook & Account Safety Guidelines

### Safe Daily Outreach Volumes
| Stage | Recommended Volume | Daily Schedule |
| :--- | :--- | :--- |
| **Warm-Up (First 7 Days)** | **15 – 25 vendors/day** | 10 in Morning (10:30 AM) • 10 in Afternoon (2:30 PM) |
| **Established Rhythm (Week 2+)** | **30 – 40 vendors/day** | 15–20 Morning • 15–20 Afternoon |
| **Safe Maximum Ceiling** | **50 vendors/day** | Split across 3 separate windows |

### 4 Anti-Ban Rules
1. **Always Use the Real Store Name:** Every pitch starts with `Hello [Store Name]! 👋` to eliminate spam reports.
2. **Rotate Tones in Queue Mode:** Alternate between *Naija Friendly*, *ROI Focused*, and *✨ AI Personalize*.
3. **Use WhatsApp Business:** Complete profile with logo and `https://veltrixhub.ng` link.
4. **Natural 10–15s Pauses:** Avoid robot-speed firing; take natural human pauses between dispatches.

---

## 8. High-Converting Fashion Keywords Cheat Sheet

- **Premium Female Boutiques (₦180,000 Business Store):** `Luxury Boutique`, `Ready to Wear` / `RTW`, `Turkish Wear Boutique`, `Female Luxury Apparel`, `Designer Dresses`.
- **Fast-Fashion & Instagram Drops (₦85,000 Starter Store):** `Trending Female Outfits`, `Two Piece Sets`, `Corporate Wears for Ladies`, `First Grade Thrift`, `Casual Chic Outfits`.
- **Men’s Fashion & Streetwear:** `Men Luxury Boutique`, `Men Urban Wear`, `Senator & Native Wears`, `Men Designer Shirts`.
- **Instagram Engine Terms:** `rtw vendor lagos`, `luxury boutique abuja`, `thrift vendor lagos`, `clothing plug`, `#lagosboutique`.

---

## 9. Complete Project History & Changelog

### Version 1.2.0 (November 2, 2026)
- **Database Cleared:** Purged all 80 initial/test leads from MongoDB Atlas cluster; preserved Super Admin user (`officialveltrixhub@gmail.com`).
- **All 36 Nigerian States + FCT:** Expanded discovery selectors to cover all 36 States and 40+ key commercial hubs with `<optgroup>` UI styling.
- **Backend Multi-District Expansion:** Added district mappings for Kano, Kaduna, Onitsha, Aba, Warri, Asaba, Owerri, Uyo, Calabar, Jos, and all 36 States.
- **Vercel Production Deployment:** Built and redeployed backend API (`https://veltrix-leads-api.vercel.app`) and frontend SPA (`https://veltrix-leads.vercel.app`).
- **Verified End-to-End Search:** Verified live discovery search against Onitsha commercial zones yielding 55 verified local stores.

### Version 1.1.0 (November 1, 2026)
- **Production Serverless Architecture:** Built `backend/api/index.ts` handler with cached Mongoose connection pooling.
- **Vercel Crons Integrated:** Configured UTC cron triggers for 8:00 AM WAT prospecting and 6:00 PM WAT daily digest.
- **Environment Ingestion:** Automated deployment of 11 production secrets and environment variables to Vercel.
- **Live Demo Stores Configured:** Updated outreach links to point to official `veltrixhub.ng/demos/fashion` and `/demos/gadgets`.

### Version 1.0.0 (October 2026)
- Initial release with Google Places live engine, Apify Instagram multi-token scraper, Gemini AI pitch generator, and WhatsApp Queue Mode.

---

*This document is stored in the project root at `AUTOMATION_ROADMAP.md` for reference whenever you're ready to implement.*
