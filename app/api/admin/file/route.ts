import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import { auth } from '@/auth';

export const dynamic = 'force-dynamic';

/** Admins only: stream a private contact attachment (`?path=contact/…`). */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    const next = new URL(request.url);
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next.pathname + next.search)}`, request.url));
  }
  if (session.user.role !== 'admin') return new NextResponse('Forbidden', { status: 403 });

  const path = new URL(request.url).searchParams.get('path') || '';
  if (!path.startsWith('contact/') || path.includes('..')) return new NextResponse('Bad path', { status: 400 });

  const res = await get(path, { access: 'private' });
  if (!res || res.statusCode !== 200) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(res.stream, {
    headers: {
      'Content-Type': res.blob.contentType || 'application/octet-stream',
      'Cache-Control': 'private, no-store',
    },
  });
}
