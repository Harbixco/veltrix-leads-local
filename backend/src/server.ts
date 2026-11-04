import dotenv from 'dotenv';
dotenv.config();

// Auto-reloaded with multi-token Apify rotation
import app from './app.js';
import { connectDB } from './config/db.js';
import { seedDefaultAdmin } from './utils/seedAdmin.js';
import { MorningProspectingService } from './services/morningProspectingService.js';
import { DailyDigestService } from './services/dailyDigestService.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Attempt Database Connection
  const dbConnected = await connectDB();
  if (dbConnected) {
    await seedDefaultAdmin();
    // Initialize 8:00 AM WAT Daily Morning Prospecting Cron
    MorningProspectingService.initCron();
    // Initialize 6:00 PM WAT Daily Executive Sales Digest Cron
    DailyDigestService.initCron();
  }

  app.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`🚀 [Veltrix Leads] Server running on port ${PORT}`);
    console.log(`📡 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`🏢 Company: Veltrix Hub (https://veltrixhub.ng)`);
    console.log(`=================================================`);
  });
};

startServer().catch((error) => {
  console.error('[Veltrix Leads] Fatal startup error:', error);
  process.exit(1);
});
