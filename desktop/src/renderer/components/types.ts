import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  Ref,
} from 'react';

export enum ButtonVariant {
  Default = 'default',
  Primary = 'primary',
  Danger = 'danger',
  Icon = 'icon',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  variant?: ButtonVariant;
  /** Keeps the focus, which `disabled` drops, but does nothing. */
  isBusy?: boolean;
}

export type PasswordInputProps = InputHTMLAttributes<HTMLInputElement>;

export interface DialogProps {
  title: string;
  onClose: () => void;
  /** Can't be closed meanwhile. */
  isBusy?: boolean;
  children: ReactNode;
  /** Instead of the OK button. */
  actions?: ReactNode;
}

export interface CopyTextProps {
  text: string;
}

export interface TagBadgeProps {
  name: string;
  color: string;
}

export interface DetailPageProps {
  title: string;
  note?: string;
  /** To the databases, when opened from there. */
  onBack?: () => void;
  children: ReactNode;
}

export interface FilterBarProps {
  isFiltered: boolean;
  onClear: () => void;
  /** The fields. */
  children: ReactNode;
}

export interface DataTableProps {
  label: string;
  columns: string[];
  /** The last column is long text, read from the left. */
  isLastText?: boolean;
  /** Absent when the rows are already one page of a longer list. */
  pageSize?: number;
  /** The row just added, whose page is shown. */
  addedId?: string;
  /** One cell per column. */
  rows: { id: string; cells: ReactNode[] }[];
}

export interface Page<T> {
  page: number;
  shown: T[];
  setPage: (page: number) => void;
}

export interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  isLoading?: boolean;
  onChange: (page: number) => void;
}

export enum FieldType {
  Text = 'text',
  Number = 'number',
  Password = 'password',
  DateTime = 'datetime-local',
  Time = 'time',
  Color = 'color',
  Select = 'select',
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
    | FieldType.Text
    | FieldType.Number
    | FieldType.Password
    | FieldType.DateTime
    | FieldType.Color;
  required?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  maxLength?: number;
  pattern?: string;
  /** Says what `pattern` accepts. */
  title?: string;
  min?: number;
  max?: number | string;
}

export interface TimeFieldProps extends FieldBaseProps<string> {
  type: FieldType.Time;
  required?: boolean;
}

export interface TimeInputProps extends Omit<TimeFieldProps, 'type' | 'hint'> {
  id: string;
  hintId?: string;
}

export interface ChoiceFieldProps<T extends string> extends FieldBaseProps<T> {
  type: FieldType.Select;
  options: FieldOption<T>[];
}

export interface CheckboxFieldProps extends FieldBaseProps<boolean> {
  type: FieldType.Checkbox;
}

export type FieldProps<T extends string> =
  TextFieldProps | TimeFieldProps | ChoiceFieldProps<T> | CheckboxFieldProps;

export interface AddButtonProps {
  /** 0 at first; each change gives it the focus. */
  focusKey: number;
  onClick: () => void;
  children: ReactNode;
}
