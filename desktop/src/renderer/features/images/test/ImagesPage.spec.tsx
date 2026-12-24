import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { TestImageStatus } from '@backup-manager/shared';
import type { TestImageResponse } from '@backup-manager/shared/api';
import type { BackupManagerBridge } from '../../../../bridge/bridge.types';
import { ImagesPage } from '../components';

const image = (changes: Partial<TestImageResponse>): TestImageResponse => ({
  name: 'postgres:16.4',
  sizeBytes: 1024 * 1024,
  status: TestImageStatus.Safe,
  downloadedAt: '2026-12-24T08:00:00.000Z',
  databases: [],
  containers: [],
  ...changes,
});

describe('ImagesPage', () => {
  const listTestImages = jest.fn<BackupManagerBridge['listTestImages']>();

  const open = () => {
    window.backupManager = { listTestImages } as unknown as BackupManagerBridge;
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <ImagesPage onBack={() => undefined} />
      </QueryClientProvider>,
    );
  };

  afterEach(cleanup);

  it('says which images are safe to remove, and why', async () => {
    listTestImages.mockResolvedValue({
      ok: true,
      data: [
        image({}),
        image({
          name: 'postgres:17.12',
          status: TestImageStatus.Needed,
          databases: ['Shop', 'Blog'],
        }),
        image({
          name: 'postgres:17',
          status: TestImageStatus.NotOurs,
          downloadedAt: null,
        }),
      ],
    });
    open();
    const rows = await screen.findAllByRole('row');
    expect(rows[1].textContent).toContain('postgres:16.4Safe to remove1.0 MB');
    expect(rows[2].textContent).toContain('Used by tests');
    expect(rows[2].textContent).toContain('Shop, Blog');
    expect(rows[3].textContent).toContain(
      'Check first1.0 MBBackup Manager did',
    );
  });

  it('says when there is none, or no Docker', async () => {
    listTestImages.mockResolvedValueOnce({ ok: true, data: [] });
    open();
    await screen.findByText('No images yet.');
    cleanup();
    listTestImages.mockResolvedValueOnce({ ok: false, message: 'No Docker' });
    open();
    expect((await screen.findByRole('alert')).textContent).toBe('No Docker');
  });
});
