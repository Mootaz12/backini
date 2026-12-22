export enum BridgeChannel {
  ListDatabases = 'databases:list',
  CreateDatabase = 'databases:create',
  UpdateDatabase = 'databases:update',
  DeleteDatabase = 'databases:delete',
  TestConnection = 'databases:test',
  TestSavedConnection = 'databases:test-saved',
}
