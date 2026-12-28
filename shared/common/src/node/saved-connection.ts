import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname } from 'node:path';
import { SavedConnectionSchema } from './saved-connection.schema';
import type { SavedConnection } from './saved-connection.types';

/** A missing or damaged file counts as none. */
export function readConnection(path: string): SavedConnection | undefined {
  try {
    return SavedConnectionSchema.parse(JSON.parse(readFileSync(path, 'utf8')));
  } catch {
    return undefined;
  }
}

/** Readable by the current user only. */
export function saveConnection(
  path: string,
  connection: SavedConnection,
): void {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  // A new file: the mode of an existing one would stay.
  const draft = `${path}.new`;
  rmSync(draft, { force: true });
  writeFileSync(draft, JSON.stringify(connection), { mode: 0o600 });
  renameSync(draft, path);
}
