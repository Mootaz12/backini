import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { TestImageStatus } from '@backup-manager/shared';
import type { DaemonClient } from '@backup-manager/shared/client';
import { imagesCommand } from '../commands/images.command';

describe('images', () => {
  const listTestImages = jest.fn<DaemonClient['listTestImages']>();
  const table = jest.spyOn(console, 'table');
  const log = jest.spyOn(console, 'log');

  const run = () =>
    imagesCommand({ listTestImages } as unknown as DaemonClient).parseAsync(
      [],
      { from: 'user' },
    );

  beforeEach(() => {
    jest.resetAllMocks();
    table.mockReturnValue(undefined);
    log.mockReturnValue(undefined);
  });

  it('says if each can be removed, and why', async () => {
    listTestImages.mockResolvedValue([
      {
        name: 'postgres:17',
        sizeBytes: 1024 * 1024,
        status: TestImageStatus.InUse,
        downloadedAt: null,
        databases: [],
        containers: ['shop-db'],
      },
    ]);
    await run();
    expect(table).toHaveBeenCalledWith([
      {
        image: 'postgres:17',
        remove: 'In use',
        size: '1.0 MB',
        why: 'Container: shop-db. Keep it.',
      },
    ]);
  });

  it('says when there is none', async () => {
    listTestImages.mockResolvedValue([]);
    await run();
    expect(log).toHaveBeenCalledWith('No images.');
  });
});
