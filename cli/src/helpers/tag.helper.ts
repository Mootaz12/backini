import type { TagResponse } from '@backini/shared/api';
import { DaemonError, type DaemonClient } from '@backini/shared/client';

/** The CLI names tags; the daemon wants their id. */
export async function findTag(
  daemon: DaemonClient,
  name: string,
): Promise<TagResponse> {
  const tags = await daemon.listTags();
  const tag = tags.find((other) => other.name === name);
  if (tag) return tag;
  const names = tags.map((other) => other.name).join(', ') || 'none yet';
  throw new DaemonError(`No tag is named "${name}". Tags: ${names}`);
}
