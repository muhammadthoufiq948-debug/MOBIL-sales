import { User } from './models.js';
import { verifyToken, getTokenFromRequest, ADMIN_ROLES } from '../auth.js';

export function sanitizeMongoUser(u) {
  if (!u) return null;
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    role: u.role,
    permissions: u.permissions || [],
    is_active: Boolean(u.is_active),
    created_at: u.created_at
  };
}

export async function requireAuthMongo(req, res, next) {
  const token = getTokenFromRequest(req);
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Account inactive or not found' });
    }
    req.user = sanitizeMongoUser(user);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

export function requireAdminMongo(requiredPermission = null) {
  return (req, res, next) => {
    requireAuthMongo(req, res, () => {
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
