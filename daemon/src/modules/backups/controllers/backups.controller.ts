import {
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { BACKUPS_KEPT } from '@backup-manager/shared';
import { ApiDatabaseNotFoundResponse } from '@databases';
import { ApiRunningResponse } from '@backups/decorators/api-responses.decorator';
import { BackupDto } from '@backups/dto/backup.dto';
import { BackupsService } from '@backups/services/backups.service';

@ApiTags('backups')
@ApiParam({ name: 'id', format: 'uuid' })
@ApiDatabaseNotFoundResponse()
@Controller('databases/:id')
export class BackupsController {
  constructor(private readonly backups: BackupsService) {}

  @Get('backups')
  @ApiOperation({ summary: 'List the backups of a database, newest first' })
  @ApiOkResponse({ type: BackupDto, isArray: true })
  findAll(@Param('id', ParseUUIDPipe) id: string): Promise<BackupDto[]> {
    return this.backups.findAll(id);
  }

  @Post('backups')
  @ApiOperation({
    summary: 'Start a backup in each format of the database',
    description: `Answers before it ends. The last ${BACKUPS_KEPT} of each format are kept.`,
  })
  @ApiCreatedResponse({ type: BackupDto, isArray: true })
  @ApiRunningResponse()
  start(@Param('id', ParseUUIDPipe) id: string): Promise<BackupDto[]> {
    return this.backups.start(id);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a database, and its backup files if asked' })
  @ApiQuery({ name: 'deleteBackups', type: Boolean, required: false })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiRunningResponse()
  removeDatabase(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('deleteBackups', new DefaultValuePipe(false), ParseBoolPipe)
    deleteBackups: boolean,
  ): Promise<void> {
    return this.backups.removeDatabase(id, deleteBackups);
  }
}
