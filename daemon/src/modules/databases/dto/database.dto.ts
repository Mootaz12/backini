import { ApiProperty, PickType } from '@nestjs/swagger';
import { AbstractDto } from '@backup-manager/nest-shared';
import { BackupFormat, DatabaseEngine, SslMode } from '@backup-manager/shared';
import { TagDto } from '@databases/dto/tag.dto';
import type { Tag } from '@databases/entities/tag.entity';
import type { DatabaseEntry } from '@databases/entities/database-entry.entity';

/** A database's tag, without its dates. */
export class DatabaseTagDto extends PickType(TagDto, ['id', 'name', 'color']) {
  constructor({ id, name, color }: Tag) {
    super();
    this.id = id;
    this.name = name;
    this.color = color;
  }
}

/** A database as the API returns it; never its password. */
export class DatabaseDto extends AbstractDto {
  @ApiProperty({ example: 'Shop production' })
  name: string;

  @ApiProperty({ type: DatabaseTagDto })
  tag: DatabaseTagDto;

  @ApiProperty({ enum: DatabaseEngine })
  engine: DatabaseEngine;

  @ApiProperty({ example: 'localhost' })
  host: string;

  @ApiProperty({ example: 5432 })
  port: number;

  @ApiProperty({ example: 'shop' })
  databaseName: string;

  @ApiProperty({ example: 'postgres' })
  username: string;

  @ApiProperty({ description: 'A password is stored.' })
  hasPassword: boolean;

  @ApiProperty({ enum: SslMode })
  sslMode: SslMode;

  @ApiProperty({ enum: BackupFormat })
  backupFormat: BackupFormat;

  @ApiProperty({ description: 'Each backup is restored to test it.' })
  testRestore: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: "Null for the daemon's own folder.",
  })
  backupFolder: string | null;

  constructor(entry: DatabaseEntry) {
    super(entry);
    this.name = entry.name;
    this.tag = new DatabaseTagDto(entry.tag);
    this.engine = entry.engine;
    this.host = entry.host;
    this.port = entry.port;
    this.databaseName = entry.databaseName;
    this.username = entry.username;
    this.hasPassword = Boolean(entry.password);
    this.sslMode = entry.sslMode;
    this.backupFormat = entry.backupFormat;
    this.testRestore = entry.testRestore;
    this.backupFolder = entry.backupFolder;
  }
}
