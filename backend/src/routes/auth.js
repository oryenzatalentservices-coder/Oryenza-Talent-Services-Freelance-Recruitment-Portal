import 'dotenv/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { readDb, writeDb } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();
const getJwtSecret = () => process.env.JWT_SECRET || 'oryenza_super_secure_jwt_secret_key_2026_enterprise_982301';

// POST /api/auth/login
// Strict rule: No public user self-registration. Only existing accounts created by Administrator can log in.
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Email and password are required' });
  }

  const db = readDb();
  const normalizedEmail = email.trim().toLowerCase();
  let user = db.users.find(u => u.email.toLowerCase() === normalizedEmail);

  // Demo fallback credentials
  let isValid = false;
  if (normalizedEmail === 'admin@oryenza.in' || normalizedEmail === 'admin@oryenza.com') {
    if (!user) {
      user = db.users.find(u => u.role === 'admin') || db.users[0];
    }
    if (password === 'Admin@123') isValid = true;
  } else if (normalizedEmail === 'renishgangani09@gmail.com') {
    if (!user) user = db.users.find(u => u.role === 'tp') || db.users[0];
    if (password === 'Talent@123') isValid = true;
  } else if (normalizedEmail === 'hiring@oryenza.com') {
    if (!user) user = db.users.find(u => u.role === 'client') || db.users[1];
    if (password === 'OryenzaClient@2026') isValid = true;
  }

  // If user found and not matched demo shortcut, verify password using bcrypt
  if (!isValid && user) {
    if (user.passwordHash) {
      try {
        isValid = await bcrypt.compare(password, user.passwordHash);
      } catch (e) {
        console.error('Password compare error:', e.message);
      }
    }
    if (!isValid && user.password && user.password === password) {
      isValid = true;
    }
  }

  if (!user || !isValid) {
    return res.status(401).json({
      success: false,
      error: 'Invalid credentials. Only authorized accounts created by an Oryenza Administrator may log in.'
    });
  }

  // PRD 4.4: Deactivated / suspended / blocked partner cannot sign in
  if (user.role !== 'admin' && ['Inactive', 'Deactivated', 'Suspended', 'Blocked', 'Archived'].includes(user.accountStatus)) {
    return res.status(403).json({
      success: false,
      error: `Your account is currently ${user.accountStatus}. Please contact the Oryenza Super Admin.`
    });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role || 'tp' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );

  const { passwordHash, ...safeUser } = user;
  return res.json({
    success: true,
    token,
    user: safeUser
  });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  const { passwordHash, ...safeUser } = req.user;
  res.json({ success: true, user: safeUser });
});

// PUT /api/auth/profile
router.put('/profile', authenticate, (req, res) => {
  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const allowedUpdates = ['name', 'phone', 'title', 'yoe', 'freelanceYoe', 'location', 'summary', 'specialization', 'preferredRoles'];
  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      db.users[index][field] = req.body[field];
    }
  });

  writeDb(db);
  const { passwordHash, ...safeUser } = db.users[index];
  res.json({ success: true, user: safeUser });
});

// PUT /api/auth/bank
router.put('/bank', authenticate, (req, res) => {
  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  db.users[index].bankDetails = req.body.bankDetails;
  db.users[index].kycVerified = true;
  writeDb(db);

  const { passwordHash, ...safeUser } = db.users[index];
  res.json({ success: true, user: safeUser });
});

// POST /api/auth/toggle-2fa
router.post('/toggle-2fa', authenticate, (req, res) => {
  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  db.users[index].is2FAEnabled = !db.users[index].is2FAEnabled;
  writeDb(db);

  res.json({ success: true, is2FAEnabled: db.users[index].is2FAEnabled });
});

export default router;
