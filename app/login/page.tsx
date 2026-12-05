import { redirect } from 'next/navigation';
import { auth, enabledSocial, signIn } from '@/auth';

export const metadata = { title: 'ログイン | JJCONNECT' };

/** Only same-site paths may be used as the after-login destination. */
function safeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('://')) return '/';
  return raw;
}

const ERRORS: Record<string, string> = {
  Verification: 'ログインリンクの有効期限が切れたか、すでに使われています。もう一度お試しください。',
  OAuthAccountNotLinked:
    'このメールアドレスは別の方法（Google やメールのリンクなど）で登録済みです。前回と同じ方法でログインしてください。',
  Configuration: 'ログインの設定に問題があります。時間をおいて再度お試しください。',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; callbackUrl?: string; sent?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next ?? sp.callbackUrl);
  const session = await auth();
  if (session?.user) redirect(next);

  async function withGoogle() {
    'use server';
    await signIn('google', { redirectTo: next });
  }
  async function withYahoo() {
    'use server';
    await signIn('yahoojp', { redirectTo: next });
  }
  async function withFacebook() {
    'use server';
    await signIn('facebook', { redirectTo: next });
  }
  async function withEmail(formData: FormData) {
    'use server';
    const email = String(formData.get('email') || '').trim();
    if (!email) return;
    await signIn('resend', { email, redirectTo: next });
  }

  const error = sp.error ? ERRORS[sp.error] ?? 'ログインできませんでした。もう一度お試しください。' : null;

  return (
    <div className="mx-auto max-w-sm px-6 py-16">
      <h1 className="mb-1 text-2xl font-bold">ログイン</h1>
      <p className="mb-8 text-sm text-gray-500">Sign in to JJCONNECT</p>

      {sp.sent ? (
        <div className="rounded-md border border-blue-200 bg-blue-50 p-4 text-sm leading-relaxed text-blue-900">
          ログイン用のリンクをメールでお送りしました。メールを開いてリンクをクリックしてください。
          <br />
          <span className="text-blue-700">We sent you a sign-in link. Please check your inbox.</span>
        </div>
      ) : (
        <>
          {error && <p className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <form action={withGoogle}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              Google でログイン
            </button>
          </form>

          {enabledSocial.yahoojp && (
            <form action={withYahoo} className="mt-3">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium hover:bg-gray-50"
              >
                <span aria-hidden="true" className="text-base font-black leading-none text-[#FF0033]">
                  Y!
                </span>
                Yahoo! JAPAN ID でログイン
              </button>
            </form>
          )}

          {enabledSocial.facebook && (
            <form action={withFacebook} className="mt-3">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-md bg-[#1877F2] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#166FE5]"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                  <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07z" />
                </svg>
                Facebook でログイン
              </button>
            </form>
          )}

          <div className="my-6 flex items-center gap-3 text-xs text-gray-400">
            <span className="h-px flex-1 bg-gray-200" />
            または / or
            <span className="h-px flex-1 bg-gray-200" />
          </div>

          <form action={withEmail} className="space-y-3">
            <label className="block text-sm text-gray-600" htmlFor="email">
              メールアドレス
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-md bg-[#215387] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2B6CB0]"
            >
              ログインリンクを送る
            </button>
            <p className="text-xs leading-relaxed text-gray-500">
              初めての方はこのままで会員登録になります。パスワードは不要です。
              <br />
              New here? This also creates your account — no password needed.
            </p>
          </form>
        </>
      )}
    </div>
  );
}
