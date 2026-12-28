'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  getOperationsOverview,
  listIncidents,
  type IncidentDto,
  type OperationsOverviewDto,
} from '@/lib/api-client';
import { errorMessage, useBackofficeSession } from '@/components/BackofficeSessionProvider';
import {
  ErrorNotice,
  IncidentSeverityChip,
  IncidentStatusChip,
  JobStatusChip,
  OperationsEmpty,
  OperationsMetric,
  OperationsPanel,
  formatDateTime,
} from './OperationsPrimitives';

const JOB_STATUSES = ['QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED'] as const;
const INCIDENT_STATUSES = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'CLOSED'] as const;

export default function OperationsDashboardClient() {
  const { token, actor, health } = useBackofficeSession();
  const canRead = actor.roles.includes('system_admin') || actor.roles.includes('auditor');
  const canWrite = actor.roles.includes('system_admin');
  const [overview, setOverview] = useState<OperationsOverviewDto | null>(null);
  const [incidents, setIncidents] = useState<IncidentDto[]>([]);
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!canRead) return;
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      getOperationsOverview(token),
      listIncidents(token, {
        ...(severity ? { severity } : {}),
        ...(status ? { status } : {}),
      }),
    ]);
    const errors: string[] = [];
    const overviewResult = results[0];
    const incidentsResult = results[1];
    if (overviewResult.status === 'fulfilled') setOverview(overviewResult.value);
    else errors.push(`Ringkasan: ${errorMessage(overviewResult.reason)}`);
    if (incidentsResult.status === 'fulfilled') setIncidents(incidentsResult.value);
    else errors.push(`Insiden: ${errorMessage(incidentsResult.reason)}`);
    setError(errors.length > 0 ? errors.join(' · ') : null);
    setLastRefresh(new Date().toISOString());
    setLoading(false);
  }, [canRead, severity, status, token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!canRead) {
    return (
      <OperationsPanel title="Operations Dashboard" subtitle="Akses dibatasi">
        <ErrorNotice>
          Dashboard operasional hanya tersedia untuk <span className="font-mono">system_admin</span> atau{' '}
          <span className="font-mono">auditor</span>. Role Anda: <span className="font-mono">{actor.roles.join(', ')}</span>.
        </ErrorNotice>
      </OperationsPanel>
    );
  }

  const activeIncidents = overview?.incidents.active ?? [];
  const failedJobs = overview?.jobRuns.byStatus.FAILED ?? 0;
  const backupDate = overview?.backupEvidence.lastSuccessfulBackupAt ?? null;
  const restoreDate = overview?.backupEvidence.lastSuccessfulRestoreAt ?? null;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">Operations / Overview</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">Operations Dashboard</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Ringkasan kesehatan platform, batch, incident, serta evidence backup/restore untuk scope deployment aktif.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">{lastRefresh ? `Diperbarui ${formatDateTime(lastRefresh)}` : 'Belum diperbarui'}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className="rounded-lg bg-[#0f2a43] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#173b5d] disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? 'Memuat…' : 'Muat ulang'}
          </button>
        </div>
      </div>

      {error ? <ErrorNotice>{error}</ErrorNotice> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <OperationsMetric
          label="System health"
          value={health?.status === 'ok' ? 'Healthy' : health?.status === 'degraded' ? 'Degraded' : 'Unavailable'}
          hint={`API ${health?.status ?? '—'} · DB ${health?.database ?? '—'}`}
          tone={health?.status === 'ok' && health.database === 'connected' ? 'good' : 'warning'}
        />
        <OperationsMetric
          label="Batch runs"
          value={overview ? String(overview.jobRuns.total) : '—'}
          hint={`${overview?.jobRuns.byStatus.RUNNING ?? 0} running · ${failedJobs} failed`}
          tone={failedJobs > 0 ? 'danger' : 'neutral'}
        />
        <OperationsMetric
          label="Active incidents"
          value={overview ? String(activeIncidents.length) : '—'}
          hint={`${activeIncidents.filter((item) => item.severity === 'CRITICAL' || item.severity === 'HIGH').length} critical/high`}
          tone={activeIncidents.length > 0 ? 'warning' : 'good'}
        />
        <OperationsMetric
          label="Last restore verification"
          value={formatDateTime(restoreDate)}
          hint={`Backup terakhir: ${formatDateTime(backupDate)}`}
          tone={restoreDate ? 'good' : 'warning'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <OperationsPanel
          title="Recent batch runs"
          subtitle="Read-only summary. Gunakan Batch Control untuk command yang diizinkan."
          action={<Link href="/operations/batches" className="text-sm font-semibold text-teal-700 hover:text-teal-900">Buka Batch Control →</Link>}
        >
          {!overview ? <OperationsEmpty>{loading ? 'Memuat batch…' : 'Ringkasan batch belum tersedia.'}</OperationsEmpty> : null}
          {overview?.jobRuns.recent.length === 0 ? <OperationsEmpty>Belum ada batch run pada scope ini.</OperationsEmpty> : null}
          {overview && overview.jobRuns.recent.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-3">Job</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Attempt</th><th className="py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.jobRuns.recent.map((job) => (
                    <tr key={job.id} className="border-b border-slate-100">
                      <td className="py-3 pr-3"><p className="font-mono text-xs font-semibold text-slate-900">{job.jobName}</p><p className="font-mono text-[11px] text-slate-500">{job.runKey}</p></td>
                      <td className="py-3 pr-3"><JobStatusChip status={job.status} /></td>
                      <td className="py-3 pr-3 font-mono text-xs">{job.attempt}</td>
                      <td className="py-3 text-xs text-slate-600">{formatDateTime(job.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </OperationsPanel>

        <OperationsPanel title="Active incidents" subtitle="Hanya ringkasan incident; tindakan resolusi berada di workflow incident terpisah.">
          {activeIncidents.length === 0 ? <OperationsEmpty>Tidak ada incident aktif.</OperationsEmpty> : (
            <ul className="space-y-3">
              {activeIncidents.slice(0, 5).map((incident) => (
                <li key={incident.id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex flex-wrap items-center gap-2"><IncidentSeverityChip severity={incident.severity} /><IncidentStatusChip status={incident.status} /><span className="font-mono text-[11px] text-slate-500">{incident.category}</span></div>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{incident.title}</p>
                  <p className="mt-1 text-xs text-slate-600">Dibuka {formatDateTime(incident.openedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </OperationsPanel>
      </div>

      <OperationsPanel title="Incident register" subtitle="Filter read-only berdasarkan status dan severity.">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-600">Status
            <select aria-label="Filter status incident" value={status} onChange={(event) => setStatus(event.target.value)} className="ml-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
              <option value="">Semua</option>{INCIDENT_STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-600">Severity
            <select aria-label="Filter severity incident" value={severity} onChange={(event) => setSeverity(event.target.value)} className="ml-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs">
              <option value="">Semua</option>{['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          {canWrite ? <span className="ml-auto text-xs text-slate-500">Role system_admin: command incident tersedia setelah workflow incident dirilis.</span> : null}
        </div>
        {incidents.length === 0 ? <OperationsEmpty>Tidak ada incident yang cocok dengan filter.</OperationsEmpty> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="py-2 pr-3">Incident</th><th className="py-2 pr-3">Severity</th><th className="py-2 pr-3">Status</th><th className="py-2 pr-3">Category</th><th className="py-2">Opened</th></tr></thead>
              <tbody>{incidents.map((incident) => <tr key={incident.id} className="border-b border-slate-100"><td className="py-3 pr-3"><p className="text-xs font-semibold text-slate-900">{incident.title}</p><p className="font-mono text-[11px] text-slate-500">{incident.id}</p></td><td className="py-3 pr-3"><IncidentSeverityChip severity={incident.severity} /></td><td className="py-3 pr-3"><IncidentStatusChip status={incident.status} /></td><td className="py-3 pr-3 font-mono text-[11px]">{incident.category}</td><td className="py-3 text-xs text-slate-600">{formatDateTime(incident.openedAt)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </OperationsPanel>

      <p className="text-xs text-slate-500">Scope: <span className="font-mono">{overview?.scopeKey ?? '—'}</span> · Overview generated: {formatDateTime(overview?.generatedAt ?? null)}</p>
    </>
  );
}
