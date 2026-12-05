import { redirect } from 'next/navigation';
import { auth, signOut } from '@/auth';

export const metadata = { title: 'マイページ | JJCONNECT' };
export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user) redirect('/login?next=/account');
  const u = session.user;

  async function doSignOut() {
    'use server';
    await signOut({ redirectTo: '/' });
  }

  return (
    <div className="mx-auto max-w-xl px-6 py-14">
      <h1 className="mb-8 text-2xl font-bold">マイページ</h1>
      <div className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-5">
        {u.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={u.image} alt="" width={48} height={48} className="rounded-full" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-200 text-lg text-gray-600">
            {(u.name || u.email || '?').slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          {u.name && <div className="font-medium">{u.name}</div>}
          <div className="text-sm text-gray-600">{u.email}</div>
          {u.role === 'admin' && <div className="mt-1 text-xs text-blue-700">管理者 / Admin</div>}
        </div>
      </div>
      <div className="mt-6 flex gap-3">
        {u.role === 'admin' && (
          <a href="/admin" className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50">
            管理ページ
          </a>
        )}
        <form action={doSignOut}>
          <button type="submit" className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm hover:bg-gray-50">
            ログアウト
          </button>
        </form>
      </div>
    </div>
  );
}
