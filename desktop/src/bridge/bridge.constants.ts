export enum BridgeChannel {
  ListDatabases = 'databases:list',
  CreateDatabase = 'databases:create',
  UpdateDatabase = 'databases:update',
  DeleteDatabase = 'databases:delete',
  ListHealthChecks = 'health-checks:list',
  ListLatestHealthChecks = 'health-checks:latest',
  ListTags = 'tags:list',
  CreateTag = 'tags:create',
  UpdateTag = 'tags:update',
  DeleteTag = 'tags:delete',
  PrepareBackupTool = 'backup-tools:prepare',
  ListSchedules = 'schedules:list',
  SaveSchedule = 'schedules:save',
  PauseSchedule = 'schedules:pause',
  DeleteSchedule = 'schedules:delete',
  ListBackups = 'backups:list',
  StartBackup = 'backups:start',
  ListTestImages = 'test-images:list',
  TestConnection = 'databases:test',
  TestSavedConnection = 'databases:test-saved',
}

/** From the main process to the pages: a DaemonEvent. */
export const DAEMON_EVENT_CHANNEL = 'daemon:event';
