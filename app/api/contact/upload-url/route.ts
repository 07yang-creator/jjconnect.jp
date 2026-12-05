import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import {
  CONTACT_BUCKET,
  CONTACT_FORMS,
  MAX_FILES,
  MAX_FILE_BYTES,
  contactAdminClient,
  isAllowedType,
  type ContactForm,
} from '@/lib/contact';

export const dynamic = 'force-dynamic';

/**
 * POST { form, files: [{ name, type, size }] }
 * → { uploads: [{ path, signedUrl }] }
 * The browser PUTs each file straight to Supabase Storage (no 4.5 MB Vercel body limit),
 * then sends the paths with /api/contact.
 */
export async function POST(request: Request) {
  let body: { form?: string; files?: { name?: string; type?: string; size?: number }[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '不正なリクエストです。' }, { status: 400 });
  }

  const form = body.form as ContactForm;
  const files = Array.isArray(body.files) ? body.files : [];
  if (!CONTACT_FORMS.includes(form) || form === 'subscribe' || files.length === 0) {
    return NextResponse.json({ error: '不正なリクエストです。' }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json({ error: `ファイルは ${MAX_FILES} 個までです。` }, { status: 400 });
  }
  for (const f of files) {
    if (!f.type || !isAllowedType(form, f.type)) {
      return NextResponse.json({ error: `対応していないファイル形式です：${f.name ?? ''}` }, { status: 400 });
    }
    if (typeof f.size !== 'number' || f.size <= 0 || f.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: `1ファイル 50MB までです：${f.name ?? ''}` }, { status: 400 });
    }
  }

  try {
    const supabase = contactAdminClient();
    const batch = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}`;
    const uploads = [];
    for (const [i, f] of files.entries()) {
      const ext = (f.name?.match(/\.([a-z0-9]{1,8})$/i)?.[1] ?? 'bin').toLowerCase();
      const path = `${form}/${batch}/${i + 1}.${ext}`;
      const { data, error } = await supabase.storage.from(CONTACT_BUCKET).createSignedUploadUrl(path);
      if (error || !data) throw error ?? new Error('no signed url');
      uploads.push({ path, signedUrl: data.signedUrl });
    }
    return NextResponse.json({ uploads });
  } catch (e) {
    console.error('[contact/upload-url]', e);
    return NextResponse.json({ error: 'アップロードの準備に失敗しました。時間をおいて再度お試しください。' }, { status: 500 });
  }
}
