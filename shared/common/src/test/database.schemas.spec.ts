import { describe, expect, it } from '@jest/globals';
import {
  CreateDatabaseRequestSchema,
  UpdateDatabaseRequestSchema,
} from '../api';
import { BackupFormat } from '../backups/backup-format.enum';
import { DatabaseEngine } from '../databases/database-engine.enum';
import { SslMode } from '../databases/ssl-mode.enum';

const input = {
  tagId: '1f0c3b52-6a7e-4d19-8c25-90e4b7d3a601',
  name: 'Shop',
  host: 'localhost',
  databaseName: 'shop',
  username: 'postgres',
};

describe('CreateDatabaseRequestSchema', () => {
  it('trims the name and fills in the defaults', () => {
    expect(
      CreateDatabaseRequestSchema.parse({ ...input, name: ' Shop ' }),
    ).toEqual({
      ...input,
      engine: DatabaseEngine.Postgres,
      sslMode: SslMode.Prefer,
      backupFormat: BackupFormat.Both,
      testRestore: true,
      backupFolder: null,
    });
  });

  it('keeps the password exactly as typed', () => {
    const password = ' p@ss "é" ';
    expect(
      CreateDatabaseRequestSchema.parse({ ...input, password }).password,
    ).toBe(password);
  });

  it.each([
    ['blank name', { name: '  ' }],
    ['name over 255 characters', { name: 'x'.repeat(256) }],
    ['missing tag', { tagId: undefined }],
    ['blank host', { host: ' ' }],
    ['missing database', { databaseName: undefined }],
    ['port 0', { port: 0 }],
    ['port 65536', { port: 65536 }],
    ['port as text', { port: '5432' }],
    ['path over 4096 characters', { databaseName: 'x'.repeat(4097) }],
    ['tag that is not an id', { tagId: 'prod' }],
    ['unknown engine', { engine: 'oracle' }],
    ['unsupported SSL mode', { sslMode: 'verify-full' }],
  ])('refuses a %s', (_case, change) => {
    expect(
      CreateDatabaseRequestSchema.safeParse({ ...input, ...change }).success,
    ).toBe(false);
  });
});

describe('UpdateDatabaseRequestSchema', () => {
  it('adds no defaults to a partial update', () => {
    expect(UpdateDatabaseRequestSchema.parse({ name: 'New' })).toEqual({
      name: 'New',
    });
  });

  it('accepts null to clear the password', () => {
    expect(UpdateDatabaseRequestSchema.parse({ password: null })).toEqual({
      password: null,
    });
  });
});
