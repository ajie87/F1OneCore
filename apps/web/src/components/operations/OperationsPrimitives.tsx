import type { ReactNode } from 'react';
import type { IncidentDto, JobRunDto } from '@/lib/api-client';

const JOB_STATUS_LABELS: Record<JobRunDto['status'], string> = {
  QUEUED: 'Queued',
  RUNNING: 'Running',
  SUCCEEDED: 'Succeeded',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
};

const JOB_STATUS_STYLES: Record<JobRunDto['status'], string> = {
  QUEUED: 'bg-slate-100 text-slate-700',
  RUNNING: 'bg-sky-100 text-sky-800',
  SUCCEEDED: 'bg-emerald-100 text-emerald-800',
  FAILED: 'bg-rose-100 text-rose-800',
  CANCELLED: 'bg-amber-100 text-amber-800',
};

const INCIDENT_STATUS_STYLES: Record<IncidentDto['status'], string> = {
  OPEN: 'bg-rose-100 text-rose-800',
  ACKNOWLEDGED: 'bg-amber-100 text-amber-800',
  RESOLVED: 'bg-emerald-100 text-emerald-800',
  CLOSED: 'bg-slate-100 text-slate-700',
};

const INCIDENT_SEVERITY_STYLES: Record<IncidentDto['severity'], string> = {
  CRITICAL: 'bg-rose-200 text-rose-900',
  HIGH: 'bg-rose-100 text-rose-800',
  MEDIUM: 'bg-amber-100 text-amber-800',
  LOW: 'bg-slate-100 text-slate-700',
};

export function formatDateTime(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('id-ID');
}

export function JobStatusChip({ status }: { status: JobRunDto['status'] }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${JOB_STATUS_STYLES[status]}`}>
      {JOB_STATUS_LABELS[status]}
    </span>
  );
}

export function IncidentStatusChip({ status }: { status: IncidentDto['status'] }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${INCIDENT_STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}

export function IncidentSeverityChip({ severity }: { severity: IncidentDto['severity'] }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${INCIDENT_SEVERITY_STYLES[severity]}`}>
      {severity}
    </span>
  );
}

export function OperationsMetric({ label, value, hint, tone = 'neutral' }: {
  label: string;
  value: string;
  hint: string;
  tone?: 'neutral' | 'good' | 'warning' | 'danger';
}) {
  const tones = {
    neutral: 'border-slate-200',
    good: 'border-emerald-200 bg-emerald-50/40',
    warning: 'border-amber-200 bg-amber-50/40',
    danger: 'border-rose-200 bg-rose-50/40',
  };
  return (
    <div className={`rounded-2xl border bg-white p-5 shadow-sm ${tones[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
      <p className="mt-2 truncate text-xs text-slate-500" title={hint}>{hint}</p>
    </div>
  );
}

export function OperationsPanel({ title, subtitle, action, children }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function OperationsEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-300 px-4 py-7 text-center text-sm text-slate-500">
      {children}
    </p>
  );
}

export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      {children}
    </p>
  );
}

export function ReadOnlyNotice() {
  return (
    <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800">
      Mode baca-saja. Command operasional tidak tersedia untuk role Anda.
    </p>
  );
}
