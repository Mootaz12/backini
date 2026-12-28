import { execFile } from 'node:child_process';
import { describe, expect, it, jest } from '@jest/globals';
import { runWithPkexec } from '../updates';

jest.mock('electron', () => ({ app: {} }));
jest.mock('node:child_process', () => ({ execFile: jest.fn() }));

const end = (code: number, stderr = '') =>
  jest
    .mocked(execFile)
    .mockImplementation(((
      _file: string,
      _args: string[],
      done: (error: object | null, stdout: string, stderr: string) => void,
    ) =>
      done(
        code ? Object.assign(new Error('failed'), { code }) : null,
        '',
        stderr,
      )) as never);

describe('runWithPkexec', () => {
  it('runs the command as root', async () => {
    end(0);
    await runWithPkexec(['apt-get', 'install', '/a.deb']);
    expect(execFile).toHaveBeenCalledWith(
      'pkexec',
      ['apt-get', 'install', '/a.deb'],
      expect.any(Function),
    );
  });

  it.each([
    [126, 'Error executing', 'the password was not given'],
    [100, 'W: a\nE: Could not get lock\n', 'E: Could not get lock'],
    [1, '', 'failed'],
  ])('says why it failed with %i', async (code, stderr, reason) => {
    end(code, stderr);
    await expect(runWithPkexec([])).rejects.toThrow(
      `The update was not installed: ${reason}`,
    );
  });
});
