import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Put,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiDatabaseNotFoundResponse } from '@databases';
import { ApiScheduleNotFoundResponse } from '@schedules/decorators/api-responses.decorator';
import {
  PauseScheduleDto,
  SaveScheduleDto,
  ScheduleDto,
} from '@schedules/dto/schedule.dto';
import { SchedulesService } from '@schedules/services/schedules.service';

@ApiTags('schedules')
@Controller()
export class SchedulesController {
  constructor(private readonly schedules: SchedulesService) {}

  @Get('schedules')
  @ApiOperation({ summary: 'List the schedules, with their next run' })
  @ApiOkResponse({ type: ScheduleDto, isArray: true })
  findAll(): Promise<ScheduleDto[]> {
    return this.schedules.findAll();
  }

  @Put('databases/:id/schedule')
  @ApiOperation({
    summary: 'Set when a database is backed up',
    description: 'A paused schedule stays paused.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ScheduleDto })
  @ApiDatabaseNotFoundResponse()
  save(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveScheduleDto,
  ): Promise<ScheduleDto> {
    return this.schedules.save(id, dto);
  }

  @Patch('databases/:id/schedule')
  @ApiOperation({ summary: 'Pause or resume a schedule' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ScheduleDto })
  @ApiScheduleNotFoundResponse()
  pause(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PauseScheduleDto,
  ): Promise<ScheduleDto> {
    return this.schedules.pause(id, dto);
  }

  @Delete('databases/:id/schedule')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a schedule; its backups stay' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiScheduleNotFoundResponse()
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.schedules.remove(id);
  }
}
