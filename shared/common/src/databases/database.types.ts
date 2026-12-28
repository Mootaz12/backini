export interface DatabaseEngineInfo {
  label: string;
  /** 0 when there is no server. */
  defaultPort: number;
  /** The database is a file of the daemon's computer. */
  isFile: boolean;
  /** Of a database's name, or path. */
  nameMaxLength: number;
  userMaxLength: number;
}
