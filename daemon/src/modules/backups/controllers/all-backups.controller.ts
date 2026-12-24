import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BackupDto } from '@backups/dto/backup.dto';
import { DefaultFolderDto } from '@backups/dto/default-folder.dto';
import { BackupsQueryDto } from '@backups/dto/backups-query.dto';
import { BackupsService } from '@backups/services/backups.service';

@ApiTags('backups')
@Controller('backups')
export class AllBackupsController {
  constructor(private readonly backups: BackupsService) {}

  @Get()
  @ApiOperation({
    summary: 'List the backups of all databases, newest first',
  })
  @ApiOkResponse({ type: BackupDto, isArray: true })
  findOfAll(@Query() query: BackupsQueryDto): Promise<BackupDto[]> {
    return this.backups.findOfAll(query);
  }

  @Get('default-folder')
  @ApiOperation({ summary: 'Get the folder used when a database has none' })
  @ApiOkResponse({ type: DefaultFolderDto })
  getDefaultFolder(): DefaultFolderDto {
    return { folder: this.backups.defaultFolder };
  }
}
