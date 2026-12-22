import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { SecretsService } from '@secrets/services/secrets.service';

describe('SecretsService', () => {
  let dir: string;
  let keyPath: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'secrets-'));
    keyPath = join(dir, 'secret.key');
  });

  afterEach(() => rmSync(dir, { recursive: true }));

  it.each(['secret', ' p@ss "é" 🔑 ', 'x'.repeat(1024)])(
    'reads back what it encrypted',
    (plain) => {
      const secrets = new SecretsService({ keyPath });
      const encrypted = secrets.encrypt(plain);
      expect(encrypted).not.toContain(plain);
      expect(secrets.decrypt(encrypted)).toBe(plain);
    },
  );

  it('encrypts the same value differently each time', () => {
    const secrets = new SecretsService({ keyPath });
    expect(secrets.encrypt('secret')).not.toBe(secrets.encrypt('secret'));
  });

  it('creates a private key file once and keeps it', () => {
    const encrypted = new SecretsService({ keyPath }).encrypt('secret');
    const key = readFileSync(keyPath, 'utf8');
    expect(statSync(keyPath).mode & 0o777).toBe(0o600);
    expect(new SecretsService({ keyPath }).decrypt(encrypted)).toBe('secret');
    expect(readFileSync(keyPath, 'utf8')).toBe(key);
  });

  it('refuses another key or a changed value', () => {
    const secrets = new SecretsService({ keyPath });
    const encrypted = secrets.encrypt('secret');
    const other = new SecretsService({ keyPath: join(dir, 'other.key') });
    expect(() => other.decrypt(encrypted)).toThrow();
    const changed = Buffer.from(encrypted, 'base64');
    changed[changed.length - 1] ^= 1;
    expect(() => secrets.decrypt(changed.toString('base64'))).toThrow();
  });

  it('refuses an invalid key file without replacing it', () => {
    writeFileSync(keyPath, 'short');
    expect(() => new SecretsService({ keyPath })).toThrow(keyPath);
    expect(readFileSync(keyPath, 'utf8')).toBe('short');
  });
});
