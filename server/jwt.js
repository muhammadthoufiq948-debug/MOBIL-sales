import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

const JWT_SECRET = process.env.JWT_SECRET || crypto.createHash('sha256').update('voltcart-production-secret-key-v1').digest('hex');

export const ADMIN_ROLES = new Set(['super_admin', 'admin', 'order_manager', 'catalog_manager']);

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
