import { Column, Entity, Index } from 'typeorm';
import { UseDto } from '@backup-manager/nest-shared';
import {
  BaseEntity,
  CLIENT_FINGERPRINT_INDEX,
  CLIENT_NAME_INDEX,
} from '@database';
import { ClientDto } from '@clients/dto/client.dto';

/** An app or a CLI that joined, known by its key. */
@Entity('clients')
@Index(CLIENT_NAME_INDEX, ['name'], { unique: true })
@Index(CLIENT_FINGERPRINT_INDEX, ['fingerprint'], { unique: true })
@UseDto(ClientDto)
export class Client extends BaseEntity<ClientDto> {
  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'varchar' })
  fingerprint: string;

  @Column({ type: 'boolean' })
  isAdmin: boolean;

  @Column({ type: 'datetime' })
  lastUsedAt: Date;
}
