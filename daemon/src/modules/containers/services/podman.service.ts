import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { Injectable } from '@nestjs/common';
import { PODMAN_TIMEOUT_MS, ERRORS } from '@backini/shared';
import { PodmanUnavailableException } from '@daemon-exceptions/backup.exception';
import {
  IMAGE_REGISTRY,
  KILLED,
  MAX_MESSAGE_LENGTH,
  PODMAN,
  READY_CHECK_MS,
  READY_TIMEOUT_MS,
  REMOVE_TIMEOUT_MS,
  SECURITY_OPTIONS,
  SHARED_MEMORY,
  STOPPED_READING,
  TOOL_SECURITY_OPTIONS,
} from '@containers/constants/podman.constants';
import type {
  PodmanCommand,
  PodmanImage,
  PulledImage,
} from '@containers/types/podman.types';
import type { TestServer } from '@containers/types/test-server.types';

/** Throwaway containers, through the `podman` command. */
@Injectable()
export class PodmanService {
  /** Gets the first image there is. */
  async pull(names: string[], signal: AbortSignal): Promise<PulledImage> {
    let reason: unknown;
    for (const name of names) {
      const image = IMAGE_REGISTRY + name;
      try {
        await this.run(['image', 'inspect', image], signal);
        return { name, isDownloaded: false };
      } catch {
        signal.throwIfAborted();
      }
      try {
        await this.run(['pull', '--quiet', image], signal);
        return { name, isDownloaded: true };
      } catch (error) {
        signal.throwIfAborted();
        reason ??= error;
      }
    }
    if (!names.length) throw new Error('No image is known for this version');
    throw reason;
  }

  /** Resolves once it answers. */
  async start(
    name: string,
    image: string,
    { environment, user, entrypoint, args, isReady }: TestServer,
    signal: AbortSignal,
  ): Promise<void> {
    const variables = Object.entries(environment).flatMap(([key, value]) => [
      '--env',
      `${key}=${value}`,
    ]);
    const options = [
      ...['--name', name, '--pull=never', '--network=none'],
      ...SECURITY_OPTIONS,
      ...['--shm-size', SHARED_MEMORY],
      ...variables,
      ...(entrypoint ? ['--entrypoint', entrypoint] : []),
    ];
    await this.run(
      ['run', '-d', ...options, IMAGE_REGISTRY + image, ...args],
      signal,
    );
    const end = performance.now() + READY_TIMEOUT_MS;
    for (;;) {
      try {
        await this.execute(name, user, isReady, signal);
        return;
      } catch (error) {
        if (signal.aborted || performance.now() > end) throw error;
      }
      await wait(READY_CHECK_MS, undefined, { signal });
    }
  }

  /** Runs a command in a container; throws what it complains about. */
  async execute(
    name: string,
    user: string,
    command: string[],
    signal: AbortSignal,
    input?: Readable,
  ): Promise<void> {
    const options = ['-i', '--user', user];
    await this.run(['exec', ...options, name, ...command], signal, input);
  }

  /** A `sh` with the network of the computer, and no right on it. */
  toolCommand(
    name: string,
    image: string,
    user: string,
    args: string[],
  ): PodmanCommand {
    return {
      path: PODMAN,
      args: [
        ...['run', '--rm', '-i', '--name', name, '--pull=never'],
        ...['--network=host', '--log-driver=none', '--user', user],
        ...TOOL_SECURITY_OPTIONS,
        ...['--entrypoint', 'sh', IMAGE_REGISTRY + image, ...args],
      ],
      environment: process.env,
    };
  }

  /** Does nothing when it is already gone. */
  async remove(name: string): Promise<void> {
    const signal = AbortSignal.timeout(REMOVE_TIMEOUT_MS);
    await this.run(['rm', '--force', '--volumes', name], signal);
  }

  /** Of these repositories. */
  async findImages(repositories: string[]): Promise<PodmanImage[]> {
    const ids = await Promise.all(
      repositories.map((repository) =>
        this.list([
          ...['image', 'ls', '--quiet', '--no-trunc'],
          IMAGE_REGISTRY + repository,
        ]),
      ),
    );
    return this.inspect([...new Set(ids.flat())]);
  }

  async findImage(name: string): Promise<PodmanImage> {
    const [image] = await this.inspect([IMAGE_REGISTRY + name]);
    return image;
  }

  /** Names of those made from an image, also the stopped ones. */
  findContainers(imageId: string): Promise<string[]> {
    return this.listContainers(`ancestor=${imageId}`);
  }

  /** Names that start with this, also of the stopped ones. */
  findContainersNamed(prefix: string): Promise<string[]> {
    return this.listContainers(`name=^${prefix}`);
  }

  /** Docker Hub's official images keep their short names. */
  private async inspect(images: string[]): Promise<PodmanImage[]> {
    if (!images.length) return [];
    const answer = await this.ask(['image', 'inspect', ...images]);
    return (JSON.parse(answer) as PodmanImage[]).map((image) => ({
      ...image,
      RepoTags:
        image.RepoTags?.map((tag) => tag.replace(IMAGE_REGISTRY, '')) ?? null,
    }));
  }

  private listContainers(filter: string): Promise<string[]> {
    const format = ['--format', '{{.Names}}'];
    return this.list(['ps', '--all', '--filter', filter, ...format]);
  }

  private async list(args: string[]): Promise<string[]> {
    return (await this.ask(args)).split('\n').filter(Boolean);
  }

  /** For a quick answer; throws PodmanUnavailableException. */
  private async ask(args: string[]): Promise<string> {
    const signal = AbortSignal.timeout(PODMAN_TIMEOUT_MS);
    try {
      return await this.run(args, signal);
    } catch (error) {
      throw new PodmanUnavailableException(
        signal.aborted ? 'It takes too long' : (error as Error).message,
      );
    }
  }

  /** Gives what it prints; throws what it complains about. */
  private async run(
    args: string[],
    signal?: AbortSignal,
    input: Readable = Readable.from([]),
  ): Promise<string> {
    const child = spawn(PODMAN, args, {
      env: process.env,
      signal,
      killSignal: 'SIGKILL',
    });
    let failure: NodeJS.ErrnoException | undefined;
    let output = '';
    let messages = '';
    child.stdout.setEncoding('utf8').on('data', (text: string) => {
      output += text;
    });
    child.stderr.setEncoding('utf8').on('data', (text: string) => {
      messages = (messages + text).slice(-MAX_MESSAGE_LENGTH);
    });
    const ended = new Promise<number | null>((resolve) => {
      child.once('close', resolve);
      child.once('error', (error) => {
        failure = error;
        resolve(null);
      });
    });
    const fed = pipeline(input, child.stdin).catch(
      (error: NodeJS.ErrnoException) => {
        // It stopped reading: its own message says why.
        if (STOPPED_READING.includes(error.code ?? '')) return;
        failure ??= error;
        child.kill('SIGKILL');
      },
    );
    const exitCode = await ended;
    await fed;
    if (exitCode === 0 && !failure) return output;
    if (failure?.code === 'ENOENT' && failure.syscall?.startsWith('spawn')) {
      throw new Error(ERRORS.Backup.PODMAN_MISSING.langs.en);
    }
    const command = `${PODMAN} ${args[0]}`;
    const reasons = [
      messages.trim(),
      (exitCode ?? 0) >= KILLED && `${command} was killed (exit ${exitCode})`,
    ].filter(Boolean);
    throw failure ?? new Error(reasons.join('\n') || `${command} failed`);
  }
}
