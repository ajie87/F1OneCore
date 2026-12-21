export interface ApprovalResponseDto {
  id: string;
  officeId: string;
  domainAction: string;
  makerUserId: string;
  checkerUserId: string | null;
  status: string;
  decisionReason: string | null;
  version: number;
  createdAt: string;
  decidedAt: string | null;
}
