import { ApiProperty } from '@nestjs/swagger';
import { TestImageStatus } from '@backup-manager/shared';
import type { LocalImage } from '@restore-tests';

export class TestImageDto {
  @ApiProperty({ example: 'postgres:17.12' })
  name: string;

  @ApiProperty()
  sizeBytes: number;

  @ApiProperty({ enum: TestImageStatus })
  status: TestImageStatus;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'Null when the daemon did not download it.',
  })
  downloadedAt: Date | null;

  @ApiProperty({
    type: [String],
    description: 'Those whose last test used it.',
  })
  databases: string[];

  @ApiProperty({ type: [String], description: 'Those made from it.' })
  containers: string[];

  constructor(image: LocalImage, databases: string[], status: TestImageStatus) {
    this.name = image.name;
    this.sizeBytes = image.sizeBytes;
    this.status = status;
    this.downloadedAt = image.downloadedAt;
    this.databases = databases;
    this.containers = image.containers;
  }
}
