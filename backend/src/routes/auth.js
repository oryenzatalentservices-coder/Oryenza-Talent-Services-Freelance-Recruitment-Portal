import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { readDb, writeDb, persistUser, removeUser, persistToMySql } from '../db.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { uploadAvatar, uploadCover } from '../middleware/upload.js';
import { sendOtpEmail, isSmtpConfigured } from '../utils/mailer.js';

// In-memory OTP store (key -> { otp, expiresAt, attempts, lastSentAt, meta })
const otpStore = new Map();
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_COOLDOWN_MS = 30 * 1000; // 30 seconds
const OTP_MAX_ATTEMPTS = 5;

function createOtpEntry(key, meta = {}) {
  const existing = otpStore.get(key);
  const now = Date.now();
  if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    return { error: `Please wait ${waitSec}s before requesting another code.`, status: 429 };
  }
  const otp = String(crypto.randomInt(100000, 1000000));
  otpStore.set(key, { otp, expiresAt: now + OTP_TTL_MS, attempts: 0, lastSentAt: now, meta });
  return { otp };
}

function checkOtpEntry(key, submittedOtp) {
  const entry = otpStore.get(key);
  if (!entry) return { ok: false, error: 'No verification code requested or it has expired. Please request a new code.' };
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(key);
    return { ok: false, error: 'Verification code has expired. Please request a new code.' };
  }
  if (entry.attempts >= OTP_MAX_ATTEMPTS) {
    otpStore.delete(key);
    return { ok: false, error: 'Too many incorrect attempts. Please request a new code.' };
  }
  entry.attempts += 1;
  if (String(submittedOtp || '').trim() !== entry.otp) {
    const left = Math.max(0, OTP_MAX_ATTEMPTS - entry.attempts);
    return { ok: false, error: `Invalid verification code.${left > 0 ? ` ${left} attempt(s) left.` : ''}` };
  }
  const meta = entry.meta || {};
  otpStore.delete(key);
  return { ok: true, meta };
}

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

// POST /api/auth/avatar — Upload profile photo & persist to MySQL
router.post('/avatar', authenticate, (req, res) => {
  uploadAvatar.single('avatar')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message || 'Photo upload failed.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please select an image file.' });
    }
    const db = readDb();
    const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    db.users[index].avatar = avatarUrl;
    writeDb(db);
    await persistUser(db.users[index]);

    const { passwordHash, ...safeUser } = db.users[index];
    return res.json({ success: true, avatar: avatarUrl, user: safeUser });
  });
});

// POST /api/auth/cover — Upload profile banner/cover photo & persist to MySQL
router.post('/cover', authenticate, (req, res) => {
  uploadCover.single('cover')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ success: false, error: err.message || 'Cover upload failed.' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please select a banner image file.' });
    }
    const db = readDb();
    const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
    if (index === -1) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    const coverUrl = `/uploads/covers/${req.file.filename}`;
    db.users[index].coverImage = coverUrl;
    writeDb(db);
    await persistUser(db.users[index]);

    const { passwordHash, ...safeUser } = db.users[index];
    return res.json({ success: true, coverImage: coverUrl, user: safeUser });
  });
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res) => {
  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) {
    return res.status(404).json({ success: false, error: 'User not found' });
  }

  const allowedUpdates = ['name', 'phone', 'title', 'yoe', 'freelanceYoe', 'location', 'summary', 'specialization', 'preferredRoles', 'avatar', 'coverImage'];
  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      db.users[index][field] = req.body[field];
    }
  });

  writeDb(db);
  await persistUser(db.users[index]);
  const { passwordHash, ...safeUser } = db.users[index];
  res.json({ success: true, user: safeUser });
});

async function verifyUserPassword(user, password) {
  if (!user || !password) return false;
  if (user.passwordHash) {
    try {
      const ok = await bcrypt.compare(password, user.passwordHash);
      if (ok) return true;
    } catch {}
  }
  if (user.password && user.password === password) return true;
  const email = String(user.email || '').toLowerCase();
  if ((email === 'admin@oryenza.in' || email === 'admin@oryenza.com') && password === 'Admin@123') return true;
  if (email === 'renishgangani09@gmail.com' && password === 'Talent@123') return true;
  if (email === 'hiring@oryenza.com' && password === 'OryenzaClient@2026') return true;
  return false;
}

