import { randomUUID } from 'node:crypto';
import {
  createReadStream,
  createWriteStream,
  existsSync,
  renameSync,
} from 'node:fs';
import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import { join, parse } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Inject, Injectable } from '@nestjs/common';
import { storageConfig, type StorageConfig } from '@daemon-config';
import {
  FILE_MODE,
  FOLDER_MODE,
  UNFINISHED,
} from '@storage/constants/storage.constants';
import { BackupStorage, type StoredFile } from '@storage/types/backup-storage';

/** A folder of this computer. */
@Injectable()
export class LocalStorage extends BackupStorage {
  constructor(
    @Inject(storageConfig.KEY) private readonly config: StorageConfig,
  ) {
    super();
  }

  async save(
    name: string,
    content: AsyncIterable<Buffer>,
  ): Promise<StoredFile> {
    await this.createFolder();
    const unfinished = join(
      this.config.folder,
      `.${randomUUID()}${UNFINISHED}`,
    );
    try {
      await pipeline(
        content,
        createWriteStream(unfinished, { mode: FILE_MODE, flush: true }),
      );
      const { size } = await stat(unfinished);
      return { location: this.moveTo(name, unfinished), sizeBytes: size };
    } catch (error) {
      await rm(unfinished, { force: true });
      throw error;
    }
  }

  open(location: string): Readable {
    return createReadStream(location);
  }

  delete(location: string): Promise<void> {
    return rm(location, { force: true });
  }

  async deleteUnfinished(): Promise<void> {
    await this.createFolder();
    const files = await readdir(this.config.folder);
    await Promise.all(
      files
        .filter((file) => file.startsWith('.') && file.endsWith(UNFINISHED))
        .map((file) => this.delete(join(this.config.folder, file))),
    );
  }

  private async createFolder(): Promise<void> {
    await mkdir(this.config.folder, { recursive: true, mode: FOLDER_MODE });
  }

  /** Without waiting, so that nothing takes the name in between. */
  private moveTo(fileName: string, unfinished: string): string {
    const { name, ext } = parse(fileName);
    let path = join(this.config.folder, fileName);
    for (let copy = 2; existsSync(path); copy++) {
      path = join(this.config.folder, `${name}_${copy}${ext}`);
    }
    renameSync(unfinished, path);
    return path;
  }
}
