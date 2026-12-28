import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backini/nest-shared';
import {
  BackupToolDto,
  PrepareBackupToolDto,
} from '@connections/dto/backup-tool.dto';
import { ConnectionsService } from '@connections/services/connections.service';

@ApiTags('backup tools')
@Controller('backup-tools')
export class BackupToolsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get the tool that backs up a version of a server',
    description: 'Answers once it is ready, downloading it if it is missing.',
  })
  @ApiOkResponse({ type: BackupToolDto })
  @ApiUnprocessableEntityResponse({
    type: ErrorResponseDto,
    description: 'Not installed, and not downloaded (E0202).',
  })
  prepare(@Body() dto: PrepareBackupToolDto): Promise<BackupToolDto> {
    return this.connections.prepareTool(dto.engine, {
      name: dto.serverVersion ?? '',
      major: dto.serverMajor,
    });
  }
}
