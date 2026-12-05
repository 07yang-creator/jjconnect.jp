/**
 * Public contact forms (feedback.html; About subscribe / logo).
 * Rows go to contact_messages in the members database (db/schema.sql); attachments to the
 * private Vercel Blob store under contact/<form>/…; the owner is mailed through Resend.
 */
import { escapeHtml } from './escape-html';
import { REVIEW_ADMIN_EMAIL, sendEmail } from './email';

export const CONTACT_FORMS = ['feedback', 'subscribe', 'logo'] as const;
export type ContactForm = (typeof CONTACT_FORMS)[number];

export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const UPLOAD_TYPES: Record<'feedback' | 'logo', string[]> = {
  feedback: ['image/*', 'video/*'],
  logo: ['image/*'],
};

export function siteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.jjconnect.jp').replace(/\/$/, '');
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

const clip = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : undefined);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Messages for the visitor, in the language of the page that sent the form (body.lang). */
const MSG = {
  ja: {
    bad: '不正なリクエストです。',
    email: 'メールアドレスの形式が正しくありません。',
    sns: 'SNS には https:// から始まる URL を入力してください。',
    name: 'お名前を入力してください。',
    agree: 'プライバシーポリシーへの同意が必要です。',
    needEmail: 'メールアドレスを入力してください。',
    logo: 'ロゴ画像を選択してください。',
    fail: '送信に失敗しました。時間をおいて再度お試しください。',
  },
  'zh-tw': {
    bad: '無效的請求。',
    email: '電子郵件地址格式不正確。',
    sns: '社群網址請以 https:// 開頭。',
    name: '請輸入姓名。',
    agree: '需要同意隱私權政策。',
    needEmail: '請輸入電子郵件地址。',
    logo: '請選擇標誌圖片。',
    fail: '送出失敗，請稍後再試。',
  },
  en: {
    bad: 'Invalid request.',
    email: 'Please check the email address.',
    sns: 'The social media URL must start with https://.',
    name: 'Please enter your name.',
    agree: 'Please agree to the privacy policy.',
    needEmail: 'Please enter your email address.',
    logo: 'Please choose a logo image.',
    fail: 'Sending failed. Please try again later.',
  },
} as const;
export type ContactLang = keyof typeof MSG;
export function contactMessages(lang: unknown) {
  return MSG[(typeof lang === 'string' && lang in MSG ? lang : 'ja') as ContactLang];
}

/** Validate a request body. Returns a message for the visitor or the clean input. */
export function parseContactInput(body: Record<string, unknown>): ContactInput | string {
  const m = contactMessages(body.lang);
  const form = body.form as ContactForm;
  if (!CONTACT_FORMS.includes(form)) return m.bad;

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
          .filter((p): p is string => typeof p === 'string' && p.startsWith(`contact/${form}/`) && !p.includes('..'))
          .slice(0, MAX_FILES)
      : [],
  };

  if (input.email && !EMAIL_RE.test(input.email)) return m.email;
  if (input.sns_url && !/^https?:\/\//i.test(input.sns_url)) return m.sns;

  if (form === 'feedback') {
    if (!input.name) return m.name;
    if (!input.agreed) return m.agree;
  }
  if (form === 'subscribe' && !input.email) return m.needEmail;
  if (form === 'logo') {
    if (!input.name) return m.name;
    if (!input.attachments?.length) return m.logo;
  }
  return input;
}

const FORM_LABEL: Record<ContactForm, string> = {
  feedback: 'お問い合わせ',
  subscribe: 'メールアドレス登録',
  logo: 'ロゴ送付',
};

/** Mail the owner. Attachments link to the admin-only file route. */
export async function notifyOwner(id: number, input: ContactInput): Promise<boolean> {
  const origin = siteOrigin();
  const links = (input.attachments ?? []).map((p) => `${origin}/api/admin/file?path=${encodeURIComponent(p)}`);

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
${links.length ? `<p><strong>添付ファイル</strong>（管理者ログインが必要）<br>${links.map((u, i) => `<a href="${escapeHtml(u)}">ファイル ${i + 1}</a>`).join('<br>')}</p>` : ''}
<p><a href="${origin}/admin">管理ページで見る</a></p>
<p style="color:#888;font-size:12px">No. ${id}${input.email ? ' · このメールに返信すると送信者に届きます' : ''}</p></div>`;

  const text = [
    FORM_LABEL[input.form],
    ...shown.map(([k, v]) => `${k}: ${v}`),
    ...links.map((u, i) => `ファイル ${i + 1}: ${u}`),
    `管理ページ: ${origin}/admin`,
    `No. ${id}`,
  ].join('\n');

  const res = await sendEmail({ to: REVIEW_ADMIN_EMAIL, subject, html, text, replyTo: input.email });
  return res.success;
}
