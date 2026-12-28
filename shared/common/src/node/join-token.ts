import { randomBytes } from 'node:crypto';
import { FINGERPRINT_BYTES, SECRET_BYTES } from './join-token.constants';
import type { JoinToken } from './join-token.types';

export const createJoinSecret = (): string =>
  randomBytes(SECRET_BYTES).toString('base64url');

export const formatJoinToken = ({ fingerprint, secret }: JoinToken): string =>
  Buffer.concat([
    Buffer.from(fingerprint, 'hex'),
    Buffer.from(secret, 'base64url'),
  ]).toString('base64url');

export function parseJoinToken(token: string): JoinToken | undefined {
  const bytes = Buffer.from(token.trim(), 'base64url');
  if (bytes.length !== FINGERPRINT_BYTES + SECRET_BYTES) return undefined;
  return {
    fingerprint: bytes.subarray(0, FINGERPRINT_BYTES).toString('hex'),
    secret: bytes.subarray(FINGERPRINT_BYTES).toString('base64url'),
  };
}
