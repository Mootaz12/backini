import { z } from 'zod';
import { DOWNLOADS_URL } from './updates.constants';

/** What is read of a GitHub release. */
export const ReleaseSchema = z.object({
  tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/),
  assets: z.array(
    z.object({
      name: z.string(),
      browser_download_url: z.string().startsWith(DOWNLOADS_URL),
      digest: z.string().regex(/^sha256:[0-9a-f]{64}$/),
    }),
  ),
});
