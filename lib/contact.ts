/**
 * Public contact forms (feedback.html, About subscribe / logo).
 * Stores into public.contact_messages (migration 019) and mails the site owner.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { escapeHtml } from './escape-html';
import { REVIEW_ADMIN_EMAIL, sendEmail } from './email';

export const CONTACT_BUCKET = 'contact-uploads';
export const CONTACT_FORMS = ['feedback', 'subscribe', 'logo'] as const;
export type ContactForm = (typeof CONTACT_FORMS)[number];

export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
/** Photos / videos for feedback; images only for logos. */
export function isAllowedType(form: ContactForm, type: string): boolean {
  if (form === 'logo') return /^image\//.test(type);
  if (form === 'feedback') return /^(image|video)\//.test(type);
  return false;
}

/** Untyped service-role client (contact_messages is not in types/database). */
export function contactAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface ContactInput {
  form: ContactForm;
  name?: string;
  kind?: string;
  message?: string;
  email?: string;
  phone?: string;
  sns_url?: string;
  may_contact?: boolean;
  agreed?: boolean;
  attachments?: string[];
  page_url?: string;
}

const clip = (v: unknown, n: number) =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validate and normalise a request body. Returns an error message (Japanese, shown to the visitor) or the input. */
export function parseContactInput(body: Record<string, unknown>): ContactInput | string {
  const form = body.form as ContactForm;
  if (!CONTACT_FORMS.includes(form)) return '不正なリクエストです。';

  const input: ContactInput = {
    form,
    name: clip(body.name, 200),
    kind: clip(body.kind, 200),
    message: clip(body.message, 10000),
    email: clip(body.email, 320),
    phone: clip(body.phone, 50),
    sns_url: clip(body.sns_url, 500),
    may_contact: body.may_contact === true,
    agreed: body.agreed === true,
    page_url: clip(body.page_url, 500),
    attachments: Array.isArray(body.attachments)
      ? body.attachments
          .filter((p): p is string => typeof p === 'string' && p.startsWith(`${form}/`) && !p.includes('..'))
          .slice(0, MAX_FILES)
      : [],
  };

  if (input.email && !EMAIL_RE.test(input.email)) return 'メールアドレスの形式が正しくありません。';
  if (input.sns_url && !/^https?:\/\//i.test(input.sns_url)) return 'SNS には https:// から始まる URL を入力してください。';

  if (form === 'feedback') {
    if (!input.name) return 'お名前を入力してください。';
    if (!input.agreed) return 'プライバシーポリシーへの同意が必要です。';
  }
  if (form === 'subscribe' && !input.email) return 'メールアドレスを入力してください。';
  if (form === 'logo') {
    if (!input.name) return 'お名前を入力してください。';
    if (!input.attachments?.length) return 'ロゴ画像を選択してください。';
  }
  return input;
}

const FORM_LABEL: Record<ContactForm, string> = {
  feedback: 'お問い合わせ',
  subscribe: 'メールアドレス登録',
  logo: 'ロゴ送付',
};

/** Mail the owner. Attachments are linked with signed URLs valid for 7 days. */
export async function notifyOwner(
  id: string,
  input: ContactInput,
  supabase: SupabaseClient
): Promise<boolean> {
  const links: string[] = [];
  for (const path of input.attachments ?? []) {
    const { data } = await supabase.storage.from(CONTACT_BUCKET).createSignedUrl(path, 7 * 24 * 3600);
    if (data?.signedUrl) links.push(data.signedUrl);
  }

  const rows: [string, string | undefined][] = [
    ['お名前', input.name],
    ['種類', input.kind],
    ['メッセージ', input.message],
    ['返信先メール', input.email],
    ['電話番号', input.phone],
    ['SNS', input.sns_url],
    ['今後の連絡', input.form === 'feedback' ? (input.may_contact ? '可' : '不可') : undefined],
    ['送信元ページ', input.page_url],
  ];
  const shown = rows.filter(([, v]) => v);
  const who = input.name || input.email || '匿名';
  const subject = `[JJCONNECT] ${FORM_LABEL[input.form]} — ${who}`;

  const html = `<div style="font-family:sans-serif;font-size:14px;line-height:1.6">
<h2 style="font-size:16px">${FORM_LABEL[input.form]}</h2>
<table cellpadding="6" style="border-collapse:collapse">${shown
    .map(
      ([k, v]) =>
        `<tr><th align="left" valign="top" style="white-space:nowrap;color:#555">${k}</th><td style="white-space:pre-wrap">${escapeHtml(v!)}</td></tr>`
    )
    .join('')}</table>
${links.length ? `<p><strong>添付ファイル（7日間有効）</strong><br>${links.map((u, i) => `<a href="${escapeHtml(u)}">ファイル ${i + 1}</a>`).join('<br>')}</p>` : ''}
<p style="color:#888;font-size:12px">ID: ${escapeHtml(id)}${input.email ? ' · このメールに返信すると送信者に届きます' : ''}</p></div>`;

  const text = [
    FORM_LABEL[input.form],
    ...shown.map(([k, v]) => `${k}: ${v}`),
    ...links.map((u, i) => `ファイル ${i + 1}: ${u}`),
    `ID: ${id}`,
  ].join('\n');

  const res = await sendEmail({ to: REVIEW_ADMIN_EMAIL, subject, html, text, replyTo: input.email });
  return res.success;
}
