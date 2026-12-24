import { randomUUID } from 'node:crypto';
import {
  createReadStream,
  createWriteStream,
  existsSync,
  renameSync,
} from 'node:fs';
import { access, constants, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { dirname, isAbsolute, join, parse } from 'node:path';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Inject, Injectable } from '@nestjs/common';
import { ERRORS } from '@backup-manager/shared';
import { storageConfig, type StorageConfig } from '@daemon-config';
import { BackupFolderException } from '@daemon-exceptions/backup.exception';
import {
  FILE_MODE,
  FOLDER_MODE,
  UNFINISHED,
  UNFINISHED_NAME,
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

  get defaultFolder(): string {
    return this.config.folder;
  }

  async checkFolder(folder: string): Promise<void> {
    if (!isAbsolute(folder)) {
      throw new BackupFolderException(
        ERRORS.Backup.FOLDER_PATH_INCOMPLETE,
        folder,
      );
    }
    try {
      // Only a folder has something behind its "/".
      await access(join(folder, '/'), constants.W_OK | constants.X_OK);
    } catch {
      throw new BackupFolderException(ERRORS.Backup.FOLDER_UNAVAILABLE, folder);
    }
  }

  async save(
    name: string,
    content: AsyncIterable<Buffer>,
    chosenFolder: string | null,
  ): Promise<StoredFile> {
    const folder = await this.openFolder(chosenFolder);
    const unfinished = join(folder, `.${randomUUID()}${UNFINISHED}`);
    try {
      await pipeline(
        content,
        createWriteStream(unfinished, { mode: FILE_MODE, flush: true }),
      );
      const { size } = await stat(unfinished);
      return {
        location: this.moveTo(folder, name, unfinished),
        sizeBytes: size,
      };
    } catch (error) {
      await rm(unfinished, { force: true });
      throw error;
    }
  }

  open(location: string): Readable {
    return createReadStream(location);
  }

  async remove(location: string): Promise<void> {
    const folder = dirname(location);
    // Its disk may be unplugged, with the file still on it.
    if (!existsSync(folder)) {
      throw new BackupFolderException(ERRORS.Backup.FOLDER_UNAVAILABLE, folder);
    }
    await rm(location, { force: true });
  }

  async removeUnfinished(chosenFolder: string | null): Promise<void> {
    const folder = await this.openFolder(chosenFolder);
    const files = await readdir(folder);
    await Promise.all(
      files
        .filter((file) => UNFINISHED_NAME.test(file))
        .map((file) => this.remove(join(folder, file))),
    );
  }

  /** Never creates a chosen one: its disk may be unplugged. */
  private async openFolder(chosenFolder: string | null): Promise<string> {
    if (chosenFolder) {
      await this.checkFolder(chosenFolder);
      return chosenFolder;
    }
    const { folder } = this.config;
    await mkdir(folder, { recursive: true, mode: FOLDER_MODE });
    return folder;
  }

  /** Without waiting, so that nothing takes the name in between. */
  private moveTo(folder: string, fileName: string, unfinished: string): string {
    const { name, ext } = parse(fileName);
    let path = join(folder, fileName);
    for (let copy = 2; existsSync(path); copy++) {
      path = join(folder, `${name}_${copy}${ext}`);
    }
    try {
      renameSync(unfinished, path);
    } catch (error) {
      const { code } = error as NodeJS.ErrnoException;
      if (code !== 'EINVAL' || !fileName.includes(':')) throw error;
      // The disks of Windows, like most USB keys, refuse it.
      return this.moveTo(folder, fileName.replaceAll(':', '-'), unfinished);
    }
    return path;
  }
}