// POST /api/auth/change-email/request-otp — Step 1 of 2: verify current password & send 6-digit OTP to new email
router.post('/change-email/request-otp', authenticate, async (req, res) => {
  const { newEmail, currentPassword } = req.body || {};
  const normalized = String(newEmail || '').trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }
  if (!currentPassword) {
    return res.status(400).json({ success: false, error: 'Current password is required.' });
  }

  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) return res.status(404).json({ success: false, error: 'User not found.' });

  const user = db.users[index];
  if (normalized === String(user.email || '').toLowerCase()) {
    return res.status(400).json({ success: false, error: 'New email must be different from your current email.' });
  }

  const validPwd = await verifyUserPassword(user, currentPassword);
  if (!validPwd) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  const taken = db.users.some((u, i) => i !== index && String(u.email || '').toLowerCase() === normalized);
  if (taken) {
    return res.status(409).json({ success: false, error: 'This email address is already registered to another account.' });
  }

  const key = `email-change:${user.id}`;
  const created = createOtpEntry(key, { newEmail: normalized });
  if (created.error) {
    return res.status(created.status || 429).json({ success: false, error: created.error });
  }

  const mailRes = await sendOtpEmail({
    to: normalized,
    otp: created.otp,
    purpose: 'change-email',
    recipientName: user.name || 'Talent Partner'
  });

  if (mailRes.smtpConfigured && !mailRes.sent) {
    otpStore.delete(key);
    return res.status(502).json({ success: false, error: mailRes.reason || 'Failed to send verification email.' });
  }

  return res.json({
    success: true,
    newEmail: normalized,
    emailSent: mailRes.sent,
    smtpConfigured: isSmtpConfigured(),
    cooldownSeconds: 30,
    expiresInSeconds: 600,
    message: mailRes.sent
      ? `Verification code sent to ${normalized}.`
      : 'SMTP server is not configured yet. Once SMTP is added in backend/.env, codes will be emailed directly.'
  });
});

// POST /api/auth/change-email/verify-otp — Step 2 of 2: verify OTP & update sign-in email in MySQL
router.post('/change-email/verify-otp', authenticate, async (req, res) => {
  const { otp } = req.body || {};
  if (!/^\d{6}$/.test(String(otp || '').trim())) {
    return res.status(400).json({ success: false, error: 'Please enter the 6-digit verification code.' });
  }

  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) return res.status(404).json({ success: false, error: 'User not found.' });

  const user = db.users[index];
  const check = checkOtpEntry(`email-change:${user.id}`, otp);
  if (!check.ok) {
    return res.status(400).json({ success: false, error: check.error });
  }

  const normalized = String(check.meta.newEmail || '').trim().toLowerCase();
  if (!normalized) {
    return res.status(400).json({ success: false, error: 'Pending email change not found. Please start again.' });
  }

  user.email = normalized;
  for (const app of db.applications || []) {
    if (String(app.submittedByUserId || '') === String(user.id)) {
      app.submittedByEmail = normalized;
      await persistToMySql('applications', app);
    }
  }

  writeDb(db);
  await persistUser(user);

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role || 'tp' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
  const { passwordHash, ...safeUser } = user;
  return res.json({ success: true, token, user: safeUser, message: 'Sign-in email updated successfully.' });
});

// POST /api/auth/forgot-password/request-otp — Step 1 of 2: send 6-digit OTP to registered email
router.post('/forgot-password/request-otp', optionalAuthenticate, async (req, res) => {
  const db = readDb();
  const lookupEmail = String(req.user?.email || req.body?.email || '').trim().toLowerCase();
  if (!lookupEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lookupEmail)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid registered email address.' });
  }

  const user = req.user || db.users.find(u => String(u.email || '').toLowerCase() === lookupEmail);
  if (!user) {
    return res.status(404).json({ success: false, error: 'No account found with that email address.' });
  }

  const key = `pwd-reset:${user.id}`;
  const created = createOtpEntry(key, { userId: String(user.id), email: user.email });
  if (created.error) {
    return res.status(created.status || 429).json({ success: false, error: created.error });
  }

  const mailRes = await sendOtpEmail({
    to: user.email,
    otp: created.otp,
    purpose: 'forgot-password',
    recipientName: user.name || 'Talent Partner'
  });

  if (mailRes.smtpConfigured && !mailRes.sent) {
    otpStore.delete(key);
    return res.status(502).json({ success: false, error: mailRes.reason || 'Failed to send reset code email.' });
  }

  return res.json({
    success: true,
    email: user.email,
    emailSent: mailRes.sent,
    smtpConfigured: isSmtpConfigured(),
    cooldownSeconds: 30,
    expiresInSeconds: 600,
    message: mailRes.sent
      ? `Password reset code sent to ${user.email}.`
      : 'SMTP server is not configured yet. Once SMTP is added in backend/.env, codes will be emailed directly.'
  });
});

