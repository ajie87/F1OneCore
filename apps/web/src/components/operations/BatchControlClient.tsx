'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  cancelJobRun,
  claimJobRun,
  createJobRun,
  listJobRuns,
  retryJobRun,
  type JobRunDto,
} from '@/lib/api-client';
import { errorMessage, useBackofficeSession } from '@/components/BackofficeSessionProvider';
import {
  ErrorNotice,
  JobStatusChip,
  OperationsEmpty,
  OperationsPanel,
  ReadOnlyNotice,
  formatDateTime,
} from './OperationsPrimitives';

const JOB_STATUSES = ['ALL', 'QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED'] as const;
type ActionType = 'retry' | 'cancel';

function maskId(value: string | null): string {
  if (!value) return '—';
  return value.length > 12 ? `${value.slice(0, 8)}…${value.slice(-4)}` : value;
}

export default function BatchControlClient() {
  const { token, actor } = useBackofficeSession();
  const canRead = actor.roles.includes('system_admin') || actor.roles.includes('auditor');
  const canWrite = actor.roles.includes('system_admin');
  const [jobs, setJobs] = useState<JobRunDto[]>([]);
  const [selected, setSelected] = useState<JobRunDto | null>(null);
  const [filter, setFilter] = useState<(typeof JOB_STATUSES)[number]>('ALL');
  const [jobName, setJobName] = useState('EOD_SIMULATION');
  const [runKey, setRunKey] = useState('');
  const [createReason, setCreateReason] = useState('');
  const [leaseOwner, setLeaseOwner] = useState('worker-demo');
  const [actionReason, setActionReason] = useState('');
  const [pendingAction, setPendingAction] = useState<{ job: JobRunDto; type: ActionType } | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError(null);
    try {
      const items = await listJobRuns(token, filter === 'ALL' ? undefined : { status: filter, limit: 100 });
      setJobs(items);
      setSelected((current) => current ? items.find((item) => item.id === current.id) ?? null : null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [canRead, filter, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canWrite) return;
    setBusyId('create');
    setError(null);
    setNotice(null);
    try {
      const created = await createJobRun(token, { jobName: jobName.trim(), runKey: runKey.trim(), reason: createReason.trim() || undefined });
      setNotice(`Job ${created.jobName} (${created.runKey}) dibuat dengan status ${created.status}.`);
      setRunKey('');
      setCreateReason('');
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const claim = async (job: JobRunDto) => {
    if (!canWrite) return;
    setBusyId(job.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await claimJobRun(token, job.id, { leaseOwner: leaseOwner.trim(), leaseSeconds: 60, expectedAttempt: job.attempt });
      setNotice(`Lease ${updated.jobName} berhasil diklaim. Attempt ${updated.attempt}.`);
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const confirmAction = async () => {
    if (!pendingAction || !canWrite) return;
    const { job, type } = pendingAction;
    const reason = actionReason.trim();
    if (reason.length < 5) {
      setError(`Alasan ${type} minimal 5 karakter.`);
      return;
    }
    setBusyId(job.id);
    setError(null);
    setNotice(null);
    try {
      const updated = type === 'retry'
        ? await retryJobRun(token, job.id, { expectedAttempt: job.attempt, reason })
        : await cancelJobRun(token, job.id, { expectedAttempt: job.attempt, reason });
      setNotice(`Job ${updated.jobName} sekarang ${updated.status}.`);
      setPendingAction(null);
      setActionReason('');
      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (!canRead) {
    return (
      <OperationsPanel title="Batch Control" subtitle="Akses dibatasi">
        <ErrorNotice>
          Batch Control hanya tersedia untuk <span className="font-mono">system_admin</span> atau{' '}
          <span className="font-mono">auditor</span>. Role Anda: <span className="font-mono">{actor.roles.join(', ')}</span>.
        </ErrorNotice>
      </OperationsPanel>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">Operations / Batch Control</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">Batch Control</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">Kelola lifecycle job run dengan idempotency, expected attempt, lease, reason, dan refresh setelah command.</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading} className="rounded-lg bg-[#0f2a43] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#173b5d] disabled:cursor-wait disabled:opacity-60">{loading ? 'Memuat…' : 'Muat ulang'}</button>
      </div>

      {error ? <ErrorNotice>{error}</ErrorNotice> : null}
      {notice ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {!canWrite ? <ReadOnlyNotice /> : null}

      {canWrite ? (
        <OperationsPanel title="Buat job run" subtitle="Duplicate (scope, jobName, runKey) harus ditolak oleh API; UI tidak melakukan optimistic insert.">
          <form className="grid gap-3 sm:grid-cols-4" onSubmit={handleCreate}>
            <label className="text-sm"><span className="font-medium text-slate-700">Job name</span><input value={jobName} onChange={(event) => setJobName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs" /></label>
            <label className="text-sm"><span className="font-medium text-slate-700">Run key</span><input value={runKey} onChange={(event) => setRunKey(event.target.value)} placeholder="2026-12-28-eod" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs" /></label>
            <label className="text-sm sm:col-span-2"><span className="font-medium text-slate-700">Reason</span><input value={createReason} onChange={(event) => setCreateReason(event.target.value)} placeholder="Alasan penjadwalan ulang (opsional)" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /></label>
            <div className="sm:col-span-4"><button type="submit" disabled={busyId === 'create' || jobName.trim().length < 3 || runKey.trim().length === 0} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">{busyId === 'create' ? 'Mengirim…' : 'Buat job run'}</button></div>
          </form>
        </OperationsPanel>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <OperationsPanel title="Daftar job run" subtitle="Status dan checkpoint dibaca dari server. Command completion tetap menjadi tanggung jawab worker.">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {JOB_STATUSES.map((value) => <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${filter === value ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-400'}`}>{value === 'ALL' ? 'Semua' : value}</button>)}
            {canWrite ? <label className="ml-auto text-xs text-slate-600">Lease owner<input value={leaseOwner} onChange={(event) => setLeaseOwner(event.target.value)} className="ml-2 rounded-lg border border-slate-300 px-2 py-1 font-mono text-xs" /></label> : null}
          </div>
          {loading && jobs.length === 0 ? <OperationsEmpty>Memuat job run…</OperationsEmpty> : null}
          {!loading && jobs.length === 0 ? <OperationsEmpty>Belum ada job run pada filter ini.</OperationsEmpty> : null}
          {jobs.length > 0 ? (
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="py-2 pr-3">Job</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Attempt</th><th className="py-2 pr-3">Lease</th><th className="py-2 pr-3">Created</th><th className="py-2">Aksi</th></tr></thead><tbody>{jobs.map((job) => <tr key={job.id} className={`border-b border-slate-100 align-top ${selected?.id === job.id ? 'bg-teal-50/40' : ''}`}><td className="py-3 pr-3"><button type="button" onClick={() => setSelected(job)} className="text-left"><p className="font-mono text-xs font-semibold text-slate-900 hover:text-teal-800">{job.jobName}</p><p className="font-mono text-[11px] text-slate-500">{job.runKey}</p></button></td><td className="py-3 pr-3"><JobStatusChip status={job.status} /></td><td className="py-3 pr-3 font-mono text-xs">{job.attempt}</td><td className="py-3 pr-3"><p className="font-mono text-[11px] text-slate-700">{maskId(job.leaseOwner)}</p><p className="text-[11px] text-slate-500">{formatDateTime(job.leaseExpiresAt)}</p></td><td className="py-3 pr-3 text-xs text-slate-600">{formatDateTime(job.createdAt)}</td><td className="py-3">{!canWrite ? <span className="text-xs text-slate-500">Read-only</span> : <div className="flex flex-wrap gap-1.5">{job.status === 'QUEUED' || job.status === 'RUNNING' ? <button type="button" disabled={busyId === job.id} onClick={() => void claim(job)} className="rounded-md bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50">Claim</button> : null}{job.status === 'FAILED' || job.status === 'CANCELLED' ? <button type="button" disabled={busyId === job.id} onClick={() => { setPendingAction({ job, type: 'retry' }); setActionReason(''); }} className="rounded-md bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-50">Retry</button> : null}{job.status === 'QUEUED' || job.status === 'RUNNING' ? <button type="button" disabled={busyId === job.id} onClick={() => { setPendingAction({ job, type: 'cancel' }); setActionReason(''); }} className="rounded-md border border-amber-400 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50">Cancel</button> : null}</div>}</td></tr>)}</tbody></table></div>
          ) : null}
        </OperationsPanel>

        <OperationsPanel title="Job detail" subtitle="Checkpoint contents tidak dirender penuh untuk mencegah kebocoran payload.">
          {!selected ? <OperationsEmpty>Pilih job untuk melihat detail aman.</OperationsEmpty> : <div className="space-y-4 text-sm"><div><p className="text-xs uppercase tracking-wide text-slate-500">Job</p><p className="mt-1 font-mono font-semibold text-slate-900">{selected.jobName}</p><p className="font-mono text-xs text-slate-500">{selected.runKey}</p></div><div className="grid grid-cols-2 gap-3"><div><p className="text-xs text-slate-500">Status</p><div className="mt-1"><JobStatusChip status={selected.status} /></div></div><div><p className="text-xs text-slate-500">Attempt</p><p className="mt-1 font-mono">{selected.attempt}</p></div></div><div><p className="text-xs text-slate-500">Lease</p><p className="mt-1 font-mono text-xs">{maskId(selected.leaseOwner)}</p><p className="text-xs text-slate-600">sampai {formatDateTime(selected.leaseExpiresAt)}</p></div><div><p className="text-xs text-slate-500">Checkpoint</p><p className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{selected.checkpoint ? `${Object.keys(selected.checkpoint).length} key tersimpan; detail payload disembunyikan.` : 'Tidak ada checkpoint.'}</p></div>{selected.lastError ? <div><p className="text-xs text-slate-500">Last error</p><p className="mt-1 rounded-lg border border-rose-100 bg-rose-50 px-3 py-2 text-xs text-rose-800">{selected.lastError}</p></div> : null}<div className="border-t border-slate-200 pt-3 text-xs text-slate-500"><p>Requested by: {maskId(selected.requestedBy)}</p><p>Correlation: {maskId(selected.correlationId)}</p><p>Updated: {formatDateTime(selected.updatedAt)}</p></div></div>}
        </OperationsPanel>
      </div>

      {pendingAction ? <OperationsPanel title={`${pendingAction.type === 'retry' ? 'Konfirmasi retry' : 'Konfirmasi cancel'}`} subtitle={`Job ${pendingAction.job.jobName} · attempt ${pendingAction.job.attempt}`}><div className="space-y-3"><p className="text-sm text-slate-700">Command ini akan dikirim ke server dengan expected attempt. Jika worker/operator lain lebih dahulu mengubah job, server harus mengembalikan conflict dan UI tidak akan memaksakan perubahan.</p><label className="block text-sm"><span className="font-medium text-slate-700">Reason wajib</span><textarea value={actionReason} onChange={(event) => setActionReason(event.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm" placeholder="Minimal 5 karakter" /></label><div className="flex flex-wrap gap-2"><button type="button" onClick={() => void confirmAction()} disabled={busyId === pendingAction.job.id || actionReason.trim().length < 5} className="rounded-lg bg-[#0f2a43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173b5d] disabled:opacity-50">{busyId === pendingAction.job.id ? 'Mengirim…' : 'Konfirmasi command'}</button><button type="button" onClick={() => { setPendingAction(null); setActionReason(''); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</button></div></div></OperationsPanel> : null}
    </>
  );
}
