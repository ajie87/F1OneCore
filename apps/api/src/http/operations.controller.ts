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
} from '@nestjs/common';
import {
  DomainError,
  type ActorContext,
  type AcknowledgeIncidentInput,
  type CancelJobRunInput,
  type ClaimJobRunInput,
  type CloseIncidentInput,
  type CompleteJobRunInput,
  type CreateIncidentInput,
  type CreateJobRunInput,
  type RecordBackupEvidenceInput,
  type ResolveIncidentInput,
  type RetryJobRunInput,
} from '@fincore/contracts';
import { AuthGuard, resolveCorrelationId, type AuthenticatedRequest } from '../auth/auth.guard.js';
import { OPERATIONS_SERVICE, type OperationsApi } from './tokens.js';

function actorOf(req: AuthenticatedRequest): ActorContext {
  if (!req.actor) {
    throw new DomainError(401, 'UNAUTHENTICATED', 'Authentication required.', resolveCorrelationId(req));
  }
  return req.actor;
}

function parseLimit(raw: string | undefined, req: AuthenticatedRequest): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
    throw new DomainError(
      422,
      'VALIDATION_ERROR',
      'limit must be an integer between 1 and 200.',
      actorOf(req).correlationId
    );
  }
  return parsed;
}

@Controller('api/v1/operations')
@UseGuards(AuthGuard)
export class OperationsController {
  constructor(@Inject(OPERATIONS_SERVICE) private readonly operations: OperationsApi) {}

  @Get('overview')
  async overview(@Req() req: AuthenticatedRequest) {
    return this.operations.getOverview(actorOf(req));
  }

  @Get('jobs')
  async listJobs(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('jobName') jobName?: string,
    @Query('limit') limit?: string
  ) {
    const items = await this.operations.listJobRuns(actorOf(req), {
      ...(status ? { status } : {}),
      ...(jobName ? { jobName } : {}),
      limit: parseLimit(limit, req),
    });
    return { items };
  }

  @Get('jobs/:id')
  async getJob(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.operations.getJobRun(actorOf(req), id);
  }

  @Post('jobs')
  @HttpCode(201)
  async createJob(@Req() req: AuthenticatedRequest, @Body() body: CreateJobRunInput) {
    return this.operations.createJobRun(actorOf(req), body);
  }

  @Post('jobs/:id/claims')
  @HttpCode(200)
  async claimJob(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: ClaimJobRunInput) {
    return this.operations.claimJobRun(actorOf(req), id, body);
  }

  @Post('jobs/:id/completions')
  @HttpCode(200)
  async completeJob(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: CompleteJobRunInput
  ) {
    return this.operations.completeJobRun(actorOf(req), id, body);
  }

  @Post('jobs/:id/cancels')
  @HttpCode(200)
  async cancelJob(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: CancelJobRunInput) {
    return this.operations.cancelJobRun(actorOf(req), id, body);
  }

  @Post('jobs/:id/retries')
  @HttpCode(200)
  async retryJob(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: RetryJobRunInput) {
    return this.operations.retryJobRun(actorOf(req), id, body);
  }

  @Get('incidents')
  async listIncidents(
    @Req() req: AuthenticatedRequest,
    @Query('status') status?: string,
    @Query('severity') severity?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string
  ) {
    const items = await this.operations.listIncidents(actorOf(req), {
      ...(status ? { status } : {}),
      ...(severity ? { severity } : {}),
      ...(category ? { category } : {}),
      limit: parseLimit(limit, req),
    });
    return { items };
  }

  @Get('incidents/:id')
  async getIncident(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.operations.getIncident(actorOf(req), id);
  }

  @Post('incidents')
  @HttpCode(201)
  async openIncident(@Req() req: AuthenticatedRequest, @Body() body: CreateIncidentInput) {
    return this.operations.createIncident(actorOf(req), body);
  }

  @Post('incidents/:id/acknowledgements')
  @HttpCode(200)
  async acknowledgeIncident(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: AcknowledgeIncidentInput
  ) {
    return this.operations.acknowledgeIncident(actorOf(req), id, body);
  }

  @Post('incidents/:id/resolutions')
  @HttpCode(200)
  async resolveIncident(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: ResolveIncidentInput
  ) {
    return this.operations.resolveIncident(actorOf(req), id, body);
  }

  @Post('incidents/:id/closures')
  @HttpCode(200)
  async closeIncident(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: CloseIncidentInput
  ) {
    return this.operations.closeIncident(actorOf(req), id, body);
  }

  @Get('backup-evidence')
  async listEvidence(
    @Req() req: AuthenticatedRequest,
    @Query('operation') operation?: string,
    @Query('status') status?: string,
    @Query('limit') limit?: string
  ) {
    const items = await this.operations.listBackupEvidence(actorOf(req), {
      ...(operation ? { operation } : {}),
      ...(status ? { status } : {}),
      limit: parseLimit(limit, req),
    });
    return { items };
  }

  @Post('backup-evidence')
  @HttpCode(201)
  async recordEvidence(@Req() req: AuthenticatedRequest, @Body() body: RecordBackupEvidenceInput) {
    return this.operations.recordBackupEvidence(actorOf(req), body);
  }
}
