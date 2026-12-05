/**
 * Email sending via Resend (domain jjconnect.jp, verified in Resend; return path send.jjconnect.jp).
 * Needs RESEND_API_KEY in the environment. Sender: RESEND_FROM_EMAIL or noreply@jjconnect.jp.
 */

import { Resend } from 'resend';

export const REVIEW_ADMIN_EMAIL = process.env.REVIEW_ADMIN_EMAIL || 'yanogin@icloud.com';
export const DEFAULT_FROM_EMAIL = 'JJCONNECT <noreply@jjconnect.jp>';

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Where replies go (e.g. the visitor who filled in the contact form). */
  replyTo?: string;
}

export interface SendEmailResult {
  success: boolean;
  error?: string;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  replyTo,
}: SendEmailParams): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.warn('[email] RESEND_API_KEY not set — email sending skipped');
    return { success: false, error: 'RESEND_API_KEY not configured' };
  }
  const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      subject,
      html,
      text,
      ...(replyTo ? { replyTo } : {}),
    });
    if (error) throw new Error(`${error.name}: ${error.message}`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[email] Send error:', message);
    return { success: false, error: message };
  }
}
