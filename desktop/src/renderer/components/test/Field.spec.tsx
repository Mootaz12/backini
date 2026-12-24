import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { Field, FieldType } from '..';

const options = [
  { value: 'a', label: 'First', hint: 'About the first' },
  { value: 'b', label: 'Second', hint: 'About the second' },
];

describe('Field', () => {
  afterEach(cleanup);

  it.each([FieldType.Text, FieldType.Number, FieldType.Password] as const)(
    'gives the typed value of a %s input',
    async (type) => {
      const onChange = jest.fn();
      render(<Field label="Port" type={type} value="" onChange={onChange} />);
      const input = screen.getByLabelText<HTMLInputElement>('Port');
      expect(input.type).toBe(type);
      await userEvent.type(input, '5');
      expect(onChange).toHaveBeenCalledWith('5');
    },
  );

  it('shows the password typed only when asked', async () => {
    render(
      <Field
        label="Password"
        type={FieldType.Password}
        value="secret"
        onChange={jest.fn()}
      />,
    );
    const input = screen.getByLabelText<HTMLInputElement>('Password');
    await userEvent.click(
      screen.getByRole('button', { name: 'Show the password' }),
    );
    expect(input.type).toBe('text');
    await userEvent.click(
      screen.getByRole('button', { name: 'Hide the password' }),
    );
    expect(input.type).toBe('password');
  });

  it('gives the option chosen in a select', async () => {
    const onChange = jest.fn();
    render(
      <Field
        label="Mode"
        type={FieldType.Select}
        options={options}
        value="a"
        onChange={onChange}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText('Mode'), 'Second');
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('gives the radio chosen and shows the current hint', async () => {
    const onChange = jest.fn();
    render(
      <Field
        label="Mode"
        type={FieldType.Radio}
        options={options}
        value="a"
        onChange={onChange}
      />,
    );
    screen.getByRole('group', { name: 'Mode' });
    screen.getByText('About the first');
    await userEvent.click(screen.getByRole('radio', { name: 'Second' }));
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('gives a checkbox as a boolean', async () => {
    const onChange = jest.fn();
    render(
      <Field
        label="Clear"
        type={FieldType.Checkbox}
        value={false}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByLabelText('Clear'));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
