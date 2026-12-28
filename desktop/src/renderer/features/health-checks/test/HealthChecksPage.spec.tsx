import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import dayjs from 'dayjs';
import { userEvent } from '@testing-library/user-event';
import { HealthCheckStatus } from '@backini/shared';
import type {
  DatabaseResponse,
  HealthCheckResponse,
} from '@backini/shared/api';
import type { BackiniBridge } from '../../../../bridge/bridge.types';
import { HealthChecksPage } from '../components';
import { toQuery } from '../helpers';

const up: HealthCheckResponse = {
  id: 'check-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: 'id-1',
  isUp: true,
  durationMs: 42,
  error: null,
};
const down: HealthCheckResponse = {
  ...up,
  id: 'check-2',
  isUp: false,
  durationMs: null,
  error: 'Server unreachable',
};

describe('HealthChecksPage', () => {
  const listHealthChecks = jest.fn<BackiniBridge['listHealthChecks']>();
  const onBack = jest.fn();

  const answer = (items: HealthCheckResponse[], total = items.length) =>
    listHealthChecks.mockResolvedValue({ ok: true, data: { items, total } });

  const open = () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <HealthChecksPage
          database={{ id: 'id-1', name: 'Shop' } as DatabaseResponse}
          onBack={onBack}
        />
      </QueryClientProvider>,
    );
    return userEvent.setup();
  };

  beforeEach(() => {
    jest.resetAllMocks();
    window.backini = {
      listHealthChecks,
    } as unknown as BackiniBridge;
  });

  afterEach(cleanup);

  it('lists the checks and goes back', async () => {
    answer([down, up]);
    const user = open();
    await screen.findByText('Server unreachable');
    screen.getByText('42 ms');
    await user.click(screen.getByRole('button', { name: '← Databases' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('goes through the pages, and back to the first on a new range', async () => {
    answer([up], 120);
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await screen.findByText('14–26 of 120');
    expect(listHealthChecks).toHaveBeenLastCalledWith('id-1', { page: 2 });

    const from = '2026-12-22T10:00';
    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: from },
    });
    await waitFor(() =>
      expect(listHealthChecks).toHaveBeenLastCalledWith('id-1', {
        from: dayjs(from).toISOString(),
        page: 1,
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Show all' }));
    expect(screen.getByLabelText<HTMLInputElement>('From').value).toBe('');
  });

  it('includes the whole last minute, and ignores an invalid date', async () => {
    answer([up]);
    open();
    await screen.findByText('42 ms');
    const to = '2026-12-22T10:00';
    fireEvent.change(screen.getByLabelText('To'), { target: { value: to } });
    await waitFor(() =>
      expect(listHealthChecks).toHaveBeenLastCalledWith('id-1', {
        to: dayjs(to).endOf('minute').toISOString(),
        page: 1,
      }),
    );
    expect(
      toQuery({ from: '20261-12-22T10:00', to: '', status: '' }, 1),
    ).toEqual({ page: 1 });
  });

  it('keeps the pager focused while the next page loads', async () => {
    answer([up], 120);
    const user = open();
    const next = await screen.findByRole<HTMLButtonElement>('button', {
      name: 'Next',
    });
    listHealthChecks.mockReturnValue(new Promise(() => undefined));
    await user.click(next);
    expect(next.disabled).toBe(false);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    await user.keyboard('{Enter}');
    screen.getByText('14–26 of 120');
  });

  it('goes back to the last page once the older checks are removed', async () => {
    answer([up], 14);
    const user = open();
    const next = await screen.findByRole('button', { name: 'Next' });
    listHealthChecks.mockImplementation((_, { page }) =>
      Promise.resolve({
        ok: true,
        data: { items: page === 1 ? [down] : [], total: 13 },
      }),
    );
    await user.click(next);
    await screen.findByText('Server unreachable');
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('says when the range has none', async () => {
    answer([]);
    open();
    await screen.findByText('Not checked yet.');
    fireEvent.change(screen.getByLabelText('To'), {
      target: { value: '2020-01-01T00:00' },
    });
    await screen.findByText('No health checks match.');
  });

  it('shows only the checks that found it down', async () => {
    answer([down, up]);
    const user = open();
    await screen.findByText('42 ms');
    answer([down]);
    await user.selectOptions(screen.getByLabelText('Status'), 'Down');
    await waitFor(() => expect(screen.queryByText('42 ms')).toBeNull());
    expect(listHealthChecks).toHaveBeenLastCalledWith('id-1', {
      status: HealthCheckStatus.Down,
      page: 1,
    });
  });

  it('shows why loading failed', async () => {
    listHealthChecks.mockResolvedValue({ ok: false, message: 'to: Too early' });
    open();
    expect((await screen.findByRole('alert')).textContent).toBe(
      'to: Too early',
    );
  });
});
