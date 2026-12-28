import jwt from 'jsonwebtoken';
import { readDb } from '../db.js';

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Missing or invalid token' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const secret = process.env.JWT_SECRET || 'oryenza_super_secure_jwt_secret_key_2026_enterprise_982301';
    const decoded = jwt.verify(token, secret);
    const db = readDb();
    const user = db.users.find(u => String(u.id) === String(decoded.id));
    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found in system' });
    }
    req.user = user;
    next();
  } catch (err) {
    console.error('Auth verification failed:', err.message);
    return res.status(401).json({ success: false, error: 'Invalid or expired token', detail: err.message });
  }
}
