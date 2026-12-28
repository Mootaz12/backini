import { Column, Entity } from 'typeorm';
import { BaseEntity } from '@database';

/** An image the daemon downloaded, at `createdAt`. */
@Entity('downloaded_images')
export class DownloadedImage extends BaseEntity {
  @Column({ type: 'varchar' })
  name: string;

  /** Another one under the same name is not ours. */
  @Column({ type: 'varchar' })
  imageId: string;
}
