import { describe, expect, it } from '@jest/globals';
import type { DatabaseResponse } from '../api/databases/database.schemas';
import { filterDatabases } from '../databases/database.filter';

const databases = [
  { name: 'Shop', tag: { name: 'prod' } },
  { name: 'Shop copy', tag: { name: 'dev' } },
  { name: 'Blog', tag: { name: 'prod' } },
] as DatabaseResponse[];

describe('filterDatabases', () => {
  it.each([
    [{}, ['Shop', 'Shop copy', 'Blog']],
    [{ name: '', tag: '' }, ['Shop', 'Shop copy', 'Blog']],
    [{ name: ' sHOp ' }, ['Shop', 'Shop copy']],
    [{ tag: 'prod' }, ['Shop', 'Blog']],
    [{ name: 'shop', tag: 'prod' }, ['Shop']],
    [{ tag: 'pro' }, []],
  ])('with %j, finds %j', (filter, names) => {
    expect(filterDatabases(databases, filter).map(({ name }) => name)).toEqual(
      names,
    );
  });
});
