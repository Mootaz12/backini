import { describe, expect, it } from '@jest/globals';
import { startArgs } from '@connections/helpers/mysql-tools.helper';

describe('startArgs', () => {
  it('runs the server from a path no profile of the computer covers', () => {
    const [option, script, name, ...args] = startArgs('mysqld', ['--a', '--b']);
    expect(option).toBe('-c');
    expect(script).toContain('cp /usr/sbin/mysqld /usr/local/sbin/');
    expect(script).toContain('docker-entrypoint.sh mysqld --basedir=/usr "$@"');
    expect([name, ...args]).toEqual(['sh', '--a', '--b']);
  });
});
