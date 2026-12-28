import type { BackupFailedException } from '@daemon-exceptions/backup.exception';

export interface ToolCommand {
  path: string;
  args: string[];
  environment: NodeJS.ProcessEnv;
  /** Given to its standard input. */
  input?: string;
  signal?: AbortSignal;
  maxSilenceMs: number;
  /** From what it complained about, or why it could not start. */
  toException: (
    messages: string,
    startError?: NodeJS.ErrnoException,
  ) => BackupFailedException;
}

/** A backup tool that runs in the image of its server. */
export interface ImageTool {
  /** The closest version first; the others if it does not exist. */
  images: string[];
  /** Written to $LOGIN: unlike an argument, nobody else can read it. */
  login: string;
  /** For `sh`; "$@" are the arguments. */
  script: string;
  args: string[];
  /** What to leave out of its messages. */
  noise: RegExp;
}
