import type { ErrorCodesPrefix } from './error-codes-prefix.enum';
import type { DomainErrors } from './error.types';

const GENERAL = {
  REQUEST_NOT_LOCAL: {
    code: 'E0001',
    langs: {
      fr: "Requête refusée : seul cet ordinateur peut s'adresser au démon.",
      en: 'The daemon only answers requests made from this computer',
    },
  },
  CLIENT_UNKNOWN: {
    code: 'E0002',
    langs: {
      fr: 'Le démon ne reconnaît pas ce client : connectez-le avec un nouveau jeton.',
      en: 'The daemon does not recognise this client: connect it with a new token',
    },
  },
  ADMIN_ONLY: {
    code: 'E0003',
    langs: {
      fr: 'Seul un client administrateur peut gérer les clients.',
      en: 'Only an admin client can manage the clients',
    },
  },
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
  SERVER_INCOMPLETE: {
    code: 'E0109',
    langs: {
      fr: "Indiquez l'hôte et l'utilisateur du serveur.",
      en: 'Give the host and the user of the server',
    },
  },
  FILE_PATH_INCOMPLETE: {
    code: 'E0110',
    langs: {
      fr: 'Indiquez le chemin complet du fichier de la base de données.',
      en: 'Give the full path of the database file',
    },
  },
  FILE_UNAVAILABLE: {
    code: 'E0111',
    langs: {
      fr: "Le fichier de la base de données n'a pas pu être lu.",
      en: "The database file can't be read",
    },
  },
  NOT_SQLITE: {
    code: 'E0112',
    langs: {
      fr: "Ce fichier n'est pas une base de données SQLite.",
      en: 'This file is not a SQLite database',
    },
  },
  WRONG_ENGINE: {
    code: 'E0114',
    langs: {
      fr: 'Ce serveur utilise un autre moteur : choisissez-le.',
      en: 'This server runs another engine: choose it instead',
    },
  },
  PASSWORD_NEEDED: {
    code: 'E0113',
    langs: {
      fr: "Saisissez à nouveau le mot de passe : l'hôte, le port ou le mode SSL a changé.",
      en: 'Enter the password again: the host, the port or the SSL mode changed',
    },
  },
  PASSWORD_UNREADABLE: {
    code: 'E0108',
    langs: {
      fr: 'Le mot de passe enregistré est illisible avec cette clé : restaurez secret.key ou saisissez à nouveau le mot de passe.',
      en: "The saved password can't be read with this key: restore secret.key or enter the password again",
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Database>;

const BACKUP = {
  PODMAN_MISSING: {
    code: 'E0207',
    langs: {
      fr: "Podman n'est pas installé.",
      en: 'Podman is not installed',
    },
  },
  PODMAN_UNAVAILABLE: {
    code: 'E0210',
    langs: {
      fr: 'Podman ne répond pas.',
      en: 'Podman does not answer',
    },
  },
  TEST_TOO_LONG: {
    code: 'E0209',
    langs: {
      fr: 'Le test de restauration a pris trop de temps.',
      en: 'The restore test took too long',
    },
  },
  TEST_INTERRUPTED: {
    code: 'E0208',
    langs: {
      fr: "Le démon s'est arrêté pendant le test de restauration.",
      en: 'The daemon stopped during the restore test',
    },
  },
  RUNNING: {
    code: 'E0201',
    langs: {
      fr: 'Une sauvegarde de cette base de données est en cours.',
      en: 'A backup of this database is running',
    },
  },
  TOOL_MISSING: {
    code: 'E0202',
    langs: {
      fr: "L'outil de sauvegarde n'est pas installé et n'a pas pu être téléchargé.",
      en: 'The backup tool is not installed, and could not be downloaded',
    },
  },
  RIGHTS_MISSING: {
    code: 'E0213',
    langs: {
      fr: "L'utilisateur n'a pas les droits pour tout sauvegarder.",
      en: 'Parts of the database would be missing: this user needs more rights',
    },
  },
  TOOL_FAILED: {
    code: 'E0204',
    langs: {
      fr: 'La sauvegarde a échoué.',
      en: 'The backup failed',
    },
  },
  INTERRUPTED: {
    code: 'E0205',
    langs: {
      fr: "Le démon s'est arrêté pendant la sauvegarde.",
      en: 'The daemon stopped during the backup',
    },
  },
  STALLED: {
    code: 'E0206',
    langs: {
      fr: 'La sauvegarde a été arrêtée : le serveur ne répond plus.',
      en: 'The backup was stopped: the server sent nothing for',
    },
  },
  FOLDER_PATH_INCOMPLETE: {
    code: 'E0211',
    langs: {
      fr: 'Indiquez le chemin complet du dossier des sauvegardes.',
      en: 'Give the full path of the backup folder',
    },
  },
  FOLDER_UNAVAILABLE: {
    code: 'E0212',
    langs: {
      fr: "Impossible d'écrire dans le dossier des sauvegardes.",
      en: "The backup folder does not exist, or can't be written to",
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Backup>;

const TAG = {
  NOT_FOUND: {
    code: 'E0301',
    langs: {
      fr: 'Étiquette introuvable : elle a peut-être été supprimée.',
      en: 'Tag not found',
    },
  },
  NAME_TAKEN: {
    code: 'E0302',
    langs: {
      fr: 'Une étiquette porte déjà ce nom.',
      en: 'A tag already has this name',
    },
  },
  IN_USE: {
    code: 'E0303',
    langs: {
      fr: 'Des bases de données utilisent encore cette étiquette.',
      en: 'This tag is still used by',
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Tag>;

const SCHEDULE = {
  NOT_FOUND: {
    code: 'E0401',
    langs: {
      fr: "Cette base de données n'a pas de sauvegarde planifiée.",
      en: 'This database has no schedule',
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Schedule>;

const CLIENT = {
  NOT_FOUND: {
    code: 'E0501',
    langs: {
      fr: 'Client introuvable : il a peut-être été supprimé.',
      en: 'Client not found',
    },
  },
  NAME_TAKEN: {
    code: 'E0502',
    langs: {
      fr: 'Un client porte déjà ce nom.',
      en: 'A client already has this name',
    },
  },
  IN_USE: {
    code: 'E0503',
    langs: {
      fr: 'Vous utilisez ce client : supprimez-le depuis un autre.',
      en: 'You are using this client: remove it from another one',
    },
  },
  TOKEN_INVALID: {
    code: 'E0504',
    langs: {
      fr: 'Ce jeton est faux ou a déjà servi : créez-en un nouveau.',
      en: 'This token is wrong or was already used: make a new one',
    },
  },
  TOKEN_EXPIRED: {
    code: 'E0505',
    langs: {
      fr: 'Ce jeton a expiré : créez-en un nouveau.',
      en: 'This token has expired: make a new one',
    },
  },
} as const satisfies DomainErrors<ErrorCodesPrefix.Client>;

export const ERRORS = {
  General: GENERAL,
  Database: DATABASE,
  Backup: BACKUP,
  Tag: TAG,
  Schedule: SCHEDULE,
  Client: CLIENT,
} as const;
