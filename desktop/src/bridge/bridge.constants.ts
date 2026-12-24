export enum BridgeChannel {
  ListDatabases = 'databases:list',
  CreateDatabase = 'databases:create',
  UpdateDatabase = 'databases:update',
  RemoveDatabase = 'databases:remove',
  ChooseFile = 'files:choose',
  GetDefaultFolder = 'folders:default',
  ChooseFolder = 'folders:choose',
  ListHealthChecks = 'health-checks:list',
  ListLatestHealthChecks = 'health-checks:latest',
  ListTags = 'tags:list',
  CreateTag = 'tags:create',
  UpdateTag = 'tags:update',
  RemoveTag = 'tags:remove',
  PrepareBackupTool = 'backup-tools:prepare',
  ListSchedules = 'schedules:list',
  SaveSchedule = 'schedules:save',
  PauseSchedule = 'schedules:pause',
  RemoveSchedule = 'schedules:remove',
  ListBackups = 'backups:list',
  ListAllBackups = 'backups:list-all',
  StartBackup = 'backups:start',
  ListTestImages = 'test-images:list',
  TestConnection = 'databases:test',
  TestSavedConnection = 'databases:test-saved',
}

/** From the main process to the pages: a DaemonEvent. */
export const DAEMON_EVENT_CHANNEL = 'daemon:event';
