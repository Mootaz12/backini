export interface ServerDetails {
  /** "17.12", then maybe who packaged it. */
  version: string;
  encoding: string;
  roles: string[];
  locale: DatabaseLocale;
}

/** Columns of pg_database; the last ones depend on the version. */
export interface DatabaseLocale {
  datcollate: string;
  datctype: string;
  datlocprovider?: string;
  daticulocale?: string | null;
  datlocale?: string | null;
}
