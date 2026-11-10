import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/authRoutes.js';
import leadRoutes from './routes/leadRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import discoveryRoutes from './routes/discoveryRoutes.js';
import prospectingRoutes from './routes/prospectingRoutes.js';
import trackerRoutes from './routes/trackerRoutes.js';
import { getDbStatus, connectDB } from './config/db.js';
import { seedDefaultAdmin } from './utils/seedAdmin.js';

const app = express();

// Security HTTP headers
app.use(helmet());

// CORS configuration
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:3000',
  'https://veltrixhub.ng',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, postman) or matching allowed
      if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
        callback(null, true);
      } else {
        callback(null, true); // Dev flexible origin
      }
    },
    credentials: true,
  })
);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Request logging in development
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Serverless / Fluid DB Auto-connection middleware
let isInitialized = false;
app.use(async (_req: Request, _res: Response, next: NextFunction) => {
  if (!isInitialized) {
    try {
      const ok = await connectDB();
      if (ok) {
        await seedDefaultAdmin();
        isInitialized = true;
      }
    } catch (err) {
      console.warn('[Veltrix Leads] Background DB connect notice:', err);
    }
  }
  next();
});

// Root API Welcome & Status (Avoid 404 when visiting root URL directly in browser)
app.get('/', (_req: Request, res: Response) => {
  const dbStatus = getDbStatus();
  res.status(200).json({
    status: 'healthy',
    service: 'Veltrix Leads CRM Platform API',
    company: 'Veltrix Hub',
    website: 'https://veltrixhub.ng',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'production',
    database: {
      connected: dbStatus.connected,
      host: dbStatus.host,
      databaseName: dbStatus.name,
    },
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      leads: '/api/leads',
      discovery: '/api/discovery',
      prospecting: '/api/prospecting',
      analytics: '/api/analytics',
      tracker: '/api/tracker',
    },
    timestamp: new Date().toISOString(),
  });
});

app.get('/api', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    service: 'Veltrix Leads CRM Platform API',
    company: 'Veltrix Hub',
    version: '1.0.0',
    healthCheck: '/api/health',
    timestamp: new Date().toISOString(),
  });
});

// Auth route rate limiting (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 requests per window
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// System Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  const dbStatus = getDbStatus();
  res.status(200).json({
    status: 'healthy',
    service: 'Veltrix Leads CRM Platform API',
    company: 'Veltrix Hub',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    database: {
      connected: dbStatus.connected,
      host: dbStatus.host,
      databaseName: dbStatus.name,
    },
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/discovery', discoveryRoutes);
app.use('/api/prospecting', prospectingRoutes);
app.use('/api/tracker', trackerRoutes);

// 404 Handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Requested API endpoint not found',
  });
});

// Global Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Veltrix Leads] Unhandled error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'An unexpected internal server error occurred',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

export default app;
