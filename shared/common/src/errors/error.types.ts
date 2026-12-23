import type { ErrorCodesPrefix } from './error-codes-prefix.enum';
import type { ERRORS } from './errors.constants';

export type Lang = 'fr' | 'en';

export interface ErrorEntry<Code extends string = string> {
  readonly code: Code;
  readonly langs: Readonly<Record<Lang, string>>;
}

type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

/** A domain's errors: every code starts with the domain's prefix. */
export type DomainErrors<Prefix extends ErrorCodesPrefix> = Record<
  string,
  ErrorEntry<`${Prefix}${Digit}${Digit}`>
>;

type CodesOf<T> = T extends Record<string, { code: infer C }> ? C : never;

export type ErrorCode = CodesOf<(typeof ERRORS)[keyof typeof ERRORS]>;
