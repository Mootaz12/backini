import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';
import { HEALTH_CHECKS_PAGE_SIZE } from '@backup-manager/shared';
import { HealthCheckDto } from '@health-checks/dto/health-check.dto';
import { HealthChecksPageDto } from '@health-checks/dto/health-checks-page.dto';
import { HealthChecksQueryDto } from '@health-checks/dto/health-checks-query.dto';
import { HealthChecksService } from '@health-checks/services/health-checks.service';

@ApiTags('health checks')
@Controller()
export class HealthChecksController {
  constructor(private readonly healthChecks: HealthChecksService) {}

  @Get('health-checks')
  @ApiOperation({ summary: 'Get the last health check of each database' })
  @ApiOkResponse({ type: HealthCheckDto, isArray: true })
  findLatest(): Promise<HealthCheckDto[]> {
    return this.healthChecks.findLatest();
  }

  @Get('databases/:id/health-checks')
  @ApiOperation({
    summary: `List the health checks of a database, newest first, ${HEALTH_CHECKS_PAGE_SIZE} per page`,
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: HealthChecksPageDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Database not found (E0101).',
  })
  findPage(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: HealthChecksQueryDto,
  ): Promise<HealthChecksPageDto> {
    return this.healthChecks.findPage(id, query);
  }
}
