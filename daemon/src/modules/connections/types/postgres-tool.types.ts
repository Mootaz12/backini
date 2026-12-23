export interface PostgresTool {
  major: number;
  /** Of pg_dump. */
  path: string;
  /** Folder of the libpq downloaded with it. */
  libraries?: string;
}
