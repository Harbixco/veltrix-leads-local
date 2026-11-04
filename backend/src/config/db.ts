import mongoose from 'mongoose';

let isConnected = false;

export const connectDB = async (): Promise<boolean> => {
  // Reuse existing connection across serverless invocations
  if (mongoose.connection.readyState >= 1) {
    isConnected = true;
    return true;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/veltrix_leads';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    isConnected = true;
    console.log(`[Veltrix Leads] MongoDB connected successfully: ${conn.connection.host}`);
    return true;
  } catch (error: any) {
    isConnected = false;
    console.warn(`[Veltrix Leads] MongoDB connection warning: ${error.message}`);
    console.warn(`[Veltrix Leads] Server will continue running. Ensure MongoDB Atlas or local MongoDB service is accessible.`);
    return false;
  }
};

mongoose.connection.on('disconnected', () => {
  isConnected = false;
  console.warn('[Veltrix Leads] MongoDB disconnected.');
});

mongoose.connection.on('reconnected', () => {
  isConnected = true;
  console.log('[Veltrix Leads] MongoDB reconnected.');
});

export const getDbStatus = () => ({
  connected: isConnected,
  host: isConnected ? mongoose.connection.host : null,
  name: isConnected ? mongoose.connection.name : null,
});
