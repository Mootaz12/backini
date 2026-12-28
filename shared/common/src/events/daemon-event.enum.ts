/** What changed in the daemon, sent to its clients by GET /events. */
export enum DaemonEvent {
  Databases = 'databases',
  Tags = 'tags',
  Backups = 'backups',
  Schedules = 'schedules',
  HealthChecks = 'health-checks',
  Clients = 'clients',
}
