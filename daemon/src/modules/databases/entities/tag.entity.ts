import { Column, Entity, Index } from 'typeorm';
import { UseDto } from '@backup-manager/nest-shared';
import { BaseEntity, TAG_NAME_INDEX } from '@database';
import { TagDto } from '@databases/dto/tag.dto';

/** What the user sorts the databases by: "local", "prod"… */
@Entity('tags')
@Index(TAG_NAME_INDEX, ['name'], { unique: true })
@UseDto(TagDto)
export class Tag extends BaseEntity<TagDto> {
  @Column({ type: 'varchar' })
  name: string;

  /** #rrggbb */
  @Column({ type: 'varchar' })
  color: string;
}
