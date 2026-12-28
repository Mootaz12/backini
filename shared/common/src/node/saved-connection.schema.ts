import { z } from 'zod';

export const SavedConnectionSchema = z.object({
  url: z.url({ protocol: /^https$/ }),
  /** Of the daemon. */
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  /** The client's own, as each client chose to protect it. */
  identity: z.string().optional(),
});
