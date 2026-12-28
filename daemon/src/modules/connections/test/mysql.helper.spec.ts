import { describe, expect, it } from '@jest/globals';
import { DatabaseEngine, SslMode } from '@backini/shared';
import { missingRights, toOptionFile } from '@connections/helpers/mysql.helper';

describe('toOptionFile', () => {
  it('keeps any password on its own line', () => {
    const file = toOptionFile(
      {
        engine: DatabaseEngine.Mysql,
        host: 'db',
        port: 3306,
        databaseName: 'shop',
        username: 'admin',
        password: 'a"b\\c#d\nhost=evil',
        sslMode: SslMode.Disable,
      },
      ['ssl-mode=DISABLED'],
    );
    expect(file).toContain('\npassword="a\\"b\\\\c#d\\nhost=evil"\n');
    expect(file.match(/^host=/gm)).toHaveLength(1);
  });
});

describe('missingRights', () => {
  const to = 'TO `me`@`%`';

  it.each([
    ['all on the server', [`GRANT ALL PRIVILEGES ON *.* ${to}`], []],
    ['all on it', [`GRANT ALL PRIVILEGES ON \`shop_1\`.* ${to}`], []],
    ['all on another', [`GRANT ALL PRIVILEGES ON \`shopx\`.* ${to}`], 2],
    ['a pattern', [`GRANT EXECUTE, TRIGGER ON \`shop%\`.* ${to}`], []],
    ['an exact name', [`GRANT EXECUTE, TRIGGER ON \`shop\\_1\`.* ${to}`], []],
    ['another exact name', [`GRANT TRIGGER ON \`shop\\_2\`.* ${to}`], 2],
    [
      'one table only',
      [`GRANT TRIGGER ON \`shop_1\`.\`a\` ${to}`, `GRANT EXECUTE ON *.* ${to}`],
      ['TRIGGER'],
    ],
    [
      'the older table of routines',
      [
        `GRANT SELECT, TRIGGER ON "shop_1".* ${to}`,
        `GRANT SELECT ON \`mysql\`.\`proc\` ${to}`,
      ],
      [],
    ],
    [
      'two lines',
      [`GRANT TRIGGER ON *.* ${to}`, `GRANT SHOW_ROUTINE ON *.* ${to}`],
      [],
    ],
    [
      'one taken back',
      [
        `GRANT EXECUTE, TRIGGER ON *.* ${to}`,
        'REVOKE TRIGGER ON `shop_1`.* FROM `me`@`%`',
      ],
      ['TRIGGER'],
    ],
    ['a slow pattern', [`GRANT TRIGGER ON \`${'%s'.repeat(30)}\`.* ${to}`], 2],
    ['reading only', [`GRANT SELECT ON \`shop_1\`.* ${to}`], 2],
  ])('with %s', (_, grants, missing) => {
    expect(missingRights(grants, 'shop_1')).toEqual(
      missing === 2 ? ['TRIGGER', 'EXECUTE'] : missing,
    );
  });
});
