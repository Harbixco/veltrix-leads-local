# Veltrix Leads

> Proprietary internal business prospecting, lead qualification, and client acquisition platform for **Veltrix Hub** ([https://veltrixhub.ng](https://veltrixhub.ng)).

---

## 🚀 Overview
**Veltrix Leads** helps Veltrix Hub systematically discover Nigerian businesses selling products across Instagram, Facebook, and WhatsApp without an e-commerce website. The platform streamlines:
- **Discovery**: Targeting commercial hubs across Nigeria (Lagos, Abuja, Ibadan, Osogbo, Port Harcourt, etc.).
- **Research & Qualification**: Transparent scoring (0–100) based on verified e-commerce readiness.
- **Package Matching**: Recommending Starter (₦85,000), Business (₦180,000), or Growth (₦300,000+) store packages.
- **Outreach & Conversion**: Generating personalized pitches with live demo store showcases.

---

## 🌐 Live Production Deployment

- **Web Dashboard:** [https://veltrix-leads.vercel.app](https://veltrix-leads.vercel.app)
- **API Server:** [https://veltrix-leads-api.vercel.app](https://veltrix-leads-api.vercel.app)
- **Health Check:** [https://veltrix-leads-api.vercel.app/api/health](https://veltrix-leads-api.vercel.app/api/health)

### Automated Vercel Crons
- **8:00 AM WAT (`0 7 * * *` UTC):** Ingests 20 fresh leads daily via `/api/prospecting/cron`.
- **6:00 PM WAT (`0 17 * * *` UTC):** Sends daily executive sales digest email to `officialveltrixhub@gmail.com` via `/api/analytics/daily-digest/cron`.

---

## 🛠️ Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Axios, Lucide React, Sonner.
- **Backend**: Node.js, Express.js, TypeScript, Mongoose, Zod, JWT, bcryptjs, Helmet, CORS.
- **Database**: MongoDB (Local or MongoDB Atlas cluster).

---

## 🏁 Quickstart

### 1. Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas URI)

### 2. Backend Setup
```bash
cd backend
npm install
# Configure your .env file
npm run dev
```
Backend runs on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 4. Default Bootstrap Admin
- **Email**: `officialveltrixhub@gmail.com`
- **Password**: `VeltrixAdmin2026!`
