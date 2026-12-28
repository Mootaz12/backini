export interface Update {
  version: string;
  url: string;
  sha256: string;
}

/** Runs a command as root, and rejects when it fails. */
export type RunAsRoot = (command: string[]) => Promise<void>;
