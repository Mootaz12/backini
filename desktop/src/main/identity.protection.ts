import { safeStorage } from 'electron';
import { type Identity, parseIdentity } from '@backup-manager/shared/node';
import { ENCRYPTED_PREFIX, PLAIN_PREFIX } from './connection.constants';

/** Encrypted by the system's keyring, when there is one. */
export function protectIdentity(identity: Identity): string {
  const text = JSON.stringify(identity);
  return safeStorage.isEncryptionAvailable()
    ? ENCRYPTED_PREFIX + safeStorage.encryptString(text).toString('base64')
    : PLAIN_PREFIX + text;
}

/** Undefined when it can't be read, as with another keyring. */
export function readIdentity(text = ''): Identity | undefined {
  try {
    if (text.startsWith(PLAIN_PREFIX)) {
      return parseIdentity(text.slice(PLAIN_PREFIX.length));
    }
    if (!text.startsWith(ENCRYPTED_PREFIX)) return undefined;
    const encrypted = Buffer.from(
      text.slice(ENCRYPTED_PREFIX.length),
      'base64',
    );
    return parseIdentity(safeStorage.decryptString(encrypted));
  } catch {
    return undefined;
  }
}
