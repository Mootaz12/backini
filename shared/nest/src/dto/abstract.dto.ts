import { ApiProperty } from '@nestjs/swagger';

/** Fields every response has, filled from the entity's base columns. */
export abstract class AbstractDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  constructor(entity: { id: string; createdAt: Date; updatedAt: Date }) {
    this.id = entity.id;
    this.createdAt = entity.createdAt;
    this.updatedAt = entity.updatedAt;
  }
}
