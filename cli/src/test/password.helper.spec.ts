import { afterEach, describe, expect, it, jest } from '@jest/globals';
import password from '@inquirer/password';
import { readPassword } from '../helpers/password.helper';

jest.mock('@inquirer/password', () => ({
  __esModule: true,
  default: jest.fn(),
}));

describe('readPassword', () => {
  const { isTTY } = process.stdin;

  afterEach(() => {
    process.stdin.isTTY = isTTY;
  });

  it('prompts on stderr, so stdout can be redirected', async () => {
    process.stdin.isTTY = true;
    await readPassword();
    expect(password).toHaveBeenCalledWith(
      { message: 'Password:' },
      { output: process.stderr },
    );
  });
});
