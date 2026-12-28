import { ERRORS } from '@backini/shared';
import { BackupFailedException } from '@daemon-exceptions/backup.exception';
import { END_MARK } from '@connections/constants/tools.constants';

const MARK = Buffer.from(END_MARK);

/** Without the mark; fails when it is not at the end. */
export async function* withoutEndMark(
  content: AsyncIterable<Buffer>,
): AsyncGenerator<Buffer> {
  let last: Buffer = Buffer.alloc(0);
  for await (const chunk of content) {
    const all = last.length ? Buffer.concat([last, chunk]) : chunk;
    const end = Math.max(0, all.length - MARK.length);
    if (end) yield all.subarray(0, end);
    last = Buffer.from(all.subarray(end));
  }
  if (!last.equals(MARK)) {
    throw new BackupFailedException(
      ERRORS.Backup.TOOL_FAILED,
      'The end of the backup is missing',
    );
  }
}
