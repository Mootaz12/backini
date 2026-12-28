import { createHash, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { DUMP_MAX_SILENCE_MS, ERRORS } from '@backini/shared';
import { AppDataSource } from '@daemon-config';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import {
  DUMP_CONTAINER_PREFIX,
  END_MARK,
  IMAGE_DOWNLOAD_TIMEOUT_MS,
  LOGIN_FILE,
  NOBODY,
} from '@connections/constants/tools.constants';
import { readTool } from '@connections/connectors/tool.process';
import { withoutEndMark } from '@connections/helpers/end-mark.helper';
import type { ImageTool } from '@connections/types/tool.types';
import { ImagesService, PodmanService } from '@containers';

/** Runs backup tools in the official images of their servers. */
@Injectable()
export class ImageToolsService implements OnModuleInit {
  /** Of this daemon: another one can use the same Podman. */
  private readonly prefix =
    DUMP_CONTAINER_PREFIX +
    createHash('sha256')
      .update(resolve(String(AppDataSource.options.database)))
      .digest('hex')
      .slice(0, 8);

  private cleaning: Promise<void> = Promise.resolve();

  constructor(
    private readonly images: ImagesService,
    private readonly podman: PodmanService,
  ) {}

  onModuleInit(): void {
    this.cleaning = this.removeOld();
  }

  /** Gives the image; throws BackupFailedException without one. */
  async provide(images: string[], signal?: AbortSignal): Promise<string> {
    try {
      return await this.images.get(
        images,
        signal ?? AbortSignal.timeout(IMAGE_DOWNLOAD_TIMEOUT_MS),
      );
    } catch (error) {
      signal?.throwIfAborted();
      throw new BackupFailedException(
        ERRORS.Backup.TOOL_MISSING,
        (error as Error).message,
      );
    }
  }

  async *run(
    { images, login, script, args, noise }: ImageTool,
    signal: AbortSignal,
    maxSilenceMs = DUMP_MAX_SILENCE_MS,
  ): AsyncGenerator<Buffer> {
    await this.cleaning;
    const image = await this.provide(images, signal);
    const name = `${this.prefix}-${randomUUID()}`;
    const command = [
      'set -e; umask 077',
      `LOGIN=${LOGIN_FILE}; cat >"$LOGIN"`,
      script,
      `printf '${END_MARK.replaceAll('\n', '\\n')}'`,
    ].join('\n');
    try {
      yield* withoutEndMark(
        readTool({
          ...this.podman.toolCommand(name, image, NOBODY, [
            '-c',
            command,
            'sh',
            ...args,
          ]),
          input: login,
          signal,
          maxSilenceMs,
          toException: (messages, startError) =>
            new BackupFailedException(
              ERRORS.Backup.TOOL_FAILED,
              messages.replace(noise, '').trim() || startError?.message,
            ),
        }),
      );
    } finally {
      // Killing `podman` alone leaves the container running.
      await this.podman.remove(name).catch(() => undefined);
    }
  }

  /** What a daemon that was killed left running. */
  private async removeOld(): Promise<void> {
    try {
      const names = await this.podman.findContainersNamed(this.prefix);
      await Promise.all(names.map((name) => this.podman.remove(name)));
    } catch {
      // Without Podman there is none.
    }
  }
}
