import { Readable } from 'node:stream';
import { Injectable, Logger } from '@nestjs/common';
import { ERRORS, RestoreTestStatus } from '@backini/shared';
import { ConnectionsService, type LocalRestore } from '@connections';
import { ImagesService, PodmanService, type TestServer } from '@containers';
import {
  CONTAINER_LOST,
  CONTAINER_PREFIX,
  MAX_NOTE_LENGTH,
  TEST_TIMEOUT_MS,
} from '@restore-tests/constants/restore-tests.constants';
import type {
  RestoreAttempt,
  RestoreTest,
  RestoreTestResult,
} from '@restore-tests/types/restore-test.types';

/** Restores backups in throwaway servers of the same version. */
@Injectable()
export class RestoreTestsService {
  private readonly logger = new Logger(RestoreTestsService.name);

  /** A server at a time, to leave the computer usable. */
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly connections: ConnectionsService,
    private readonly podman: PodmanService,
    private readonly images: ImagesService,
  ) {}

  /** Never throws. */
  run(test: RestoreTest, signal: AbortSignal): Promise<RestoreTestResult> {
    const result = this.last.then(() => this.restore(test, signal));
    this.last = result;
    return result;
  }

  /** Backups whose test server is still there; none without Podman. */
  async findServers(): Promise<string[]> {
    try {
      const names = await this.podman.findContainersNamed(CONTAINER_PREFIX);
      return names.map((name) => name.slice(CONTAINER_PREFIX.length));
    } catch {
      return [];
    }
  }

  async removeServer(backupId: string): Promise<void> {
    await this.podman
      .remove(CONTAINER_PREFIX + backupId)
      .catch((error: Error) =>
        this.logger.warn(`Test server not removed: ${error.message}`),
      );
  }

  private async restore(
    test: RestoreTest,
    stopping: AbortSignal,
  ): Promise<RestoreTestResult> {
    const { TEST_INTERRUPTED, TEST_TOO_LONG } = ERRORS.Backup;
    const timeout = AbortSignal.timeout(TEST_TIMEOUT_MS);
    const signal = AbortSignal.any([stopping, timeout]);
    try {
      signal.throwIfAborted();
      const means = await this.connections.describeRestore(test.target);
      const attempt =
        'images' in means
          ? await this.restoreInClosest(test, means, signal)
          : await this.restoreLocally(test, means, signal);
      const { images, place, error } = attempt;
      return {
        restoreTest: this.toStatus(attempt, means),
        restoreTestNote: error === null ? place : this.shorten(error),
        restoreTestImages: images.length ? images : null,
      };
    } catch (error) {
      const reason = stopping.aborted ? TEST_INTERRUPTED : TEST_TOO_LONG;
      return {
        restoreTest: RestoreTestStatus.Skipped,
        restoreTestNote: signal.aborted
          ? reason.langs.en
          : this.shorten(this.toMessage(error)),
        restoreTestImages: null,
      };
    }
  }

  private toStatus(
    { isReady, error }: RestoreAttempt,
    { notComparable }: TestServer | LocalRestore,
  ): RestoreTestStatus {
    if (error === null) return RestoreTestStatus.Passed;
    const isOurFault =
      !isReady || notComparable.test(error) || CONTAINER_LOST.test(error);
    return isOurFault ? RestoreTestStatus.Skipped : RestoreTestStatus.Failed;
  }

  /** By the daemon itself; throws on `signal`. */
  private async restoreLocally(
    { format, open }: RestoreTest,
    { restore }: LocalRestore,
    signal: AbortSignal,
  ): Promise<RestoreAttempt> {
    const attempt = { images: [], isReady: true };
    try {
      const place = await restore(format, open(), signal);
      return { ...attempt, place, error: null };
    } catch (error) {
      signal.throwIfAborted();
      return { ...attempt, place: '', error: this.toMessage(error) };
    }
  }

  /** In the full image only if the backup needs it. */
  private async restoreInClosest(
    test: RestoreTest,
    server: TestServer,
    signal: AbortSignal,
  ): Promise<RestoreAttempt> {
    const { images, fullImages, fullImageNeeded } = server;
    const isFull = (image: string) => fullImages.includes(image);
    if (!test.lastImage || !isFull(test.lastImage)) {
      const attempt = await this.restoreIn(images, test, server, signal);
      const isEnough = !attempt.error || !fullImageNeeded.test(attempt.error);
      const [image] = attempt.images;
      if (isEnough || isFull(image)) return attempt;
      const last = await this.restoreIn(fullImages, test, server, signal);
      return { ...last, images: [image, ...last.images] };
    }
    return this.restoreIn(fullImages, test, server, signal);
  }

  /** Throws when there is no image, or on `signal`. */
  private async restoreIn(
    images: string[],
    { backupId, format, open }: RestoreTest,
    server: TestServer,
    signal: AbortSignal,
  ): Promise<RestoreAttempt> {
    const name = CONTAINER_PREFIX + backupId;
    const { command, input } = server.prepare;
    const image = await this.images.get(images, signal);
    let isReady = false;
    try {
      await this.podman.start(name, image, server, signal);
      await this.podman.execute(
        name,
        server.user,
        command,
        signal,
        Readable.from([input]),
      );
      isReady = true;
      await this.podman.execute(
        name,
        server.user,
        server.restore[format],
        signal,
        open(),
      );
      return { images: [image], place: image, isReady, error: null };
    } catch (error) {
      signal.throwIfAborted();
      return {
        images: [image],
        place: image,
        isReady,
        error: this.toMessage(error),
      };
    } finally {
      await this.removeServer(backupId);
    }
  }

  private toMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  /** pg_restore says why first, other tools last. */
  private shorten(message: string): string {
    if (message.length <= MAX_NOTE_LENGTH) return message;
    const half = MAX_NOTE_LENGTH / 2;
    return `${message.slice(0, half)}\n…\n${message.slice(-half)}`;
  }
}
