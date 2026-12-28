import type { HealthResponse } from '@fincore/contracts';

export interface BackofficeShellState {
  activeOfficeCode: string;
  businessDate: string;
  timezone: string;
  actorRole: string;
  health: HealthResponse;
}

/**
 * Gate G1 minimal Backoffice ERP Shell descriptor (UI_UX_SPECIFICATION).
 * Always surfaces businessDate, activeOfficeCode, and real server health status.
 */
export function renderBackofficeShellSummary(state: BackofficeShellState): string {
  return [
    `FinCore Multifinance Backoffice`,
    `Cabang: ${state.activeOfficeCode} | Business Date: ${state.businessDate} (${state.timezone})`,
    `Role: ${state.actorRole} | API Health: ${state.health.status} (${state.health.database})`,
  ].join('\n');
}
