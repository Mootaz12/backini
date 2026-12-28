import type { z } from 'zod';
import type { Identity } from './identity.types';
import type { SavedConnectionSchema } from './saved-connection.schema';

export type SavedConnection = z.infer<typeof SavedConnectionSchema>;

/** A daemon that knows this client. */
export interface JoinedDaemon {
  url: string;
  fingerprint: string;
  identity: Identity;
}
