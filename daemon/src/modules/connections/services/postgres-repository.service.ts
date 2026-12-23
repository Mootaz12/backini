import { execFile } from 'node:child_process';
import { existsSync, globSync } from 'node:fs';
import {
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseEnv, promisify } from 'node:util';
import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import { TOOL_DOWNLOAD_TIMEOUT_MS } from '@backup-manager/shared';
import { POSTGRES_REPOSITORY_KEY } from '@connections/constants/postgres-repository.key';
import {
  CLIENT_PACKAGE,
  LIBRARY_FILES,
  LIBRARY_PACKAGE,
  MISSING_LIBRARY,
  NEWER_MAJORS_TRIED,
  PARTIAL_DOWNLOAD,
  PG_DUMP_FILES,
  POSTGRES_REPOSITORY,
} from '@connections/constants/postgres-tools.constants';

const execute = promisify(execFile);

/** PostgreSQL's signed packages, unpacked without admin rights. */
@Injectable()
export class PostgresRepository {
  /** Puts pg_dump `major`, or the closest newer, in `root`; says which. */
  async download(
    major: number,
    root: string,
    stop: AbortSignal,
  ): Promise<number> {
    const work = join(root, PARTIAL_DOWNLOAD);
    const signal = AbortSignal.any([
      stop,
      AbortSignal.timeout(TOOL_DOWNLOAD_TIMEOUT_MS),
    ]);
    try {
      await rm(work, { recursive: true, force: true });
      const options = await this.configure(work);
      await this.run('apt-get', [...options, 'update'], signal);
      const found = await this.findClosest(major, options, signal);
      const files = await this.fetch(found, options, work, signal);
      await this.check(files, signal);
      const folder = join(root, String(found));
      // The packages have the date they were built.
      const now = dayjs().toDate();
      await utimes(files, now, now);
      // Swapped at once: a backup may be about to use it.
      if (existsSync(folder)) await rename(folder, join(work, 'replaced'));
      await rename(files, folder);
      return found;
    } finally {
      await rm(work, { recursive: true, force: true });
    }
  }

  /** Makes apt use only `work` and this repository. */
  private async configure(work: string): Promise<string[]> {
    for (const folder of ['lists/partial', 'archives/partial', 'packages']) {
      await mkdir(join(work, folder), { recursive: true });
    }
    const sources = join(work, 'postgresql.sources');
    const status = join(work, 'status');
    await writeFile(status, '');
    await writeFile(sources, await this.toSources());
    return [
      `Dir::Etc::SourceList=${sources}`,
      'Dir::Etc::SourceParts=/dev/null',
      'Dir::Etc::Preferences=/dev/null',
      'Dir::Etc::PreferencesParts=/dev/null',
      `Dir::State=${work}`,
      `Dir::State::status=${status}`,
      `Dir::Cache=${work}`,
      'Acquire::Languages=none',
      'Acquire::Retries=1',
      'Acquire::https::Timeout=15',
      'APT::Update::Error-Mode=any',
      'APT::Sandbox::User=root',
    ].flatMap((option) => ['-o', option]);
  }

  private async toSources(): Promise<string> {
    const system = parseEnv(await readFile('/etc/os-release', 'utf8'));
    // Ubuntu's, on the systems made from it.
    const codename = system.UBUNTU_CODENAME ?? system.VERSION_CODENAME;
    const key = POSTGRES_REPOSITORY_KEY.trim()
      .split('\n')
      .map((line) => ` ${line || '.'}`);
    return [
      'Types: deb',
      `URIs: ${POSTGRES_REPOSITORY}`,
      `Suites: ${codename}-pgdg`,
      'Components: main',
      'Signed-By:',
      ...key,
      '',
    ].join('\n');
  }

  private async findClosest(
    major: number,
    options: string[],
    signal: AbortSignal,
  ): Promise<number> {
    const packages = Array.from(
      { length: NEWER_MAJORS_TRIED + 1 },
      (_, index) => `${CLIENT_PACKAGE}${major + index}`,
    );
    const list = await this.run(
      'apt-cache',
      [...options, 'madison', ...packages],
      signal,
    );
    const found = packages.find((name) => list.includes(`${name} |`));
    if (!found) throw new Error(`not in ${POSTGRES_REPOSITORY}`);
    return Number(found.slice(CLIENT_PACKAGE.length));
  }

  private async fetch(
    major: number,
    options: string[],
    work: string,
    signal: AbortSignal,
  ): Promise<string> {
    const packages = join(work, 'packages');
    const files = join(work, 'files');
    await this.run(
      'apt-get',
      [...options, 'download', `${CLIENT_PACKAGE}${major}`, LIBRARY_PACKAGE],
      signal,
      packages,
    );
    for (const name of await readdir(packages)) {
      const file = join(packages, name);
      await this.run('dpkg-deb', ['--extract', file, files], signal);
    }
    return files;
  }

  /** Fails when the computer lacks a library it needs. */
  private async check(files: string, signal: AbortSignal): Promise<void> {
    const [path] = globSync(PG_DUMP_FILES, { cwd: files });
    const [library] = globSync(LIBRARY_FILES, { cwd: files });
    await execute(join(files, path), ['--version'], {
      signal,
      env: { LD_LIBRARY_PATH: join(files, dirname(library)) },
    }).catch((error: Error & { stderr?: string }) => {
      const [, missing] = MISSING_LIBRARY.exec(error.stderr ?? '') ?? [];
      throw new Error(
        missing ? `this computer lacks ${missing}` : error.message,
        { cause: error },
      );
    });
  }

  private async run(
    command: string,
    args: string[],
    signal: AbortSignal,
    cwd?: string,
  ): Promise<string> {
    try {
      const { stdout } = await execute(command, args, {
        signal,
        cwd,
        env: { ...process.env, LC_ALL: 'C' },
      });
      return stdout;
    } catch (error) {
      if (signal.aborted) {
        throw new Error('the download took too long', { cause: error });
      }
      const { code, stderr = '' } = error as { code?: string; stderr?: string };
      if (code === 'ENOENT') {
        throw new Error(`${command} is missing: only for Debian and Ubuntu`, {
          cause: error,
        });
      }
      const [, reason] = /^[EW]: (.+)$/m.exec(stderr) ?? [];
      throw new Error(reason ?? `${command} failed`, { cause: error });
    }
  }
}
