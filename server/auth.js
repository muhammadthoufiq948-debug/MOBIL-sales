import { db } from './db.js';
import {
  ADMIN_ROLES,
  signToken,
  verifyToken,
  getTokenFromRequest,
  createPaymentSignature,
  verifyPaymentSignature
} from './jwt.js';

export {
  ADMIN_ROLES,
  signToken,
  verifyToken,
  getTokenFromRequest,
  createPaymentSignature,
  verifyPaymentSignature
};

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
