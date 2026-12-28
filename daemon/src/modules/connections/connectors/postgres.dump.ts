import { type BackupFileFormat, DUMP_MAX_SILENCE_MS } from '@backini/shared';
import { readTool } from '@connections/connectors/tool.process';
import {
  PG_DUMP_ARGS,
  PG_DUMP_FORMATS,
} from '@connections/constants/postgres.constants';
import { toEnvironment } from '@connections/helpers/postgres-environment.helper';
import { toDumpException } from '@connections/helpers/postgres-error.helper';
import type { ConnectionTarget } from '@connections/types/connection.types';
import type { PostgresTool } from '@connections/types/postgres-tool.types';

/** What creates the database's content again. */
export async function* dumpPostgres(
  target: ConnectionTarget,
  format: BackupFileFormat,
  tool: PostgresTool,
  signal?: AbortSignal,
  maxSilenceMs = DUMP_MAX_SILENCE_MS,
): AsyncGenerator<Buffer> {
  const args = [...PG_DUMP_ARGS, `--format=${PG_DUMP_FORMATS[format]}`];
  yield* readTool({
    path: tool.path,
    args,
    environment: toEnvironment(target, tool),
    signal,
    maxSilenceMs,
    toException: toDumpException,
  });
}
