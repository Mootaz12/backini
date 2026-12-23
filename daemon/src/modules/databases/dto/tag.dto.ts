import { ApiProperty } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { AbstractDto } from '@backup-manager/nest-shared';
import {
  CreateTagRequestSchema,
  UpdateTagRequestSchema,
} from '@backup-manager/shared/api';
import type { Tag } from '@databases/entities/tag.entity';

export class CreateTagDto extends createZodDto(CreateTagRequestSchema) {}

export class UpdateTagDto extends createZodDto(UpdateTagRequestSchema) {}

export class TagDto extends AbstractDto {
  @ApiProperty({ example: 'prod' })
  name: string;

  @ApiProperty({ example: '#ae2f28' })
  color: string;

  constructor(tag: Tag) {
    super(tag);
    this.name = tag.name;
    this.color = tag.color;
  }
}
