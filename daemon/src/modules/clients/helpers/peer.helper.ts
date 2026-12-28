import { createHash } from 'node:crypto';
import type { TLSSocket } from 'node:tls';
import type { Request } from 'express';
import { fingerprintOf } from '@backup-manager/shared/node';

/** TLS checked that the client has the key of this certificate. */
export function peerFingerprint({ socket }: Request): string | undefined {
  const certificate = (socket as TLSSocket).getPeerX509Certificate?.();
  return certificate && fingerprintOf(certificate);
}

/** A plain hash is enough: the secrets are random and long. */
export const hashSecret = (secret: string): string =>
  createHash('sha256').update(secret).digest('hex');
