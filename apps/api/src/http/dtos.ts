export interface ApprovalResponseDto {
  id: string;
  officeId: string;
  domainAction: string;
  amount: string | null;
  approvalRuleId: string | null;
  approvalTier: string | null;
  approvalPolicyVersion: string | null;
  approvalCheckerRole: string | null;
  makerUserId: string;
  checkerUserId: string | null;
  status: string;
  decisionReason: string | null;
  version: number;
  createdAt: string;
  decidedAt: string | null;
}
