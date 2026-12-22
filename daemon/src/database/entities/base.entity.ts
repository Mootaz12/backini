import {
  CreateDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { AbstractDto } from '@backup-manager/nest-shared';

// SQLite's own default has no milliseconds.
const NOW = () => "STRFTIME('%Y-%m-%d %H:%M:%f', 'now')";

/** Columns every table has: a uuid id and creation/update timestamps. */
export abstract class BaseEntity<DTO extends AbstractDto = AbstractDto> {
  /** Set on the prototype by @UseDto. */
  declare private readonly dtoClass?: new (entity: this) => DTO;

  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({ type: 'datetime', default: NOW })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime', default: NOW })
  updatedAt: Date;

  toDto(): DTO {
    if (!this.dtoClass) {
      throw new Error(`Missing @UseDto on ${this.constructor.name}`);
    }
    return new this.dtoClass(this);
  }
}
