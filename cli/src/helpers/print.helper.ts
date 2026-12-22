import type { DatabaseResponse } from '@backup-manager/shared/api';

export function printDatabases(databases: DatabaseResponse[]): void {
  if (!databases.length) {
    console.log('No databases.');
    return;
  }
  const rows = databases.map((database) => [
    database.id,
    {
      name: database.name,
      engine: database.engine,
      host: database.host,
      port: database.port,
      database: database.databaseName,
      user: database.username,
      password: database.hasPassword ? 'yes' : 'no',
      ssl: database.sslMode,
    },
  ]);
  console.table(Object.fromEntries(rows));
}
