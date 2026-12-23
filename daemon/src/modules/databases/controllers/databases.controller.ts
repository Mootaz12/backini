import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';
import { ConnectionTestDto } from '@connections';
import { ApiConnectionFailedResponse } from '@databases/decorators/api-responses.decorator';
import { CreateDatabaseDto } from '@databases/dto/create-database.dto';
import { DatabaseDto } from '@databases/dto/database.dto';
import {
  TestConnectionDto,
  TestSavedConnectionDto,
} from '@databases/dto/test-connection.dto';
import { UpdateDatabaseDto } from '@databases/dto/update-database.dto';
import { DatabasesService } from '@databases/services/databases.service';

@ApiTags('databases')
@Controller('databases')
export class DatabasesController {
  constructor(private readonly databases: DatabasesService) {}

  @Get()
  @ApiOperation({ summary: 'List databases, newest first' })
  @ApiOkResponse({ type: DatabaseDto, isArray: true })
  findAll(): Promise<DatabaseDto[]> {
    return this.databases.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a database by id' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: DatabaseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Database not found (E0101).',
  })
  findById(@Param('id', ParseUUIDPipe) id: string): Promise<DatabaseDto> {
    return this.databases.findById(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a database, once it accepts the login' })
  @ApiCreatedResponse({ type: DatabaseDto })
  @ApiConnectionFailedResponse()
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Name already taken (E0102).',
  })
  create(@Body() dto: CreateDatabaseDto): Promise<DatabaseDto> {
    return this.databases.create(dto);
  }

  @Post('test-connection')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test a connection without saving it' })
  @ApiOkResponse({ type: ConnectionTestDto })
  @ApiConnectionFailedResponse()
  testConnection(@Body() dto: TestConnectionDto): Promise<ConnectionTestDto> {
    return this.databases.testConnection(dto);
  }

  @Post(':id/test-connection')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test a saved database, with changes that are not saved',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ConnectionTestDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Database not found (E0101).',
  })
  @ApiConnectionFailedResponse()
  testSavedConnection(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: TestSavedConnectionDto,
  ): Promise<ConnectionTestDto> {
    return this.databases.testSavedConnection(id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a database' })
  @ApiConnectionFailedResponse()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: DatabaseDto })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Database not found (E0101).',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Name already taken (E0102).',
  })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDatabaseDto,
  ): Promise<DatabaseDto> {
    return this.databases.update(id, dto);
  }
}
