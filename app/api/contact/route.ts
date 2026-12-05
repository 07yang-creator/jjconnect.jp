import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { query } from '@/lib/db';
import { contactMessages, notifyOwner, parseContactInput } from '@/lib/contact';

export const dynamic = 'force-dynamic';

/**
 * POST a contact form (feedback / subscribe / logo) as JSON.
 * Spam guard: the honeypot `website` must be empty and the form open ≥ 3 s (`t`, ms).
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '不正なリクエストです。' }, { status: 400 });
  }

  // Bots: answer as if it worked, keep nothing.
  if ((typeof body.website === 'string' && body.website) || (typeof body.t === 'number' && body.t < 3000)) {
    return NextResponse.json({ ok: true });
  }

  const input = parseContactInput(body);
  if (typeof input === 'string') return NextResponse.json({ error: input }, { status: 400 });

  try {
    const session = await auth().catch(() => null);
    const [row] = await query<{ id: number }>(
      `insert into contact_messages
         (form, user_id, name, kind, message, email, phone, sns_url, may_contact, agreed, attachments, page_url, user_agent)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13)
       returning id`,
      [
        input.form,
        session?.user?.id ? Number(session.user.id) : null,
        input.name ?? null,
        input.kind ?? null,
        input.message ?? null,
        input.email ?? null,
        input.phone ?? null,
        input.sns_url ?? null,
        input.may_contact ?? false,
        input.agreed ?? false,
        JSON.stringify(input.attachments ?? []),
        input.page_url ?? null,
        request.headers.get('user-agent')?.slice(0, 500) ?? null,
      ]
    );
    if (await notifyOwner(row.id, input)) {
      await query(`update contact_messages set notified = true where id = $1`, [row.id]);
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[contact]', e);
    return NextResponse.json({ error: contactMessages(body.lang).fail }, { status: 500 });
  }
}
