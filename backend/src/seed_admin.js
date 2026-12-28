import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_FILE = path.join(__dirname, '../data/store.json');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: 'oryenza_db'
};

const ADMIN_USER = {
  id: "100001",
  name: "Oryenza Administrator",
  email: "admin@oryenza.in",
  passwordHash: "$2b$10$9NyyDM2QHmG0p3Pn1lzCXuXXsleWDafEQ5kl5DvFQsA6RrhD6.Mw2", // Admin@123
  role: "admin",
  phone: "+91 82000 57027",
  title: "Executive System Administrator",
  yoe: "12 Years",
  freelanceYoe: "8 Years",
  location: "Surat, Gujarat, India",
  specialization: ["Executive Search", "System Administration", "Technical Recruitment", "Enterprise Operations"],
  preferredRoles: ["Administrator", "Operations Lead"],
  summary: "Executive System Administrator managing Oryenza client mandates, talent partner allocations, user onboarding, and enterprise security.",
  avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
  kycVerified: true,
  bankDetails: {
    accountName: "Oryenza Administrator",
    bankName: "HDFC Bank Ltd",
    accountNumber: "50100489230192",
    ifsc: "HDFC0001234",
    upiId: "admin@oryenza",
    pan: "ABCDE1234F"
  },
  walletBalance: 0
};

async function seedAdmin() {
  console.log('Seeding admin user into MySQL...');
  try {
    const conn = await mysql.createConnection(DB_CONFIG);
    await conn.query(
      `INSERT INTO users (id, email, password_hash, name, role, phone, yoe, freelance_yoe, location, specializations, preferred_roles, summary, avatar, wallet_balance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE role = 'admin', name = VALUES(name), password_hash = VALUES(password_hash)`,
      [
        ADMIN_USER.id,
        ADMIN_USER.email,
        ADMIN_USER.passwordHash,
        ADMIN_USER.name,
        ADMIN_USER.role,
        ADMIN_USER.phone,
        ADMIN_USER.yoe,
        ADMIN_USER.freelanceYoe,
        ADMIN_USER.location,
        JSON.stringify(ADMIN_USER.specialization),
        JSON.stringify(ADMIN_USER.preferredRoles),
        ADMIN_USER.summary,
        ADMIN_USER.avatar,
        ADMIN_USER.walletBalance
      ]
    );
    console.log('Admin user seeded into MySQL table `users` successfully!');
    await conn.end();

    // Also sync to store.json
    if (fs.existsSync(STORE_FILE)) {
      const store = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      const existingIdx = (store.users || []).findIndex(u => u.email === ADMIN_USER.email);
      if (existingIdx !== -1) {
        store.users[existingIdx] = ADMIN_USER;
      } else {
        store.users.unshift(ADMIN_USER);
      }
      fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
      console.log('Admin user saved to store.json.');
    }
  } catch (err) {
    console.error('Seed Admin error:', err.message);
  }
}

seedAdmin();
