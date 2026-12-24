import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { TagResponse } from '@backup-manager/shared/api';
import type { DaemonClient } from '@backup-manager/shared/client';
import { tagsCommand } from '../commands/tags.command';

const prod: TagResponse = {
  id: 'tag-1',
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
  name: 'prod',
  color: '#d0453c',
};

describe('tags', () => {
  const daemon = {
    listTags: jest.fn<DaemonClient['listTags']>(),
    createTag: jest.fn<DaemonClient['createTag']>(),
    updateTag: jest.fn<DaemonClient['updateTag']>(),
    removeTag: jest.fn<DaemonClient['removeTag']>(),
  };
  const table = jest.spyOn(console, 'table');

  const run = (args: string) =>
    tagsCommand(daemon as unknown as DaemonClient).parseAsync(args.split(' '), {
      from: 'user',
    });

  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'log').mockReturnValue(undefined);
    table.mockReturnValue(undefined);
    daemon.listTags.mockResolvedValue([prod]);
    daemon.createTag.mockResolvedValue(prod);
    daemon.updateTag.mockResolvedValue(prod);
  });

  it('lists the names and colors', async () => {
    await run('list');
    expect(table).toHaveBeenCalledWith([{ name: 'prod', color: '#d0453c' }]);
  });

  it('adds a tag', async () => {
    await run('add --name staging --color #e0a030');
    expect(daemon.createTag).toHaveBeenCalledWith({
      name: 'staging',
      color: '#e0a030',
    });
  });

  it('updates and removes a tag by its name', async () => {
    await run('update prod --color #e0a030');
    expect(daemon.updateTag).toHaveBeenCalledWith('tag-1', {
      color: '#e0a030',
    });
    await run('remove prod');
    expect(daemon.removeTag).toHaveBeenCalledWith('tag-1');
  });

  it('says when no tag has the name', async () => {
    await expect(run('remove nope')).rejects.toThrow(
      'No tag is named "nope". Tags: prod',
    );
    expect(daemon.removeTag).not.toHaveBeenCalled();
  });
});
