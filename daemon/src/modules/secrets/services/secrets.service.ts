import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Inject, Injectable } from '@nestjs/common';
import { secretsConfig, type SecretsConfig } from '@daemon-config';
import {
  CIPHER,
  IV_BYTES,
  KEY_BYTES,
  TAG_BYTES,
} from '@secrets/constants/secrets.constants';

/** Encrypts what the daemon must be able to read back. */
@Injectable()
export class SecretsService {
  private readonly key: Buffer;

  constructor(
    @Inject(secretsConfig.KEY) { keyPath }: Pick<SecretsConfig, 'keyPath'>,
  ) {
    this.key = this.loadOrCreateKey(keyPath);
  }

  /** Base64 of the IV, the authentication tag and the ciphertext. */
  encrypt(plain: string): string {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv(CIPHER, this.key, iv);
    const text = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), text]).toString('base64');
  }

  /** Throws when the key is not the one used, or the value was changed. */
  decrypt(encrypted: string): string {
    const data = Buffer.from(encrypted, 'base64');
    const textStart = IV_BYTES + TAG_BYTES;
    const iv = data.subarray(0, IV_BYTES);
    const decipher = createDecipheriv(CIPHER, this.key, iv, {
      authTagLength: TAG_BYTES,
    });
    decipher.setAuthTag(data.subarray(IV_BYTES, textStart));
    return Buffer.concat([
      decipher.update(data.subarray(textStart)),
      decipher.final(),
    ]).toString('utf8');
  }

  /** The key file is readable by the current user only. */
  private loadOrCreateKey(path: string): Buffer {
    if (!existsSync(path)) {
      const created = randomBytes(KEY_BYTES).toString('base64');
      writeFileSync(path, `${created}\n`, { mode: 0o600, flag: 'wx' });
    }
    const key = Buffer.from(readFileSync(path, 'utf8'), 'base64');
    if (key.length !== KEY_BYTES) {
      throw new Error(`Invalid encryption key in ${path}`);
    }
    return key;
  }
}
