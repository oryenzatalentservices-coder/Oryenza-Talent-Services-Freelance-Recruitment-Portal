import express from 'express';
import { readDb, writeDb } from '../db.js';

const router = express.Router();

// GET /api/money/summary
router.get('/summary', (req, res) => {
  const db = readDb();
  const user = db.users[0] || {};
  res.json({
    success: true,
    walletBalance: Number(user.walletBalance) || 0,
    leaderboard: db.leaderboard || [],
    transactions: db.transactions || [],
    epiRates: {
      standard: 1000,
      leadership: 1500
    }
  });
});

// POST /api/money/payout (Request instant bank payout)
router.post('/payout', (req, res) => {
  const { amount } = req.body;
  const num = Number(amount);
  const db = readDb();
  const user = db.users[0];

  if (!user || isNaN(num) || num <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid payout amount' });
  }

  if (num > user.walletBalance) {
    return res.status(400).json({ success: false, error: 'Insufficient wallet balance' });
  }

  user.walletBalance -= num;
  const txn = {
    id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
    date: new Date().toISOString().split('T')[0],
    description: `Instant Payout Transfer to Verified Bank Account (${user.bankDetails?.bankName || 'HDFC Bank'})`,
    type: 'Bank Transfer',
    amount: `-₹${num.toLocaleString('en-IN')}`,
    status: 'Completed',
    reference: `IMPS-UTR-${Math.floor(100000 + Math.random() * 900000)}`
  };

  db.transactions.unshift(txn);
  writeDb(db);

  res.json({
    success: true,
    walletBalance: user.walletBalance,
    transaction: txn
  });
});

export default router;