// POST /api/auth/forgot-password/verify-otp — Step 2 of 2: verify OTP & set new password in MySQL
router.post('/forgot-password/verify-otp', optionalAuthenticate, async (req, res) => {
  const { email, otp, newPassword } = req.body || {};
  if (!/^\d{6}$/.test(String(otp || '').trim())) {
    return res.status(400).json({ success: false, error: 'Please enter the 6-digit verification code.' });
  }
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ success: false, error: 'New password must be at least 8 characters long.' });
  }

  const db = readDb();
  const lookupEmail = String(req.user?.email || email || '').trim().toLowerCase();
  const index = db.users.findIndex(u =>
    req.user ? String(u.id) === String(req.user.id) : String(u.email || '').toLowerCase() === lookupEmail
  );
  if (index === -1) return res.status(404).json({ success: false, error: 'User not found.' });

  const user = db.users[index];
  const check = checkOtpEntry(`pwd-reset:${user.id}`, otp);
  if (!check.ok) {
    return res.status(400).json({ success: false, error: check.error });
  }

  user.passwordHash = await bcrypt.hash(String(newPassword), 10);
  delete user.password;
  writeDb(db);
  await persistUser(user);

  return res.json({ success: true, message: 'Password reset successfully! You can now sign in with your new password.' });
});

// PUT /api/auth/change-email — Verify password, update email in MySQL, keep user's apps linked & refresh JWT
router.put('/change-email', authenticate, async (req, res) => {
  const { newEmail, currentPassword } = req.body || {};
  const normalized = String(newEmail || '').trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }
  if (!currentPassword) {
    return res.status(400).json({ success: false, error: 'Current password is required to change your email.' });
  }

  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) return res.status(404).json({ success: false, error: 'User not found.' });

  const user = db.users[index];
  if (normalized === String(user.email || '').toLowerCase()) {
    return res.status(400).json({ success: false, error: 'New email must be different from your current email.' });
  }

  const validPwd = await verifyUserPassword(user, currentPassword);
  if (!validPwd) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  const taken = db.users.some((u, i) => i !== index && String(u.email || '').toLowerCase() === normalized);
  if (taken) {
    return res.status(409).json({ success: false, error: 'This email address is already registered to another account.' });
  }

  user.email = normalized;

  // Keep user's owned applications synced to new email
  for (const app of db.applications || []) {
    if (String(app.submittedByUserId || '') === String(user.id)) {
      app.submittedByEmail = normalized;
      await persistToMySql('applications', app);
    }
  }

  writeDb(db);
  await persistUser(user);

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role || 'tp' },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
  const { passwordHash, ...safeUser } = user;
  return res.json({ success: true, token, user: safeUser, message: 'Email address updated successfully.' });
});

// PUT /api/auth/change-password — Verify current password, hash & save new password in MySQL
router.put('/change-password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword) {
    return res.status(400).json({ success: false, error: 'Current password is required.' });
  }
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ success: false, error: 'New password must be at least 8 characters long.' });
  }

  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) return res.status(404).json({ success: false, error: 'User not found.' });

  const user = db.users[index];
  const validPwd = await verifyUserPassword(user, currentPassword);
  if (!validPwd) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  user.passwordHash = await bcrypt.hash(String(newPassword), 10);
  delete user.password;
  writeDb(db);
  await persistUser(user);

  return res.json({ success: true, message: 'Password updated successfully.' });
});

// POST /api/auth/forgot-password — Register a password reset request for Oryenza Admin/Support
router.post('/forgot-password', authenticate, (req, res) => {
  const db = readDb();
  db.auditLogs = Array.isArray(db.auditLogs) ? db.auditLogs : [];
  db.auditLogs.unshift({
    id: `AUD-${Date.now()}`,
    action: 'PASSWORD_RESET_REQUESTED',
    actor: req.user.email,
    target: String(req.user.id),
    timestamp: new Date().toISOString(),
    details: `Partner ${req.user.name} (${req.user.email}) requested a password reset.`
  });
  writeDb(db);
  return res.json({
    success: true,
    message: 'Reset request logged! Oryenza Support will assist you shortly.'
  });
});

// DELETE /api/auth/account — Permanently close & release Talent Partner account
router.delete('/account', authenticate, async (req, res) => {
  const { currentPassword, confirmation } = req.body || {};
  if (req.user.role === 'admin') {
    return res.status(403).json({ success: false, error: 'Administrator accounts cannot be self-deleted.' });
  }
  if (confirmation !== 'DELETE') {
    return res.status(400).json({ success: false, error: 'Please type DELETE to confirm account deletion.' });
  }
  if (!currentPassword) {
    return res.status(400).json({ success: false, error: 'Current password is required to delete your account.' });
  }

  const db = readDb();
  const index = db.users.findIndex(u => String(u.id) === String(req.user.id));
  if (index === -1) return res.status(404).json({ success: false, error: 'User not found.' });

  const user = db.users[index];
  const validPwd = await verifyUserPassword(user, currentPassword);
  if (!validPwd) {
    return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
  }

  db.users.splice(index, 1);
  writeDb(db);
  await removeUser(user.id);

  return res.json({ success: true, message: 'Your Talent Partner account has been permanently closed.' });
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
