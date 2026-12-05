import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { query } from '@/lib/db';

export const metadata = { title: '管理 | JJCONNECT' };
export const dynamic = 'force-dynamic';

type Msg = { id: number; created_at: string; form: string; name: string | null; email: string | null; kind: string | null; message: string | null; attachments: string[] };

const FORM_LABEL: Record<string, string> = { feedback: 'お問い合わせ', subscribe: 'メール登録', logo: 'ロゴ送付' };

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) redirect('/login?next=/admin');
  if (session.user.role !== 'admin') redirect('/account');

  const [counts] = await query<{ members: number; messages: number }>(
    `select (select count(*) from users)::int as members, (select count(*) from contact_messages)::int as messages`
  );
  const messages = await query<Msg>(
    `select id, created_at, form, name, email, kind, message, attachments from contact_messages order by created_at desc limit 50`
  );

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="mb-2 text-2xl font-bold">管理</h1>
      <p className="mb-8 text-sm text-gray-600">
        会員 {counts?.members ?? 0} 人 · お問い合わせ {counts?.messages ?? 0} 件
      </p>
      <h2 className="mb-3 text-lg font-semibold">最近のお問い合わせ</h2>
      {messages.length === 0 ? (
        <p className="text-sm text-gray-500">まだありません。</p>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className="rounded-lg border border-gray-200 bg-white p-4 text-sm">
              <div className="mb-1 flex flex-wrap gap-x-3 text-xs text-gray-500">
                <span>{new Date(m.created_at).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' })}</span>
                <span>{FORM_LABEL[m.form] ?? m.form}</span>
                {m.kind && <span>{m.kind}</span>}
                {m.attachments?.length > 0 && <span>添付 {m.attachments.length}</span>}
              </div>
              <div className="font-medium">
                {m.name || '（名前なし）'} {m.email && <a className="font-normal text-blue-700" href={`mailto:${m.email}`}>{m.email}</a>}
              </div>
              {m.message && <p className="mt-1 whitespace-pre-wrap text-gray-700">{m.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
