import { createHash, X509Certificate } from 'node:crypto';
import {
  linkSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname } from 'node:path';
import dayjs from 'dayjs';
import { generate } from 'selfsigned';
import { CERTIFICATE_YEARS } from './identity.constants';
import { IdentitySchema } from './identity.schemas';
import type { Identity } from './identity.types';

export async function createIdentity(): Promise<Identity> {
  const { private: key, cert } = await generate(
    [{ name: 'commonName', value: 'backini' }],
    {
      keyType: 'ec',
      curve: 'P-256',
      algorithm: 'sha256',
      notAfterDate: dayjs().add(CERTIFICATE_YEARS, 'year').toDate(),
    },
  );
  return { key, cert };
}

/** SHA-256 of the public key: it says whose it is, and is no secret. */
export const fingerprintOf = ({ publicKey }: X509Certificate): string =>
  createHash('sha256')
    .update(publicKey.export({ type: 'spki', format: 'der' }))
    .digest('hex');

export const identityFingerprint = ({ cert }: Identity): string =>
  fingerprintOf(new X509Certificate(cert));

export const parseIdentity = (text: string): Identity =>
  IdentitySchema.parse(JSON.parse(text));

/** Made once, then kept; readable by the current user only. */
export async function loadOrCreateIdentity(path: string): Promise<Identity> {
  const read = () => parseIdentity(readFileSync(path, 'utf8'));
  try {
    return read();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw new Error(`Invalid key in ${path}`, { cause: error });
    }
  }
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const draft = `${path}.${process.pid}`;
  writeFileSync(draft, JSON.stringify(await createIdentity()), { mode: 0o600 });
  try {
    // Unlike a rename, it never replaces the one of another process.
    linkSync(draft, path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  } finally {
    rmSync(draft);
  }
  return read();
}
