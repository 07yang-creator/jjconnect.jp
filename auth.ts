/**
 * Members login (Auth.js v5). Accounts and sessions live in the Neon members database
 * (db/schema.sql); sign-in with Google, Yahoo! JAPAN ID, Facebook, or an e-mailed link (Resend).
 *
 * Env: AUTH_SECRET, DATABASE_URL, AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET (falls back to the older
 * google_0auth_client_id / google_0auth_client_secret), optional AUTH_YAHOOJP_ID / _SECRET and
 * AUTH_FACEBOOK_ID / _SECRET, RESEND_API_KEY, ADMIN_EMAILS
 * (comma-separated; those members become admins on sign-in).
 */
import NextAuth, { type DefaultSession } from 'next-auth';
import NeonAdapter from '@auth/neon-adapter';
import type { Provider } from 'next-auth/providers';
import Facebook from 'next-auth/providers/facebook';
import Google from 'next-auth/providers/google';
import Resend from 'next-auth/providers/resend';
import { Pool } from '@neondatabase/serverless';
import { DEFAULT_FROM_EMAIL } from '@/lib/email';

declare module 'next-auth' {
  interface Session {
    user: { id: string; role: 'member' | 'admin' } & DefaultSession['user'];
  }
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Optional providers: each one switches on once its keys are in the environment, so the login
 * page only shows buttons that work.
 */
export const enabledSocial = {
  yahoojp: Boolean(process.env.AUTH_YAHOOJP_ID && process.env.AUTH_YAHOOJP_SECRET),
  facebook: Boolean(process.env.AUTH_FACEBOOK_ID && process.env.AUTH_FACEBOOK_SECRET),
};

/**
 * Yahoo! JAPAN ID (YConnect v2, OpenID Connect). Not built into Auth.js.
 * App registered at https://e.developer.yahoo.co.jp/ ; callback /api/auth/callback/yahoojp.
 * Accounts are not linked by e-mail: a member who already uses another method signs in with it
 * (the login page explains), so nobody can take over an account through an unverified address.
 */
function YahooJapan(): Provider {
  return {
    id: 'yahoojp',
    name: 'Yahoo! JAPAN ID',
    type: 'oidc',
    issuer: 'https://auth.login.yahoo.co.jp/yconnect/v2',
    clientId: process.env.AUTH_YAHOOJP_ID,
    clientSecret: process.env.AUTH_YAHOOJP_SECRET,
    authorization: { params: { scope: 'openid profile email' } },
    checks: ['pkce', 'state', 'nonce'],
    profile(p: Record<string, string | undefined>) {
      return { id: p.sub!, name: p.nickname || p.name || null, email: p.email || null, image: p.picture || null };
    },
  } as Provider;
}

/** Share the login with jp.jjconnect.jp: in production the session cookie is set on .jjconnect.jp. */
const COOKIE_DOMAIN = process.env.VERCEL_ENV === 'production' ? '.jjconnect.jp' : undefined;

export const { handlers, auth, signIn, signOut } = NextAuth(() => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const providers: Provider[] = [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || process.env.google_0auth_client_id,
      clientSecret: process.env.AUTH_GOOGLE_SECRET || process.env.google_0auth_client_secret,
      // Google verifies the address, so a member who first used an e-mail link keeps one account.
      allowDangerousEmailAccountLinking: true,
    }),
  ];
  if (enabledSocial.yahoojp) providers.push(YahooJapan());
  if (enabledSocial.facebook) {
    providers.push(
      Facebook({ clientId: process.env.AUTH_FACEBOOK_ID, clientSecret: process.env.AUTH_FACEBOOK_SECRET })
    );
  }
  providers.push(
    Resend({
      apiKey: process.env.RESEND_API_KEY,
      from: process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL,
    })
  );

  return {
    adapter: NeonAdapter(pool),
    session: { strategy: 'database', maxAge: 60 * 60 * 24 * 60 },
    trustHost: true,
    providers,
    pages: { signIn: '/login', verifyRequest: '/login?sent=1', error: '/login' },
    cookies: COOKIE_DOMAIN
      ? {
          sessionToken: {
            name: '__Secure-authjs.session-token',
            options: { httpOnly: true, sameSite: 'lax', path: '/', secure: true, domain: COOKIE_DOMAIN },
          },
        }
      : undefined,
    callbacks: {
      async session({ session, user }) {
        const u = user as typeof user & { role?: 'member' | 'admin' };
        session.user.id = String(u.id);
        session.user.role = u.role === 'admin' ? 'admin' : 'member';
        return session;
      },
    },
    events: {
      // Promote ADMIN_EMAILS on every sign-in, so the owner is admin whichever way they log in.
      async signIn({ user }) {
        const email = user.email?.toLowerCase();
        if (!email || !adminEmails().includes(email)) return;
        const p = new Pool({ connectionString: process.env.DATABASE_URL });
        try {
          await p.query(`update users set role = 'admin' where lower(email) = $1 and role <> 'admin'`, [email]);
        } finally {
          await p.end();
        }
      },
    },
  };
});
