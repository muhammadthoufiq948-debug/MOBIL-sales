import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'mobilcorner-data') : path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = process.env.VERCEL ? path.join(os.tmpdir(), 'mobilcorner-uploads') : path.join(ROOT_DIR, 'uploads');
export const STATIC_UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');

export function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
