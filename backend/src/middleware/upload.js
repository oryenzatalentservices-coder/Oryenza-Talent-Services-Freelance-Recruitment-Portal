import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.join(__dirname, '../../uploads/resumes');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${cleanName}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExts = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExts.includes(ext)) {
    return cb(new Error('Only PDF, DOC, and DOCX files are permitted for resumes.'), false);
  }

  // Double extension prevention (e.g. .pdf.exe)
  if (/\.(exe|sh|bat|vbs|cmd|js|php)$/i.test(file.originalname)) {
    return cb(new Error('Security violation: Dangerous file extension detected.'), false);
  }

  cb(null, true);
};

export const uploadResume = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter
});

const PORTFOLIO_DIR = path.join(__dirname, '../../uploads/portfolios');
if (!fs.existsSync(PORTFOLIO_DIR)) {
  fs.mkdirSync(PORTFOLIO_DIR, { recursive: true });
}

const reviewStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, file.fieldname === 'resume' ? UPLOAD_DIR : PORTFOLIO_DIR);
  },
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${cleanName}`);
  }
});

const reviewFileFilter = (req, file, cb) => {
  const allowedExts = file.fieldname === 'resume'
    ? ['.pdf', '.doc', '.docx']
    : ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg', '.webp', '.ppt', '.pptx', '.zip'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowedExts.includes(ext)) {
    return cb(new Error(`File type ${ext} is not permitted for ${file.fieldname}.`), false);
  }
  if (/\.(exe|sh|bat|vbs|cmd|js|php)$/i.test(file.originalname)) {
    return cb(new Error('Security violation: Dangerous file extension detected.'), false);
  }
  cb(null, true);
};

export const uploadReviewAssets = multer({
  storage: reviewStorage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: reviewFileFilter
}).fields([
  { name: 'resume', maxCount: 1 },
  { name: 'portfolioFiles', maxCount: 5 }
]);
