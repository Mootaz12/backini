import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable } from '../DataTable';

const table = (count: number, pageSize?: number) => (
  <DataTable
    label="Tags"
    columns={['Tag']}
    pageSize={pageSize}
    rows={Array.from({ length: count }, (_, index) => ({
      id: String(index),
      cells: [`tag ${index + 1}`],
    }))}
  />
);

const shown = () =>
  screen.getAllByRole('cell').map(({ textContent }) => textContent);

describe('DataTable', () => {
  it('shows 30 rows in pages of 11', async () => {
    const user = userEvent.setup();
    render(table(30, 11));
    expect(shown()).toHaveLength(11);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(shown()[0]).toBe('tag 12');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(shown()).toHaveLength(8);
    expect(document.activeElement?.textContent).toBe('Next');
    screen.getByText('23–30 of 30');
    await user.click(screen.getByRole('button', { name: 'Previous' }));
    expect(shown()[0]).toBe('tag 12');
  });

  it('goes back a page when the rows of the last one are removed', async () => {
    const user = userEvent.setup();
    const { rerender } = render(table(12, 11));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(shown()).toEqual(['tag 12']);
    rerender(table(11, 11));
    expect(shown()).toHaveLength(11);
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('leaves the pages made elsewhere whole', () => {
    render(table(50));
    expect(shown()).toHaveLength(50);
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
