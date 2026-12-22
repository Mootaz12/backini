import type { ErrorCodesPrefix } from './error-codes-prefix.enum';
import type { DomainErrors } from './error.types';

const GENERAL = {
  INTERNAL: {
    code: 'E0099',
    langs: {
      fr: 'Erreur interne du serveur. Réessayez dans un instant.',
      en: 'Internal server error',
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.General>;

const DATABASE = {
  NOT_FOUND: {
    code: 'E0101',
    langs: {
      fr: 'Base de données introuvable : elle a peut-être été supprimée.',
      en: 'Database not found',
    },
  },
  NAME_TAKEN: {
    code: 'E0102',
    langs: {
      fr: 'Une base de données porte déjà ce nom.',
      en: 'A database already has this name',
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Database>;

export const ERRORS = { General: GENERAL, Database: DATABASE } as const;

type CodesOf<T> = T extends Record<string, { code: infer C }> ? C : never;

export type ErrorCode = CodesOf<(typeof ERRORS)[keyof typeof ERRORS]>;
