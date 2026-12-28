import { DomainError, type ActorContext } from '@fincore/contracts';
import { parseDecimalString } from '@fincore/domain-finance';

export interface ApprovalRule {
  id: string;
  officeId: string;
  domainAction: string;
  tier: string;
  checkerRole: string;
  minAmount: string;
  maxAmount: string;
  version: string;
  active: boolean;
}

export interface ApprovalDelegation {
  delegatorUserId: string;
  delegateUserId: string;
  officeId: string;
  roleCode: string;
  validFrom: string;
  validTo: string;
}

export interface ApprovalPolicyDecision {
  ruleId: string;
  tier: string;
  version: string;
  effectiveCheckerRoles: readonly string[];
}

export function selectApprovalRule(args: {
  officeId: string;
  domainAction: string;
  amount: string;
  rules: readonly ApprovalRule[];
  correlationId: string;
}): ApprovalRule {
  const amount = parseDecimalString(args.amount);
  const rule = args.rules.find((candidate) => {
    if (!candidate.active || candidate.officeId !== args.officeId || candidate.domainAction !== args.domainAction) return false;
    return amount.gte(parseDecimalString(candidate.minAmount)) && amount.lte(parseDecimalString(candidate.maxAmount));
  });
  if (!rule) {
    throw new DomainError(
      403,
      'FORBIDDEN_APPROVAL_LIMIT',
      'No active approval rule covers this office, action, and amount.',
      args.correlationId
    );
  }
  return rule;
}

export function isDelegationActive(delegation: ApprovalDelegation, now: string): boolean {
  const at = Date.parse(now);
  return (
    Number.isFinite(at) &&
    at >= Date.parse(delegation.validFrom) &&
    at < Date.parse(delegation.validTo)
  );
}

export function resolveApprovalPolicy(args: {
  actor: ActorContext;
  officeId: string;
  domainAction: string;
  amount: string;
  rules: readonly ApprovalRule[];
  delegations?: readonly ApprovalDelegation[];
  now?: string;
}): ApprovalPolicyDecision {
  const selected = selectApprovalRule({
    officeId: args.officeId,
    domainAction: args.domainAction,
    amount: args.amount,
    rules: args.rules,
    correlationId: args.actor.correlationId,
  });

  const now = args.now ?? new Date().toISOString();
  const delegatedRoles = (args.delegations ?? [])
    .filter((delegation) => delegation.delegateUserId === args.actor.userId)
    .filter((delegation) => delegation.officeId === args.officeId)
    .filter((delegation) => isDelegationActive(delegation, now))
    .map((delegation) => delegation.roleCode);
  const effectiveRoles = new Set([...args.actor.roles, ...delegatedRoles]);
  if (!effectiveRoles.has(selected.checkerRole)) {
    throw new DomainError(
      403,
      'FORBIDDEN_APPROVAL_TIER',
      'Actor does not have an active role or delegation for this approval tier.',
      args.actor.correlationId
    );
  }

  return {
    ruleId: selected.id,
    tier: selected.tier,
    version: selected.version,
    effectiveCheckerRoles: Object.freeze([...effectiveRoles]),
  };
}
