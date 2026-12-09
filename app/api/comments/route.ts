import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { auth } from '@/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * Comments on the AIかつよ articles (public/ai-katsuyo.js draws the section).
 * One thread per article, shared by its ja / zh-tw / en versions.
 *
 *   GET    ?page=ai-katsuyo-01          visible comments (admins also get hidden ones)
 *   POST   { page, name?, body, website, t }   anyone; shows at once. name empty = anonymous
 *   PATCH  { id, status: 'visible' | 'hidden' }  admins
 *   DELETE ?id=123                            admins
 *
 * Spam guard as on the contact form (honeypot `website`, form open ≥ 3 s) plus a per-IP limit.
 */

const PAGE_RE = /^ai-katsuyo-(?:\d{2}|qa)$/;
const MAX_BODY = 2000;
const MAX_NAME = 40;

// Kept here as well as in db/schema.sql so the table exists without a manual migration.
let ensured: Promise<unknown> | null = null;
function ensureTable() {
  ensured ??= query(`
    CREATE TABLE IF NOT EXISTS article_comments (
      id SERIAL PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      page TEXT NOT NULL,
      lang TEXT,
      user_id INTEGER REFERENCES users (id) ON DELETE SET NULL,
      name TEXT,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
      ip_hash TEXT
    );
    CREATE INDEX IF NOT EXISTS article_comments_page_idx ON article_comments (page, created_at);
  `).catch((e) => {
    ensured = null;
    throw e;
  });
  return ensured;
}

async function isAdmin(): Promise<boolean> {
  const session = await auth().catch(() => null);
  return session?.user?.role === 'admin';
}

function ipHash(request: Request): string {
  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  return createHash('sha256').update(`${process.env.AUTH_SECRET || ''}:${ip}`).digest('hex').slice(0, 32);
}

type Row = { id: number; created_at: string; name: string | null; body: string; status: string };

export async function GET(request: Request) {
  const page = new URL(request.url).searchParams.get('page') || '';
  if (!PAGE_RE.test(page)) return NextResponse.json({ error: 'bad page' }, { status: 400 });
  try {
    await ensureTable();
    const admin = await isAdmin();
    const rows = await query<Row>(
      `select id, created_at, name, body, status from article_comments
        where page = $1 ${admin ? '' : `and status = 'visible'`}
        order by created_at asc limit 500`,
      [page]
    );
    return NextResponse.json({ admin, comments: rows }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[comments GET]', e);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  // Bots: answer as if it worked, keep nothing.
  if ((typeof b.website === 'string' && b.website) || (typeof b.t === 'number' && b.t < 3000)) {
    return NextResponse.json({ ok: true, comment: null });
  }
  const page = typeof b.page === 'string' ? b.page : '';
  const body = typeof b.body === 'string' ? b.body.trim() : '';
  const name = typeof b.name === 'string' ? b.name.trim().slice(0, MAX_NAME) : '';
  const lang = typeof b.lang === 'string' ? b.lang.slice(0, 10) : null;
  if (!PAGE_RE.test(page)) return NextResponse.json({ error: 'bad page' }, { status: 400 });
  if (!body) return NextResponse.json({ error: 'empty' }, { status: 400 });
  if (body.length > MAX_BODY) return NextResponse.json({ error: 'too long' }, { status: 400 });

  try {
    await ensureTable();
    const ip = ipHash(request);
    const [{ n }] = await query<{ n: number }>(
      `select count(*)::int as n from article_comments where ip_hash = $1 and created_at > now() - interval '10 minutes'`,
      [ip]
    );
    if (n >= 5) return NextResponse.json({ error: 'rate' }, { status: 429 });

    const session = await auth().catch(() => null);
    const [row] = await query<Row>(
      `insert into article_comments (page, lang, user_id, name, body, ip_hash)
       values ($1, $2, $3, $4, $5, $6)
       returning id, created_at, name, body, status`,
      [page, lang, session?.user?.id ? Number(session.user.id) : null, name || null, body, ip]
    );
    return NextResponse.json({ ok: true, comment: row });
  } catch (e) {
    console.error('[comments POST]', e);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  let b: Record<string, unknown>;
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
  const id = Number(b.id);
  const status = b.status === 'hidden' ? 'hidden' : b.status === 'visible' ? 'visible' : null;
  if (!Number.isInteger(id) || !status) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  await query(`update article_comments set status = $2 where id = $1`, [id, status]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'bad request' }, { status: 400 });
  await query(`delete from article_comments where id = $1`, [id]);
  return NextResponse.json({ ok: true });
}
