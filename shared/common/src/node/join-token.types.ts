/** What a token holds. */
export interface JoinToken {
  /** Of the daemon: the client refuses any other. */
  fingerprint: string;
  /** Lets one client join. */
  secret: string;
}
