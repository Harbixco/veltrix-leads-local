import { User } from '../models/User.js';

export const seedDefaultAdmin = async (): Promise<void> => {
  try {
    const adminEmail = (process.env.DEFAULT_ADMIN_EMAIL || 'officialveltrixhub@gmail.com').toLowerCase().trim();
    const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'VeltrixAdmin2026!';
    const adminName = process.env.DEFAULT_ADMIN_NAME || 'Abiodun (Veltrix Hub)';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const admin = new User({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'super_admin',
        isActive: true,
      });

      await admin.save();
      console.log(`[Veltrix Leads] Initial Super Admin initialized successfully: ${adminEmail}`);
    } else {
      console.log(`[Veltrix Leads] Admin account verified: ${adminEmail}`);
    }
  } catch (error: any) {
    console.warn(`[Veltrix Leads] Auto-seeding note: ${error.message}`);
  }
};
