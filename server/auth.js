import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { db } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || crypto.createHash('sha256').update('voltcart-production-secret-key-v1').digest('hex');

export function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export function getTokenFromRequest(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7);
  }
  if (req.query && typeof req.query.token === 'string') {
    return req.query.token;
  }
  return null;
}

export function sanitizeUser(u) {
  if (!u) return null;
  let perms = [];
  try {
    perms = typeof u.permissions === 'string' ? JSON.parse(u.permissions) : (u.permissions || []);
  } catch {
    perms = [];
  }
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    permissions: perms,
    is_active: Boolean(u.is_active),
    created_at: u.created_at
  };
}

export function requireAuth(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = verifyToken(token);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Account inactive or not found' });
    }
    req.user = sanitizeUser(user);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

export function optionalAuth(req, _res, next) {
  const token = getTokenFromRequest(req);
  if (token) {
    try {
      const decoded = verifyToken(token);
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id);
      if (user && user.is_active) {
        req.user = sanitizeUser(user);
      }
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

export const ADMIN_ROLES = new Set(['super_admin', 'admin', 'order_manager', 'catalog_manager']);

export function requireAdmin(requiredPermission = null) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      if (!ADMIN_ROLES.has(req.user.role)) {
        return res.status(403).json({ error: 'Admin access required' });
      }
      if (requiredPermission && req.user.role !== 'super_admin') {
        const perms = req.user.permissions || [];
        if (!perms.includes('all') && !perms.includes(requiredPermission)) {
          return res.status(403).json({ error: `Missing permission: ${requiredPermission}` });
        }
      }
      next();
    });
  };
}

export function createPaymentSignature(gatewayOrderId, amount, userId) {
  return crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${gatewayOrderId}|${amount}|${userId}`)
    .digest('hex');
}

export function verifyPaymentSignature(gatewayOrderId, amount, userId, signature) {
  const expected = createPaymentSignature(gatewayOrderId, amount, userId);
  if (!signature || signature.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
