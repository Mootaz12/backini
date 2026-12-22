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
  Post,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backup-manager/nest-shared';
import { CreateDatabaseDto } from '@databases/dto/create-database.dto';
import { DatabaseDto } from '@databases/dto/database.dto';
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
  @ApiOperation({ summary: 'Create a database' })
  @ApiCreatedResponse({ type: DatabaseDto })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Name already taken (E0102).',
  })
  create(@Body() dto: CreateDatabaseDto): Promise<DatabaseDto> {
    return this.databases.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a database' })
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

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a database' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Database not found (E0101).',
  })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.databases.remove(id);
  }
}
