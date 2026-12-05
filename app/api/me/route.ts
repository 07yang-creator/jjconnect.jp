import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export const dynamic = 'force-dynamic';

/** For the static pages (navbar.js): who is signed in. `{ user: null }` when nobody is. */
export async function GET() {
  try {
    const session = await auth();
    const u = session?.user;
    return NextResponse.json(
      {
        user: u
          ? { id: u.id, name: u.name ?? null, email: u.email ?? null, image: u.image ?? null, isAdmin: u.role === 'admin' }
          : null,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (e) {
    console.error('[api/me]', e);
    return NextResponse.json({ user: null }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
