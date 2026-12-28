import { z } from 'zod';

export const IdentitySchema = z.object({ key: z.string(), cert: z.string() });
