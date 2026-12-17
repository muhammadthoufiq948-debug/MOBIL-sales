import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, UPLOADS_DIR, STATIC_UPLOADS_DIR } from './paths.js';
import { connectMongo } from './mongo/connect.js';
import { seedMongoIfEmpty } from './mongo/seed.js';
import mongoPublicRoutes from './mongo/public.js';
import mongoCustomerRoutes from './mongo/customer.js';
import mongoAdminRoutes from './mongo/admin.js';

const USE_MONGO = Boolean(process.env.MONGODB_URI);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));
if (STATIC_UPLOADS_DIR !== UPLOADS_DIR) {
  app.use('/uploads', express.static(STATIC_UPLOADS_DIR));
}

let mongoReadyPromise = null;
async function ensureMongoReady() {
  if (!mongoReadyPromise) {
    mongoReadyPromise = (async () => {
      await connectMongo();
      await seedMongoIfEmpty();
    })();
  }
  return mongoReadyPromise;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Mobil Corner Marketplace API',
    database: USE_MONGO ? 'mongodb' : (process.env.VERCEL ? 'unconfigured' : 'sqlite')
  });
});

if (USE_MONGO) {
  app.use('/api', async (_req, _res, next) => {
    try {
      await ensureMongoReady();
      next();
    } catch (err) {
      next(err);
    }
  });
  app.use('/api/public', mongoPublicRoutes);
  app.use('/api', mongoCustomerRoutes);
  app.use('/api/admin', mongoAdminRoutes);
} else if (process.env.VERCEL) {
  app.use('/api', (_req, res) => {
    res.status(503).json({
      error: 'MONGODB_URI is not configured in Vercel Environment Variables. Add MONGODB_URI and redeploy.'
    });
  });
} else {
  const [{ seedDatabase }, { default: sqlitePublic }, { default: sqliteCustomer }, { default: sqliteAdmin }] =
    await Promise.all([
      import('./seed.js'),
      import('./routes/public.js'),
      import('./routes/customer.js'),
      import('./routes/admin.js')
    ]);
  seedDatabase();
  app.use('/api/public', sqlitePublic);
  app.use('/api', sqliteCustomer);
  app.use('/api/admin', sqliteAdmin);
}

const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Mobil Corner server running at http://localhost:${PORT} (DB: ${USE_MONGO ? 'MongoDB' : 'SQLite'})`);
  });
}

export default app;
