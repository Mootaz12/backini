/** Whether an image that backups or their tests can use may be removed. */
export enum TestImageStatus {
  /** Only backini used it, and no database needs it now. */
  Safe = 'safe',
  /** It can be removed, but the next test downloads it again. */
  Needed = 'needed',
  /** A container uses it, running or not. */
  InUse = 'in-use',
  /** Something else than the daemon downloaded it. */
  NotOurs = 'not-ours',
}
