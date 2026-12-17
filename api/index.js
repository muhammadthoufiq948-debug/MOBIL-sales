import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import { connectMongo } from '../server/mongo/connect.js';
import { seedMongoIfEmpty } from '../server/mongo/seed.js';
import { User } from '../server/mongo/models.js';
import mongoPublicRoutes from '../server/mongo/public.js';
import mongoCustomerRoutes from '../server/mongo/customer.js';
import mongoAdminRoutes from '../server/mongo/admin.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

let mongoReadyPromise = null;
async function ensureMongoReady() {
  if (!mongoReadyPromise) {
    mongoReadyPromise = (async () => {
      await connectMongo();
      await seedMongoIfEmpty();
      // Ensure primary admin email muhammadthoufiq948@gmail.com exists
      const targetEmail = 'muhammadthoufiq948@gmail.com';
      const existing = await User.findOne({ email: targetEmail });
      if (!existing) {
        await User.create({
          name: 'Muhammad Thoufiq',
          email: targetEmail,
          phone: '9481448131',
          password_hash: bcrypt.hashSync('Admin@123', 10),
          role: 'super_admin',
          permissions: ['all'],
          is_active: true
        });
      } else if (existing.role !== 'super_admin') {
        existing.role = 'super_admin';
        existing.permissions = ['all'];
        await existing.save();
      }
    })();
  }
  return mongoReadyPromise;
}

app.get('/api/health', async (_req, res) => {
  if (!process.env.MONGODB_URI) {
    return res.json({
      ok: false,
      service: 'Mobil Corner API',
      database: 'unconfigured',
      error: 'MONGODB_URI is missing in Vercel Environment Variables'
    });
  }
  try {
    await ensureMongoReady();
    res.json({ ok: true, service: 'Mobil Corner API', database: 'mongodb' });
  } catch (err) {
    res.status(500).json({ ok: false, database: 'mongodb_error', error: err.message });
  }
});

app.use('/api', async (_req, res, next) => {
  if (!process.env.MONGODB_URI) {
    return res.status(503).json({
      error: 'MONGODB_URI is not configured in Vercel Environment Variables.'
    });
  }
  try {
    await ensureMongoReady();
    next();
  } catch (err) {
    mongoReadyPromise = null;
    res.status(500).json({ error: `Database connection error: ${err.message}` });
  }
});

app.use('/api/public', mongoPublicRoutes);
app.use('/api', mongoCustomerRoutes);
app.use('/api/admin', mongoAdminRoutes);

app.use((err, _req, res, _next) => {
  console.error('Vercel API error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

export default app;
