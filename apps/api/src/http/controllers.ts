import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Body,
  Req,
  HttpCode,
  Inject,
  UseGuards,
  type RawBodyRequest,
} from '@nestjs/common';
import { DomainError } from '@fincore/contracts';
import type {
  CreateApprovalRequestInput,
  DecideApprovalRequestInput,
} from '@fincore/contracts';
import type { ApprovalResponseDto } from './dtos.js';
import { AuthGuard, resolveCorrelationId, type AuthenticatedRequest } from '../auth/auth.guard.js';
import {
  DATABASE_HEALTH,
  FOUNDATION_SERVICE,
  WEBHOOK_SERVICE,
  type DatabaseHealthProbe,
  type FoundationApi,
  type WebhookApi,
} from './tokens.js';

@Controller('api/v1')
@UseGuards(AuthGuard)
export class HealthController {
  constructor(
    @Inject(FOUNDATION_SERVICE) private readonly foundation: FoundationApi,
    @Inject(DATABASE_HEALTH) private readonly dbHealth: DatabaseHealthProbe
  ) {}

  @Get('health')
  async health(@Req() req: AuthenticatedRequest) {
    const correlationId = req.actor?.correlationId ?? resolveCorrelationId(req);
    const databaseStatus = await this.dbHealth.getStatus();
    return this.foundation.getHealth(correlationId, databaseStatus);
  }
}

@Controller('api/v1/approval-requests')
@UseGuards(AuthGuard)
export class ApprovalRequestsController {
  constructor(@Inject(FOUNDATION_SERVICE) private readonly foundation: FoundationApi) {}

  @Post()
  @HttpCode(201)
  async create(@Req() req: AuthenticatedRequest, @Body() body: CreateApprovalRequestInput) {
    const entity = await this.foundation.createApprovalRequest(req.actor!, body);
    return toApprovalDto(entity);
  }

  @Get()
  async list(@Req() req: AuthenticatedRequest, @Query('status') status?: string) {
    const allowed = status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED' ? status : undefined;
    const items = await this.foundation.listApprovalRequests(
      req.actor!,
      allowed ? { status: allowed } : undefined
    );
    return { items: items.map(toApprovalDto) };
  }

  @Get(':id')
  async get(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      throw new DomainError(403, 'FORBIDDEN_OFFICE_SCOPE', 'Record not accessible.', req.actor?.correlationId ?? resolveCorrelationId(req));
    }
    const entity = await this.foundation.getApprovalRequest(req.actor!, id);
    return toApprovalDto(entity);
  }

  @Post(':id/decisions')
  @HttpCode(200)
  async decide(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: DecideApprovalRequestInput
  ) {
    const entity = await this.foundation.decideApprovalRequest(req.actor!, id, body);
    return toApprovalDto(entity);
  }
}

@Controller('api/v1/audit-events')
@UseGuards(AuthGuard)
export class AuditEventsController {
  constructor(@Inject(FOUNDATION_SERVICE) private readonly foundation: FoundationApi) {}

  @Get()
  async list(
    @Req() req: AuthenticatedRequest,
    @Query('officeId') officeId?: string,
    @Query('action') action?: string,
    @Query('resourceType') resourceType?: string
  ) {
    const items = await this.foundation.listAuditEvents(req.actor!, {
      ...(officeId ? { officeId } : {}),
      ...(action ? { action } : {}),
      ...(resourceType ? { resourceType } : {}),
    });
    return { items };
  }
}

@Controller('api/v1/integrations')
export class IntegrationsController {
  constructor(@Inject(WEBHOOK_SERVICE) private readonly webhooks: WebhookApi) {}

  @Post(':provider/callbacks')
  @HttpCode(202)
  async callback(
    @Param('provider') provider: string,
    @Req() req: RawBodyRequest<AuthenticatedRequest>,
    @Body() body: unknown
  ) {
    const correlationId = resolveCorrelationId(req);
    const signature = req.header('x-signature') ?? '';
    const idempotencyKey = req.header('idempotency-key') ?? '';
    const rawBody = req.rawBody?.toString('utf8') ?? (typeof body === 'string' ? body : JSON.stringify(body ?? {}));
    if (!idempotencyKey) {
      throw new DomainError(422, 'VALIDATION_ERROR', 'Idempotency-Key header required.', correlationId);
    }
    return this.webhooks.acceptCallback({
      provider,
      idempotencyKey,
      rawBody,
      signatureHex: signature,
      correlationId,
    });
  }
}

function toApprovalDto(entity: {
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
}): ApprovalResponseDto {
  return { ...entity };
}
