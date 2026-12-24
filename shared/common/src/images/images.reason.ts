import type { TestImageResponse } from '../api';
import { TestImageStatus } from './test-image-status.enum';

/** Why it may be removed or not, in a sentence. */
export function describeImage({
  status,
  databases,
  containers,
}: TestImageResponse): string {
  switch (status) {
    case TestImageStatus.Safe:
      return 'Downloaded for restore tests, no longer needed.';
    case TestImageStatus.Needed:
      return `Tests the backups of ${databases.join(', ')}. If removed, it is downloaded again.`;
    case TestImageStatus.InUse:
      return `Container: ${containers.join(', ')}. Keep it.`;
    case TestImageStatus.NotOurs:
      return 'Backup Manager did not download it. Something else may need it.';
  }
}
