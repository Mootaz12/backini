/** How to reach a daemon. */
export interface DaemonConnection {
  /** With its `/api`. */
  url: string;
  /** One that shows who the client is; the usual one by default. */
  fetch?: typeof fetch;
}
