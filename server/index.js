import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, UPLOADS_DIR } from './db.js';
import { seedDatabase } from './seed.js';
import publicRoutes from './routes/public.js';
import customerRoutes from './routes/customer.js';
import adminRoutes from './routes/admin.js';

seedDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'VoltCart Marketplace API' });
});

app.use('/api/public', publicRoutes);
app.use('/api', customerRoutes);
app.use('/api/admin', adminRoutes);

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

app.listen(PORT, () => {
  console.log(`VoltCart server running at http://localhost:${PORT}`);
});
