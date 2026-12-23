export enum BridgeChannel {
  ListDatabases = 'databases:list',
  CreateDatabase = 'databases:create',
  UpdateDatabase = 'databases:update',
  DeleteDatabase = 'databases:delete',
  ListHealthChecks = 'health-checks:list',
  ListLatestHealthChecks = 'health-checks:latest',
  TestConnection = 'databases:test',
  TestSavedConnection = 'databases:test-saved',
}

/** From the main process to the pages: a DaemonEvent. */
export const DAEMON_EVENT_CHANNEL = 'daemon:event';
