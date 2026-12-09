import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * 1. The apex jjconnect.jp → www.jjconnect.jp (one origin for the login cookie and Google's redirect URI).
 * 2. Language: Japanese pages live at the root, the others under /zh-tw and /en (scripts/build-site.mjs).
 *    On a root page that has other versions, send the visitor to their language:
 *    the choice they made in the navbar (cookie jjc_lang) first, otherwise the browser's languages.
 *    Chinese of any kind goes to 繁體中文 (the site has no Simplified version). Links straight to
 *    /zh-tw/… or /en/… are always honored.
 *    Two exceptions, so that a shared link always shows the card of the language it was shared in:
 *    - link-preview crawlers (X, Facebook, Threads, LinkedIn, LINE, …) are never redirected: they get the
 *      page at the address they were given, whatever Accept-Language they send;
 *    - a link can pin its language with ?lang=ja | zh-tw | en. ?lang=ja serves the Japanese page as is;
 *      ?lang=zh-tw / ?lang=en go to that version. The pin does not touch the visitor's jjc_lang cookie.
 * Pages that need a member check it themselves with `auth()`.
 */

/** Root pages with all three versions; keep in step with site/pages.json and public/navbar.js. */
const LOCALIZED = ['/', '/about.html', '/raft_info.html', '/services.html', '/rakusalab.html', '/ai-apps.html', '/ai-katsuyo.html', '/ai-katsuyo-01.html', '/ai-katsuyo-02.html', '/ai-katsuyo-03.html', '/ai-katsuyo-04.html', '/ai-katsuyo-05.html', '/ai-katsuyo-qa.html'];
const PREFIX: Record<string, string> = { 'zh-tw': '/zh-tw', en: '/en' };

/**
 * Fetchers that build link previews (and LINE's crawler). Matched on the user agent, case-insensitive.
 * Meta (Facebook, Instagram, Threads, Messenger): facebookexternalhit, Facebot, meta-externalagent,
 * meta-externalfetcher. LINE: line-poker (sent as "facebookexternalhit/1.1;line-poker/1.0"), Line-Crawler,
 * Linespider. In-app browsers (FBAN/FBAV, Instagram, Barcelona, "Line/x.y", "Twitter for iPhone") are people
 * and do not match, so they keep the language redirect.
 */
const PREVIEW_BOT =
  /facebookexternalhit|facebot|meta-external(agent|fetcher)|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|pinterest|line-poker|line-crawler|linespider|skypeuripreview|redditbot|embedly|iframely|bufferlinkpreviewbot|mastodon|bluesky|cardyb|kakaotalk-scrap|google-inspectiontool/i;

function fromBrowser(header: string | null): string {
  const ranked = (header || '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return { tag, q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.tag)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    if (tag.startsWith('ja')) return 'ja';
    if (tag.startsWith('zh')) return 'zh-tw';
    if (tag.startsWith('en')) return 'en';
  }
  return 'ja';
}

export function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase();
  if (host === 'jjconnect.jp') {
    const url = request.nextUrl.clone();
    url.hostname = 'www.jjconnect.jp';
    url.protocol = 'https:';
    url.port = '';
    return NextResponse.redirect(url, 308);
  }

  const path = request.nextUrl.pathname === '/index.html' ? '/' : request.nextUrl.pathname;
  if (request.method === 'GET' && LOCALIZED.includes(path)) {
    const pinned = request.nextUrl.searchParams.get('lang')?.toLowerCase();
    const isPin = pinned === 'ja' || (pinned !== undefined && pinned in PREFIX);
    if (!isPin && PREVIEW_BOT.test(request.headers.get('user-agent') || '')) return NextResponse.next();
    const chosen = request.cookies.get('jjc_lang')?.value;
    const lang = isPin
      ? (pinned as string)
      : chosen && (chosen === 'ja' || chosen in PREFIX)
        ? chosen
        : fromBrowser(request.headers.get('accept-language'));
    const prefix = PREFIX[lang];
    if (prefix) {
      const url = request.nextUrl.clone();
      url.pathname = path === '/' ? prefix : prefix + path;
      url.searchParams.delete('lang');
      const res = NextResponse.redirect(url, 307);
      res.headers.set('Vary', 'Accept-Language, Cookie, User-Agent');
      return res;
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
