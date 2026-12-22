import { describe, expect, it } from '@jest/globals';
import {
  CreateDatabaseRequestSchema,
  UpdateDatabaseRequestSchema,
} from '../api';
import { DatabaseEngine } from '../databases/database-engine.enum';
import { SslMode } from '../databases/ssl-mode.enum';

const input = {
  name: 'Shop',
  host: 'localhost',
  databaseName: 'shop',
  username: 'postgres',
};

describe('CreateDatabaseRequestSchema', () => {
  it('trims the name and fills in the engine and SSL mode', () => {
    expect(
      CreateDatabaseRequestSchema.parse({ ...input, name: ' Shop ' }),
    ).toEqual({
      ...input,
      engine: DatabaseEngine.Postgres,
      sslMode: SslMode.Prefer,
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
    ['missing host', { host: undefined }],
    ['port 0', { port: 0 }],
    ['port 65536', { port: 65536 }],
    ['port as text', { port: '5432' }],
    ['database name over 63 characters', { databaseName: 'x'.repeat(64) }],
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
