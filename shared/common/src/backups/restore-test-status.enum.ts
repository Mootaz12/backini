/** Of restoring a backup in a throwaway server. */
export enum RestoreTestStatus {
  /** Or waiting for its turn. */
  Running = 'running',
  Passed = 'passed',
  Failed = 'failed',
  /** It could not be tested: that says nothing of the backup. */
  Skipped = 'skipped',
}
