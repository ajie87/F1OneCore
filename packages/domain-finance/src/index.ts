import { Decimal } from 'decimal.js';

/**
 * Gate G1 placeholder only — NO financial posting or schedule formulas are
 * enabled until Gate G3 sign-off (TBD-02, TBD-03, TBD-04, TBD-05).
 */
export function parseDecimalString(raw: string): Decimal {
  if (!/^-?\d+(\.\d+)?$/.test(raw.trim())) {
    throw new Error(`Malformed decimal string: "${raw}"`);
  }
  return new Decimal(raw.trim());
}

export function assertDemoModeAllowed(nodeEnv: string, demoEnabled: boolean): void {
  if (nodeEnv === 'production' && demoEnabled) {
    throw new Error('DEMO_MODE_ENABLED is strictly forbidden in production (fail-closed).');
  }
}
