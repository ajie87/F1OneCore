import { apiBaseUrl } from '@/lib/api-client';

export interface DemoActor {
  label: string;
  userId: string;
  officeId: string;
  officeCode: string;
  roles: string[];
  note: string;
}

export const DEMO_ACTORS: DemoActor[] = [
  {
    label: 'Maker — Cabang A',
    userId: '22222222-2222-4222-8222-222222222222',
    officeId: '11111111-1111-4111-8111-111111111111',
    officeCode: 'CABANG-A',
    roles: ['branch_maker'],
    note: 'Dapat membuat approval request, tidak dapat memutuskan.',
  },
  {
    label: 'Checker — Cabang A',
    userId: '33333333-3333-4333-8333-333333333333',
    officeId: '11111111-1111-4111-8111-111111111111',
    officeCode: 'CABANG-A',
    roles: ['branch_checker'],
    note: 'Dapat approve/reject request cabang sendiri, bukan milik pembuatnya.',
  },
  {
    label: 'Staf — Cabang B',
    userId: '55555555-5555-4555-8555-555555555555',
    officeId: '44444444-4444-4444-8444-444444444444',
    officeCode: 'CABANG-B',
    roles: ['branch_maker', 'branch_checker'],
    note: 'Semua akses ke data Cabang A harus ditolak (SEC-01).',
  },
  {
    label: 'Ops Admin — Cabang A',
    userId: '66666666-6666-4666-8666-666666666666',
    officeId: '11111111-1111-4111-8111-111111111111',
    officeCode: 'CABANG-A',
    roles: ['system_admin'],
    note: 'Membuka Operations Dashboard dan Batch Control (baca/tulis operasional).',
  },
  {
    label: 'Auditor — Cabang A',
    userId: '77777777-7777-4777-8777-777777777777',
    officeId: '11111111-1111-4111-8111-111111111111',
    officeCode: 'CABANG-A',
    roles: ['auditor'],
    note: 'Read-only pada data operasional; semua percobaan tulis harus ditolak.',
  },
];

export function buildMockToken(actor: DemoActor): string {
  return `${actor.userId}|${actor.officeId}|${actor.roles.join(',')}|ACTIVE`;
}

export default function LoginCard({
  token,
  onTokenChange,
  onLogin,
  error,
  loading,
}: {
  token: string;
  onTokenChange: (value: string) => void;
  onLogin: (token: string) => void;
  error: string | null;
  loading: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">FinCore Multifinance</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">Backoffice — Gate G1</h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Shell identitas, otorisasi, maker-checker, audit, health, dan operasional. Autentikasi memakai
              bearer token OIDC; pada mode development/test token mock sintetis berikut diterima oleh API.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            DEMO ONLY · sintetis
          </span>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DEMO_ACTORS.map((actor) => (
            <button
              key={actor.userId}
              type="button"
              onClick={() => onTokenChange(buildMockToken(actor))}
              className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-teal-500 hover:bg-white"
            >
              <p className="text-sm font-semibold text-slate-900">{actor.label}</p>
              <p className="mt-1 text-xs text-slate-600">{actor.note}</p>
              <p className="mt-2 font-mono text-[11px] text-slate-500">{actor.roles.join(', ')}</p>
            </button>
          ))}
        </div>

        <form
          className="mt-6 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            onLogin(token.trim());
          }}
        >
          <div>
            <label htmlFor="token" className="block text-sm font-medium text-slate-700">
              Bearer token (mock: <span className="font-mono">userId|officeId|roles|status</span>)
            </label>
            <textarea
              id="token"
              value={token}
              onChange={(event) => onTokenChange(event.target.value)}
              rows={3}
              placeholder="Pilih kartu aktor di atas atau tempel OIDC access token"
              className="mt-1 w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
          {error ? (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              Login gagal: {error}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              API: <span className="font-mono">{apiBaseUrl()}</span> · jalankan <span className="font-mono">pnpm dev:api</span>{' '}
              dan <span className="font-mono">pnpm dev:web</span>
            </p>
            <button
              type="submit"
              disabled={loading || token.trim().length === 0}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Memverifikasi…' : 'Masuk'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
