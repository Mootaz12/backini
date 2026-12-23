import type { ButtonHTMLAttributes, ReactNode } from 'react';

export enum ButtonVariant {
  Default = 'default',
  Primary = 'primary',
  Danger = 'danger',
  Quiet = 'quiet',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Keeps the focus, which `disabled` drops, but does nothing. */
  isBusy?: boolean;
}

export interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export enum FieldType {
  Text = 'text',
  Number = 'number',
  Password = 'password',
  DateTime = 'datetime-local',
  Select = 'select',
  Radio = 'radio',
  Checkbox = 'checkbox',
}

export interface FieldOption<T extends string> {
  value: T;
  label: string;
  /** Shown under the field while this option is chosen. */
  hint?: string;
}

interface FieldBaseProps<T> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  hint?: string;
  disabled?: boolean;
}

export interface TextFieldProps extends FieldBaseProps<string> {
  type?:
    FieldType.Text | FieldType.Number | FieldType.Password | FieldType.DateTime;
  required?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  maxLength?: number;
  min?: number;
  max?: number | string;
}

export interface ChoiceFieldProps<T extends string> extends FieldBaseProps<T> {
  type: FieldType.Select | FieldType.Radio;
  options: FieldOption<T>[];
}

export interface CheckboxFieldProps extends FieldBaseProps<boolean> {
  type: FieldType.Checkbox;
}

export type FieldProps<T extends string> =
  TextFieldProps | ChoiceFieldProps<T> | CheckboxFieldProps;
