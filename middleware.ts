import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Only job: the apex jjconnect.jp → www.jjconnect.jp (keeps one origin for the login cookie and
 * Google's redirect URI). Pages that need a member check it themselves with `auth()`.
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase();
  if (host === 'jjconnect.jp') {
    const url = request.nextUrl.clone();
    url.hostname = 'www.jjconnect.jp';
    url.protocol = 'https:';
    url.port = '';
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
