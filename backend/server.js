import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

// Routes
import authRoutes from './src/routes/auth.js';
import jobsRoutes from './src/routes/jobs.js';
import applicationsRoutes from './src/routes/applications.js';
import candidatesRoutes from './src/routes/candidates.js';
import leadsRoutes from './src/routes/leads.js';
import moneyRoutes from './src/routes/money.js';
import adminRoutes from './src/routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Security Middlewares
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  process.env.CORS_ORIGIN
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, postman)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, true); // Permissive in dev
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token']
}));

// Rate Limiter: generous limit for rich multi-module Admin Panel usage
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 2000,
  message: { success: false, error: 'Too many requests from this IP, please try again after 10 minutes.' }
});
app.use('/api/', limiter);

// Request parsing & logging
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));

// Static uploads directory (serve PDFs inline so "View CV" opens directly in browser)
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res, filePath) => {
    if (filePath.toLowerCase().endsWith('.pdf')) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline');
    }
  }
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/applications', applicationsRoutes);
app.use('/api/candidates', candidatesRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/money', moneyRoutes);
app.use('/api/admin', adminRoutes);

// Health check endpoint
import { db } from './src/db.js';

app.get('/api/health', async (req, res) => {
  const dbStats = await db.getDbStats();
  res.json({
    status: 'healthy',
    service: 'Oryenza Recruitment & Client API',
    version: '1.0.0',
    database: dbStats,
    timestamp: new Date().toISOString()
  });
});

// Static frontend files from dist
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

// API 404 Handler (only catches unrecognized /api/* endpoints)
app.all('/api/*', (req, res) => {
  res.status(404).json({ success: false, error: 'API route not found' });
});

// SPA fallback for all frontend client-side routes (Home, Login, Admin, Dashboard)
app.get('*', (req, res) => {
  const indexPath = path.join(frontendDistPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(404).send('Oryenza Frontend build not found. Please run npm run build in frontend.');
    }
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Error:", err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Oryenza Backend API Server running at http://localhost:${PORT}`);
  console.log(`🛡️  Security: Helmet active, Rate Limiting active, JWT authentication enabled`);
  console.log(`📡 Health Check: http://localhost:${PORT}/api/health\n`);
});
