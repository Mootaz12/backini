import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ScheduleResponse } from '@backini/shared/api';
import type { BackiniBridge } from '../../../../bridge/bridge.types';
import { ScheduleSection } from '../components';

const schedule: ScheduleResponse = {
  id: 'schedule-1',
  createdAt: '2026-12-22T09:00:00.000Z',
  updatedAt: '2026-12-22T09:00:00.000Z',
  databaseId: 'id-1',
  cron: '0 3 * * 1-5',
  isPaused: false,
  nextRunAt: new Date(2026, 11, 24, 3).toISOString(),
};

describe('ScheduleSection', () => {
  const listSchedules = jest.fn<BackiniBridge['listSchedules']>();
  const saveSchedule = jest.fn<BackiniBridge['saveSchedule']>();
  const pauseSchedule = jest.fn<BackiniBridge['pauseSchedule']>();
  const removeSchedule = jest.fn<BackiniBridge['removeSchedule']>();

  const answer = (...data: ScheduleResponse[]) =>
    listSchedules.mockResolvedValue({ ok: true, data });

  const button = (name: string) =>
    screen.findByRole<HTMLButtonElement>('button', { name });

  const open = () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <ScheduleSection databaseId="id-1" />
      </QueryClientProvider>,
    );
    return userEvent.setup();
  };

  beforeEach(() => {
    jest.resetAllMocks();
    // jsdom has no popovers and no modal dialogs.
    HTMLElement.prototype.hidePopover = () => undefined;
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    window.backini = {
      listSchedules,
      saveSchedule,
      pauseSchedule,
      removeSchedule,
    } as unknown as BackiniBridge;
    saveSchedule.mockResolvedValue({ ok: true, data: schedule });
    pauseSchedule.mockResolvedValue({ ok: true, data: schedule });
    removeSchedule.mockResolvedValue({ ok: true, data: undefined });
  });

  afterEach(cleanup);

  it('schedules every day except some', async () => {
    answer({ ...schedule, databaseId: 'id-2' });
    const user = open();
    await user.click(await button('Schedule backups'));
    await user.click(screen.getByLabelText('04'));
    await user.click(screen.getByLabelText('30'));
    expect(
      screen.getByLabelText<HTMLInputElement>('At', { selector: 'input' })
        .value,
    ).toBe('04:30');
    await user.click(screen.getByLabelText('Sat'));
    await user.click(screen.getByLabelText('Sun'));
    answer(schedule);
    await user.click(await button('Save schedule'));
    await screen.findByText('Every day at 03:00, except Sat, Sun');
    screen.getByText('Next: Thu 2026-12-24 03:00');
    expect(saveSchedule).toHaveBeenCalledWith('id-1', {
      cron: '30 4 * * 1,2,3,4,5',
    });
    expect(document.activeElement).toBe(await button('Edit'));
  });

  it('starts the expression from the days chosen, and back', async () => {
    answer(schedule);
    const user = open();
    await user.click(await button('Edit'));
    await user.selectOptions(
      screen.getByLabelText('Back up'),
      'Cron expression',
    );
    const expression = screen.getByLabelText<HTMLInputElement>('Expression');
    expect(expression.value).toBe(schedule.cron);
    await user.clear(expression);
    await user.type(expression, '15 6 * * 0-5');
    await user.selectOptions(screen.getByLabelText('Back up'), 'Every day');
    expect(
      screen.getByLabelText<HTMLInputElement>('At', { selector: 'input' })
        .value,
    ).toBe('06:15');
    expect(screen.getByLabelText<HTMLInputElement>('Sat').checked).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>('Sun').checked).toBe(false);
  });

  it('keeps an expression that is more than days and a time', async () => {
    answer({ ...schedule, cron: '0 3 1 * *' });
    const user = open();
    await user.click(await button('Edit'));
    await user.selectOptions(screen.getByLabelText('Back up'), 'Every day');
    await user.selectOptions(
      screen.getByLabelText('Back up'),
      'Cron expression',
    );
    const expression = screen.getByLabelText<HTMLInputElement>('Expression');
    expect(expression.value).toBe('0 3 1 * *');
    await user.selectOptions(screen.getByLabelText('Back up'), 'Every day');
    await user.click(screen.getByLabelText('Sat'));
    await user.selectOptions(
      screen.getByLabelText('Back up'),
      'Cron expression',
    );
    expect(screen.getByLabelText<HTMLInputElement>('Expression').value).toBe(
      '0 3 * * 1,2,3,4,5,0',
    );
  });

  it('takes a time typed to the minute, once complete', async () => {
    answer();
    const user = open();
    await user.click(await button('Schedule backups'));
    const time = screen.getByLabelText('At', { selector: 'input' });
    await user.clear(time);
    await user.type(time, '9:0');
    screen.getByText(/^Set a time/);
    expect((await button('Save schedule')).disabled).toBe(true);
    await user.type(time, '7');
    await user.click(await button('Save schedule'));
    expect(saveSchedule).toHaveBeenCalledWith('id-1', { cron: '7 9 * * *' });
  });

  it('can’t save what never runs', async () => {
    answer({ ...schedule, cron: '0 3 1 * *' });
    const user = open();
    await user.click(await button('Edit'));
    const expression = screen.getByLabelText('Expression');
    await user.clear(expression);
    await user.type(expression, '0 0 31 2 *');
    screen.getByText(/^Use 5 parts/);
    expect((await button('Save schedule')).disabled).toBe(true);
  });

  it('shows why it can’t be saved, and keeps the form', async () => {
    answer();
    saveSchedule.mockResolvedValue({ ok: false, message: 'Not reachable' });
    const user = open();
    await user.click(await button('Schedule backups'));
    await user.click(await button('Save schedule'));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Not reachable',
    );
    screen.getByRole('form');
  });

  it('pauses and resumes', async () => {
    answer(schedule);
    const user = open();
    const pause = await button('Pause');
    answer({ ...schedule, isPaused: true, nextRunAt: null });
    await user.click(pause);
    await screen.findByText('Paused');
    await user.click(await button('Resume'));
    expect(pauseSchedule.mock.calls).toEqual([
      ['id-1', true],
      ['id-1', false],
    ]);
  });

  it('asks before removing', async () => {
    answer(schedule);
    const user = open();
    await user.click(await button('Remove'));
    expect(removeSchedule).not.toHaveBeenCalled();
    answer();
    await user.click(await button('Remove schedule'));
    expect(document.activeElement).toBe(await button('Schedule backups'));
    expect(removeSchedule).toHaveBeenCalledWith('id-1');
  });
});
