import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BackupDto } from '@backups/dto/backup.dto';
import { FailedBackupsQueryDto } from '@backups/dto/failed-backups-query.dto';
import { BackupsService } from '@backups/services/backups.service';

@ApiTags('backups')
@Controller('backups/failed')
export class FailedBackupsController {
  constructor(private readonly backups: BackupsService) {}

  @Get()
  @ApiOperation({
    summary: 'List the failed backups of all databases, newest first',
  })
  @ApiOkResponse({ type: BackupDto, isArray: true })
  findFailed(@Query() query: FailedBackupsQueryDto): Promise<BackupDto[]> {
    return this.backups.findFailed(query);
  }
}
