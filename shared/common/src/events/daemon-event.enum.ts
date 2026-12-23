/** What changed in the daemon, sent to its clients by GET /events. */
export enum DaemonEvent {
  Databases = 'databases',
  HealthChecks = 'health-checks',
}
