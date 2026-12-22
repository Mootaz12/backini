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
  SERVER_UNREACHABLE: {
    code: 'E0103',
    langs: {
      fr: 'Aucun serveur de base de données ne répond à cette adresse.',
      en: 'No database server answers at this address',
    },
  },
  MISSING_ON_SERVER: {
    code: 'E0104',
    langs: {
      fr: "Cette base de données n'existe pas sur le serveur.",
      en: 'This database does not exist on the server',
    },
  },
  LOGIN_REFUSED: {
    code: 'E0105',
    langs: {
      fr: "Le serveur a refusé l'utilisateur ou le mot de passe.",
      en: 'The server refused this user or password',
    },
  },
  SSL_UNSUPPORTED: {
    code: 'E0106',
    langs: {
      fr: "Le serveur n'accepte pas les connexions SSL.",
      en: 'The server does not support SSL',
    },
  },
  CONNECTION_REFUSED: {
    code: 'E0107',
    langs: {
      fr: 'Le serveur a refusé la connexion.',
      en: 'The server refused the connection',
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Database>;

export const ERRORS = { General: GENERAL, Database: DATABASE } as const;

type CodesOf<T> = T extends Record<string, { code: infer C }> ? C : never;

export type ErrorCode = CodesOf<(typeof ERRORS)[keyof typeof ERRORS]>;
