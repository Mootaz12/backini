import { z } from 'zod';
import { CLIENT_NAME_MAX_LENGTH } from '../../clients/clients.constants';

/** Body of POST /clients/tokens. */
export const CreateTokenRequestSchema = z.object({
  name: z.string().trim().min(1).max(CLIENT_NAME_MAX_LENGTH).meta({
    description: 'Unique; says who joins with the token.',
    example: 'My laptop',
  }),
  isAdmin: z
    .boolean()
    .default(false)
    .meta({ description: 'Whether it can manage the clients.' }),
});
export type CreateTokenRequest = z.infer<typeof CreateTokenRequestSchema>;

/** Answer of POST /clients/tokens. */
export const TokenResponseSchema = z.object({
  token: z.string(),
  expiresAt: z.iso.datetime(),
});
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

/** Body of POST /clients/join. */
export const JoinRequestSchema = z.object({
  secret: z.string().min(1).max(100).meta({ description: 'Of the token.' }),
});
export type JoinRequest = z.infer<typeof JoinRequestSchema>;

export const ClientResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  isAdmin: z.boolean(),
  /** SHA-256 of its public key. */
  fingerprint: z.string(),
  lastUsedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ClientResponse = z.infer<typeof ClientResponseSchema>;
