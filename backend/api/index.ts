import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { seedDefaultAdmin } from '../src/utils/seedAdmin.js';

let isInitialized = false;

export default async function handler(req: any, res: any) {
  // Ensure database is connected and initial admin verified
  if (!isInitialized) {
    const dbConnected = await connectDB();
    if (dbConnected) {
      await seedDefaultAdmin();
      isInitialized = true;
    }
  }

  return app(req, res);
}

