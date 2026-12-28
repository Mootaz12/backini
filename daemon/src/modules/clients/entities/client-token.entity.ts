import { Column, Entity, Index } from 'typeorm';
import { BaseEntity, CLIENT_TOKEN_INDEX } from '@database';

/** Lets one client join; removed once used. */
@Entity('client_tokens')
@Index(CLIENT_TOKEN_INDEX, ['secretHash'], { unique: true })
export class ClientToken extends BaseEntity {
  /** Of the client that will join. */
  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'boolean' })
  isAdmin: boolean;

  /** The client that made it, if known. */
  @Column({ type: 'varchar', nullable: true })
  createdBy: string | null;

  @Column({ type: 'varchar' })
  secretHash: string;

  @Column({ type: 'datetime' })
  expiresAt: Date;
}
