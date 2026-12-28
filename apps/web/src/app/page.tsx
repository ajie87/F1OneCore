'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createApprovalRequest,
  decideApprovalRequest,
  listApprovalRequests,
  type ApprovalRequestDto,
} from '@/lib/api-client';
import { DEMO_ACTORS } from '@/components/LoginCard';
import { SectionCard, StatusBadge } from '@/components/AppShell';
import { errorMessage, useBackofficeSession } from '@/components/BackofficeSessionProvider';

export default function ApprovalInboxPage() {
  const { token, actor, health } = useBackofficeSession();

  const [requests, setRequests] = useState<ApprovalRequestDto[]>([]);
  const [filter, setFilter] = useState<'ALL' | ApprovalRequestDto['status']>('ALL');
  const [listError, setListError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(false);

  const [officeId, setOfficeId] = useState('');
  const [domainAction, setDomainAction] = useState('CFG_PUBLISH_OFFERING');
  const [amount, setAmount] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [createNotice, setCreateNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [decisionNotice, setDecisionNotice] = useState<string | null>(null);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const isChecker = useMemo(() => actor.roles.includes('branch_checker'), [actor]);
  const isMaker = useMemo(() => actor.roles.includes('branch_maker'), [actor]);

  const refresh = useCallback(
    async (statusFilter: 'ALL' | ApprovalRequestDto['status']) => {
      setListLoading(true);
      setListError(null);
      try {
        const items = await listApprovalRequests(token, statusFilter === 'ALL' ? undefined : statusFilter);
        setRequests(items);
      } catch (err) {
        setListError(errorMessage(err));
      } finally {
        setListLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    const demo = DEMO_ACTORS.find((item) => item.userId === actor.userId);
    setOfficeId(demo?.officeId ?? actor.officeIds[0] ?? '');
  }, [actor]);

  useEffect(() => {
    void refresh(filter);
  }, [filter, refresh]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreateError(null);
    setCreateNotice(null);
    setCreating(true);
    try {
      const trimmedAmount = amount.trim();
      const created = await createApprovalRequest(token, {
        officeId: officeId.trim(),
        domainAction,
        ...(trimmedAmount ? { amount: trimmedAmount } : {}),
      });
      setCreateNotice(`Request ${created.id} dibuat (status ${created.status}).`);
      await refresh(filter);
    } catch (err) {
      setCreateError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleDecision = async (item: ApprovalRequestDto, decision: 'APPROVED' | 'REJECTED') => {
    const reason = (reasons[item.id] ?? '').trim();
    setDecisionError(null);
    setDecisionNotice(null);
    if (reason.length < 5) {
      setDecisionError('Alasan minimal 5 karakter.');
      return;
    }
    setDecidingId(item.id);
    try {
      const updated = await decideApprovalRequest(token, item.id, {
        decision,
        reason,
        expectedVersion: item.version,
      });
      setDecisionNotice(`Request ${updated.id} sekarang ${updated.status}.`);
      setReasons((prev) => ({ ...prev, [item.id]: '' }));
      await refresh(filter);
    } catch (err) {
      setDecisionError(errorMessage(err));
    } finally {
      setDecidingId(null);
    }
  };

  const navItems = [
    { label: 'Status API', value: health ? health.status : '…', hint: health?.service ?? 'fincore-api' },
    {
      label: 'Database',
      value: health?.database ?? '…',
      hint: health?.database === 'connected' ? 'PostgreSQL terhubung' : 'Belum terkonfigurasi',
    },
    { label: 'Business date', value: health?.businessDate ?? '—', hint: health?.timezone ?? 'Asia/Jakarta' },
    { label: 'Cabang aktif', value: actor.officeIds.length.toString(), hint: actor.officeIds.join(', ') },
  ];

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-4">
        {navItems.map((metric) => (
          <div key={metric.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{metric.label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{metric.value}</p>
            <p className="mt-1 truncate font-mono text-[11px] text-slate-500" title={metric.hint}>
              {metric.hint}
            </p>
          </div>
        ))}
      </div>

      {isMaker ? (
        <SectionCard
          title="Buat approval request (maker)"
          subtitle="Aksi domain dikirim ke API dan masuk antrean maker-checker dengan audit serta outbox."
        >
          <form className="grid gap-3 sm:grid-cols-4" onSubmit={handleCreate}>
            <label className="sm:col-span-2 block text-sm">
              <span className="font-medium text-slate-700">officeId (UUID cabang)</span>
              <input
                value={officeId}
                onChange={(event) => setOfficeId(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                placeholder="11111111-1111-4111-8111-111111111111"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">domainAction</span>
              <input
                value={domainAction}
                onChange={(event) => setDomainAction(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">amount (desimal, opsional)</span>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                placeholder="12000000.50"
              />
            </label>
            <div className="sm:col-span-4 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={creating || officeId.trim() === '' || domainAction.trim().length < 3}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                {creating ? 'Mengirim…' : 'Buat request'}
              </button>
              {createNotice ? <p className="text-sm text-emerald-700">{createNotice}</p> : null}
              {createError ? (
                <p role="alert" className="text-sm text-rose-700">
                  {createError}
                </p>
              ) : null}
            </div>
          </form>
        </SectionCard>
      ) : null}

      <SectionCard
        title="Kotak masuk approval"
        subtitle="Daftar dibatasi scope cabang actor di server. Checker memutuskan dengan versi terkini; self-approval ditolak."
      >
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                filter === value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'
              }`}
            >
              {value === 'ALL' ? 'Semua' : value}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void refresh(filter)}
            className="ml-auto rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Muat ulang
          </button>
        </div>

        {listLoading ? <p className="text-sm text-slate-500">Memuat data…</p> : null}
        {listError ? (
          <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {listError}
          </p>
        ) : null}
        {!listLoading && !listError && requests.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
            Belum ada approval request pada scope cabang ini.
          </p>
        ) : null}

        {decisionNotice ? <p className="mb-3 text-sm text-emerald-700">{decisionNotice}</p> : null}
        {decisionError ? (
          <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {decisionError}
          </p>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3">Aksi</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Versi</th>
                <th className="py-2 pr-3">Nominal</th>
                <th className="py-2 pr-3">Dibuat</th>
                <th className="py-2 pr-3">Keputusan</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top">
                  <td className="py-3 pr-3">
                    <p className="font-mono text-xs font-semibold text-slate-900">{item.domainAction}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">{item.id}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">maker {item.makerUserId.slice(0, 8)}…</p>
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs">{item.version}</td>
                  <td className="py-3 pr-3 font-mono text-xs">
                    {item.amount ?? '—'}
                    {item.approvalTier ? (
                      <p className="mt-1 text-[11px] text-slate-500">
                        {item.approvalTier} · {item.approvalPolicyVersion ?? '—'}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-3 pr-3 text-xs text-slate-600">{new Date(item.createdAt).toLocaleString('id-ID')}</td>
                  <td className="py-3 pr-0">
                    {item.status === 'PENDING' && isChecker ? (
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-slate-600">
                          Alasan keputusan
                          <input
                            value={reasons[item.id] ?? ''}
                            onChange={(event) =>
                              setReasons((prev) => ({ ...prev, [item.id]: event.target.value }))
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            placeholder="minimal 5 karakter"
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={decidingId === item.id}
                            onClick={() => void handleDecision(item, 'APPROVED')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={decidingId === item.id}
                            onClick={() => void handleDecision(item, 'REJECTED')}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : item.status === 'PENDING' ? (
                      <span className="text-xs text-slate-500">Menunggu checker (role Anda bukan branch_checker)</span>
                    ) : (
                      <div>
                        <p className="text-xs text-slate-700">{item.decisionReason}</p>
                        <p className="mt-1 font-mono text-[11px] text-slate-500">
                          checker {item.checkerUserId?.slice(0, 8) ?? '—'}…{' '}
                          {item.decidedAt ? new Date(item.decidedAt).toLocaleString('id-ID') : ''}
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </>
  );
}
