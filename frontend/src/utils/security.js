/**
 * Oryenza Enterprise Security Utilities
 * Implements input sanitization, file validation, CSRF simulation, and password policy checks.
 */

// Decode legacy HTML entities back into readable plain text for React JSX
export function decodeHtmlEntities(input) {
  if (typeof input !== 'string') return input;
  return input
    .replace(/&#x2F;/gi, '/')
    .replace(/&#x27;/gi, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// XSS Sanitizer: strips HTML tags/scripts while preserving readable punctuation (React JSX auto-escapes on render)
export function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  return decodeHtmlEntities(input)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

// Strict File Upload Validation
export function validateResumeFile(file) {
  if (!file) {
    return { valid: false, error: 'No file selected.' };
  }

  // Max size: 5MB
  const MAX_SIZE_BYTES = 5 * 1024 * 1024;
  if (file.size > MAX_SIZE_BYTES) {
    return { valid: false, error: 'File size exceeds 5MB limit. Please upload a smaller file.' };
  }

  // Allowed extensions & mime types
  const allowedExtensions = ['.pdf', '.doc', '.docx'];
  const fileName = file.name.toLowerCase();
  const hasValidExt = allowedExtensions.some(ext => fileName.endsWith(ext));

  const allowedMimeTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  const hasValidMime = allowedMimeTypes.includes(file.type) || hasValidExt;

  if (!hasValidExt || !hasValidMime) {
    return { valid: false, error: 'Invalid file format. Only PDF, DOC, and DOCX files are permitted.' };
  }

  // Disallow double extensions or executable markers (e.g. resume.pdf.exe)
  const suspiciousPatterns = [/\.exe$/i, /\.js$/i, /\.sh$/i, /\.bat$/i, /\.vbs$/i, /\.cmd$/i, /\.php$/i];
  if (suspiciousPatterns.some(p => p.test(fileName))) {
    return { valid: false, error: 'Security violation: Suspicious file extension detected.' };
  }

  return { valid: true, error: null };
}

// Password Strength Evaluation
export function evaluatePasswordStrength(password) {
  if (!password) return { score: 0, text: 'Empty', color: 'gray' };

  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) return { score, text: 'Weak', color: 'red' };
  if (score <= 4) return { score, text: 'Good', color: 'amber' };
  return { score, text: 'Strong (Enterprise Compliant)', color: 'emerald' };
}

// Generate Simulated CSRF Token for Secure Request Headers
export function getCsrfToken() {
  const existing = sessionStorage.getItem('oryenza_csrf_token');
  if (existing) return existing;
  const token = 'oryz_csrf_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
  sessionStorage.setItem('oryenza_csrf_token', token);
  return token;
}
