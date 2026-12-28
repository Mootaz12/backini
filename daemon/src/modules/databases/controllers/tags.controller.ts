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
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '@backini/nest-shared';
import { ClientName } from '@clients';
import {
  ApiTagNameTakenResponse,
  ApiTagNotFoundResponse,
} from '@databases/decorators/api-responses.decorator';
import { CreateTagDto, TagDto, UpdateTagDto } from '@databases/dto/tag.dto';
import { TagsService } from '@databases/services/tags.service';

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsService) {}

  @Get()
  @ApiOperation({ summary: 'List the tags, oldest first' })
  @ApiOkResponse({ type: TagDto, isArray: true })
  findAll(): Promise<TagDto[]> {
    return this.tags.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a tag' })
  @ApiCreatedResponse({ type: TagDto })
  @ApiTagNameTakenResponse()
  create(
    @Body() dto: CreateTagDto,
    @ClientName() createdBy?: string,
  ): Promise<TagDto> {
    return this.tags.create(dto, createdBy);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Rename or recolor a tag',
    description: 'Existing backups keep their name.',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: TagDto })
  @ApiTagNotFoundResponse()
  @ApiTagNameTakenResponse()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTagDto,
  ): Promise<TagDto> {
    return this.tags.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a tag that no database uses' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse({ description: 'Removed.' })
  @ApiTagNotFoundResponse()
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'Still used by a database (E0303).',
  })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.tags.remove(id);
  }
}
