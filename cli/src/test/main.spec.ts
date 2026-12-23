import { afterEach, describe, expect, it, jest } from '@jest/globals';
import type { Command } from 'commander';

jest.mock('../commands/databases.command', () => {
  const commander = jest.requireActual<{ Command: typeof Command }>(
    'commander',
  );
  return {
    databasesCommand: () =>
      new commander.Command('databases').action(() => {
        const error = new Error('User force closed the prompt with SIGINT');
        error.name = 'ExitPromptError';
        throw error;
      }),
  };
});

describe('main', () => {
  const { argv, exitCode } = process;

  afterEach(() => {
    process.argv = argv;
    process.exitCode = exitCode;
    jest.restoreAllMocks();
  });

  it('leaves quietly with 130 on Ctrl-C at a prompt', async () => {
    const log = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    process.argv = ['node', 'backup-manager', 'databases'];
    jest.requireActual('../main');
    await new Promise(setImmediate);
    expect(process.exitCode).toBe(130);
    expect(log).not.toHaveBeenCalled();
  });
});
