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
import { userEvent } from '@testing-library/user-event';
import type { TagResponse } from '@backini/shared/api';
import type { BackiniBridge } from '../../../../bridge/bridge.types';
import { TagsPage } from '../components';

const prod: TagResponse = {
  id: 'tag-1',
  createdAt: '2026-12-22T08:00:00.000Z',
  updatedAt: '2026-12-22T08:00:00.000Z',
  name: 'prod',
  color: '#d0453c',
  createdBy: 'Laptop',
};

describe('TagsPage', () => {
  const bridge = {
    listTags: jest.fn<BackiniBridge['listTags']>(),
    createTag: jest.fn<BackiniBridge['createTag']>(),
    updateTag: jest.fn<BackiniBridge['updateTag']>(),
    removeTag: jest.fn<BackiniBridge['removeTag']>(),
  };

  const open = () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <TagsPage />
      </QueryClientProvider>,
    );
    return userEvent.setup();
  };

  const formToClose = () =>
    waitFor(() => expect(screen.queryByRole('form')).toBeNull());

  beforeEach(() => {
    jest.resetAllMocks();
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    window.backini = bridge as unknown as BackiniBridge;
    bridge.listTags.mockResolvedValue({ ok: true, data: [prod] });
    bridge.createTag.mockResolvedValue({ ok: true, data: prod });
    bridge.updateTag.mockResolvedValue({ ok: true, data: prod });
    bridge.removeTag.mockResolvedValue({ ok: true, data: undefined });
  });

  afterEach(cleanup);

  it('adds a tag with its color', async () => {
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Add a tag' }));
    await user.type(screen.getByLabelText('Name'), 'staging');
    fireEvent.change(screen.getByLabelText('Color'), {
      target: { value: '#e0a030' },
    });
    await user.click(screen.getByRole('button', { name: 'Add tag' }));
    await formToClose();
    expect(bridge.createTag).toHaveBeenCalledWith({
      name: 'staging',
      color: '#e0a030',
    });
  });

  it('shows the page of the tag just added', async () => {
    const tags = Array.from({ length: 10 }, (_, index) => ({
      ...prod,
      id: `many-${index}`,
      name: `many-${index}`,
    }));
    bridge.listTags.mockResolvedValue({ ok: true, data: tags });
    const user = open();
    await user.click(screen.getByRole('button', { name: 'Add a tag' }));
    await user.type(screen.getByLabelText('Name'), 'prod');
    bridge.listTags.mockResolvedValue({ ok: true, data: [...tags, prod] });
    await user.click(screen.getByRole('button', { name: 'Add tag' }));
    await screen.findByText('11–11 of 11');
    screen.getByRole('button', { name: 'Edit prod' });
  });

  it('edits a tag, and keeps the form open when it is refused', async () => {
    bridge.updateTag.mockResolvedValueOnce({
      ok: false,
      message: 'A tag already has this name',
    });
    const user = open();
    await user.click(await screen.findByRole('button', { name: 'Edit prod' }));
    await user.type(screen.getByLabelText('Name'), '-eu');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect((await screen.findByRole('alert')).textContent).toBe(
      'A tag already has this name',
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await formToClose();
    expect(bridge.updateTag).toHaveBeenLastCalledWith('tag-1', {
      name: 'prod-eu',
    });
    expect(document.activeElement?.textContent).toBe('Add a tag');
  });

  it('removes a tag only once confirmed', async () => {
    const user = open();
    const ask = async () => {
      await user.dblClick(
        await screen.findByRole('button', { name: 'Remove prod' }),
      );
      return screen.findByRole('dialog', { name: 'Remove prod?' });
    };
    await ask();
    fireEvent.click(screen.getByRole('button', { name: 'Remove tag' }), {
      detail: 2,
    });
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(bridge.removeTag).not.toHaveBeenCalled();
    await ask();
    bridge.listTags.mockResolvedValue({ ok: true, data: [] });
    await user.click(screen.getByRole('button', { name: 'Remove tag' }));
    await screen.findByText('No tags yet.');
    expect(bridge.removeTag).toHaveBeenCalledWith('tag-1');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement?.textContent).toBe('Add a tag');
  });

  it('says why a tag can not be removed', async () => {
    const message = 'This tag is still used by: Shop';
    bridge.removeTag.mockResolvedValue({ ok: false, message });
    const user = open();
    await user.click(
      await screen.findByRole('button', { name: 'Remove prod' }),
    );
    await user.click(screen.getByRole('button', { name: 'Remove tag' }));
    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });
});
