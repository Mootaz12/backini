import { z } from 'zod';
import { TestImageStatus } from '../../images/test-image-status.enum';

/** A Podman image on this computer that backups or their tests can use. */
export const TestImageResponseSchema = z.object({
  name: z.string().meta({ example: 'postgres:17.12' }),
  sizeBytes: z.int(),
  status: z.enum(TestImageStatus),
  /** Null when the daemon did not download it. */
  downloadedAt: z.iso.datetime().nullable(),
  /** Names of those whose last test used it. */
  databases: z.array(z.string()),
  containers: z.array(z.string()),
});
export type TestImageResponse = z.infer<typeof TestImageResponseSchema>;
