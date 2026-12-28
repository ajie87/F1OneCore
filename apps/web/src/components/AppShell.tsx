'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ActorContext, HealthResponse } from '@fincore/contracts';
import type { ApprovalRequestDto } from '@/lib/api-client';
import { DEMO_ACTORS } from './LoginCard';

const NAV_ITEMS = [
  { href: '/', label: 'Approval Inbox' },
  { href: '/operations', label: 'Operations Dashboard' },
  { href: '/operations/batches', label: 'Batch Control' },
] as const;

export function AppShell({
  actor,
  health,
  onLogout,
  children,
}: {
  actor: ActorContext;
  health: HealthResponse | null;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const demoActor = DEMO_ACTORS.find((item) => item.userId === actor.userId);
  const officeLabel = demoActor ? demoActor.officeCode : actor.officeIds.join(', ');
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-[#0f2a43] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-200">FinCore Multifinance</p>
            <h1 className="text-lg font-semibold">Backoffice — Gate G1 Foundation</h1>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <p className="font-semibold">{actor.roles.join(', ')}</p>
              <p className="text-xs text-slate-300">
                Cabang: {officeLabel} · Business date: {health?.businessDate ?? '—'} ({health?.timezone ?? 'Asia/Jakarta'})
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                health?.database === 'connected'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              API {health ? health.status : '…'} · DB {health?.database ?? '…'}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-white/30 px-3 py-1.5 text-xs font-semibold transition hover:bg-white/10"
            >
              Keluar
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 px-6" aria-label="Navigasi backoffice">
          {NAV_ITEMS.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-t-lg px-4 py-2 text-sm font-semibold transition ${
                  active ? 'bg-white text-[#0f2a43]' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">{children}</main>
    </div>
  );
}

const STATUS_STYLE: Record<ApprovalRequestDto['status'], string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-emerald-100 text-emerald-800',
  REJECTED: 'bg-rose-100 text-rose-800',
};

export function StatusBadge({ status }: { status: ApprovalRequestDto['status'] }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>{status}</span>
  );
}

export function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
      <p className="mt-1 truncate font-mono text-[11px] text-slate-500" title={hint}>
        {hint}
      </p>
    </div>
  );
}
