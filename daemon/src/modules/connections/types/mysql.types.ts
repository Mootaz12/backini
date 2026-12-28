export interface MysqlDetails {
  version: string;
  lowerCaseNames: number;
  charset: string;
  collation: string;
}

export interface MysqlSession {
  details: MysqlDetails;
  /** Rights of the user, as the server words them. */
  grants: string[];
  /** The server and the SSL mode allow it. */
  isSsl: boolean;
}

export interface MysqlFamily {
  /** Of the official images. */
  repository: string;
  /** Program of the server. */
  server: string;
  tool: string;
  dumpArgs: string;
  /** Command of the images. */
  client: string;
  /** Lines of the option file. */
  withSsl: string[];
  withoutSsl: string[];
}
