import { SslMode } from '@backup-manager/shared';

/** What a file has in the columns of a server. */
export const NO_SERVER = {
  host: '',
  port: 0,
  username: '',
  password: null,
  // For when it is changed to a server.
  sslMode: SslMode.Prefer,
};

/** Where a password goes, and how. */
export const SERVER_FIELDS = ['host', 'port', 'sslMode'] as const;
