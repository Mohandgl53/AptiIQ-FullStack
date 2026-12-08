import nodemailer from 'nodemailer';
import { logger } from './logger.js';

interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

function getSmtpSettings(): SmtpSettings | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !SMTP_FROM) return null;

  const port = Number(SMTP_PORT ?? 587);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid port number');
  }

  return { host: SMTP_HOST, port, user: SMTP_USER, pass: SMTP_PASS, from: SMTP_FROM };
}

export function isEmailConfigured(): boolean {
  return getSmtpSettings() !== null;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  const settings = getSmtpSettings();
  if (!settings) {
    throw new Error('SMTP mail transport is not configured');
  }

  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465,
    auth: { user: settings.user, pass: settings.pass },
  });

  const safeUrl = escapeHtml(resetUrl);

  await transporter.sendMail({
    from: settings.from,
    to,
    subject: 'Reset your AptiIQ password',
    text: `Use this link to reset your AptiIQ password within one hour:\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: `<p>Use this link to reset your AptiIQ password within one hour:</p><p><a href="${safeUrl}">Reset password</a></p><p>If you did not request this, ignore this email.</p>`,
  });

  logger.info('Password reset email sent', { to });
}
