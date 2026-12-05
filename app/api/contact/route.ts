import { NextResponse } from 'next/server';
import { contactAdminClient, notifyOwner, parseContactInput } from '@/lib/contact';

export const dynamic = 'force-dynamic';

/**
 * POST contact form (feedback / subscribe / logo).
 * Spam guard: honeypot field `website` must be empty, and the form must have been
 * open for at least 3 seconds (`t` = ms the page spent before submit).
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '不正なリクエストです。' }, { status: 400 });
  }

  // Bots: pretend success, store nothing.
  if ((typeof body.website === 'string' && body.website) || (typeof body.t === 'number' && body.t < 3000)) {
    return NextResponse.json({ ok: true });
  }

  const input = parseContactInput(body);
  if (typeof input === 'string') {
    return NextResponse.json({ error: input }, { status: 400 });
  }

  try {
    const supabase = contactAdminClient();
    const { data, error } = await supabase
      .from('contact_messages')
      .insert({
        form: input.form,
        name: input.name,
        kind: input.kind,
        message: input.message,
        email: input.email,
        phone: input.phone,
        sns_url: input.sns_url,
        may_contact: input.may_contact,
        agreed: input.agreed,
        attachments: input.attachments,
        page_url: input.page_url,
        user_agent: request.headers.get('user-agent')?.slice(0, 500) ?? null,
      })
      .select('id')
      .single();
    if (error || !data) throw error ?? new Error('insert failed');

    const notified = await notifyOwner(data.id, input, supabase);
    if (notified) {
      await supabase.from('contact_messages').update({ notified: true }).eq('id', data.id);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[contact]', e);
    return NextResponse.json(
      { error: '送信に失敗しました。時間をおいて再度お試しください。' },
      { status: 500 }
    );
  }
}
