import nodemailer from 'nodemailer';

let cachedTransporter = null;
let cachedConfigKey = '';

export function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS
  );
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || '').toLowerCase() === 'true' || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const key = `${host}:${port}:${secure}:${user}`;

  if (cachedTransporter && cachedConfigKey === key) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });
  cachedConfigKey = key;
  return cachedTransporter;
}

export async function sendOtpEmail({ to, otp, purpose = 'Verification', recipientName = 'Talent Partner' }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'no-reply@oryenza.in';

  if (!isSmtpConfigured()) {
    console.log(`\n📧 [SMTP NOT CONFIGURED] OTP for ${to} (${purpose}): ${otp} (valid 10 min)\n`);
    return {
      sent: false,
      smtpConfigured: false,
      reason: 'SMTP server is not configured yet in backend/.env.'
    };
  }

  const subject = purpose === 'change-email'
    ? 'Oryenza — Confirm your new email address'
    : 'Oryenza — Password reset verification code';

  const heading = purpose === 'change-email'
    ? 'Confirm your new email address'
    : 'Reset your password';

  const intro = purpose === 'change-email'
    ? 'Enter this 6-digit verification code in the Oryenza Talent Partner Portal to confirm your new sign-in email.'
    : 'Enter this 6-digit verification code in the Oryenza Talent Partner Portal to set a new password.';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f4f6fa; padding: 32px 16px;">
      <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background: #0b1222; padding: 20px 24px; color: #ffffff;">
          <strong style="font-size: 16px; letter-spacing: -0.02em;">Oryenza Talent Partner Portal</strong>
        </div>
        <div style="padding: 28px 24px; color: #0f172a;">
          <h2 style="margin: 0 0 8px; font-size: 18px;">${heading}</h2>
          <p style="margin: 0 0 18px; font-size: 13px; color: #475569; line-height: 1.55;">
            Hi ${recipientName},<br/>${intro}
          </p>
          <div style="background: #f1f5ff; border: 1px solid #c7d7fe; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 18px;">
            <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 28px; font-weight: 800; letter-spacing: 0.25em; color: #2057e6;">
              ${otp}
            </span>
          </div>
          <p style="margin: 0; font-size: 12px; color: #64748b;">
            This code expires in <strong>10 minutes</strong>. If you didn&apos;t request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    </div>
  `;

  try {
    const transporter = getTransporter();
    await transporter.sendMail({
      from,
      to,
      subject,
      text: `${heading}\n\nYour Oryenza verification code is: ${otp}\n\nThis code expires in 10 minutes.`,
      html
    });
    return { sent: true, smtpConfigured: true };
  } catch (err) {
    console.error('[SMTP Send Error]:', err.message);
    return {
      sent: false,
      smtpConfigured: true,
      reason: `SMTP delivery failed: ${err.message}`
    };
  }
}
