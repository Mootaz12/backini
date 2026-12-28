/** Error code format: E[XX][NN], XX the domain and NN the error. */
export enum ErrorCodesPrefix {
  General = 'E00',
  Database = 'E01',
  Backup = 'E02',
  Tag = 'E03',
  Schedule = 'E04',
  Client = 'E05',
}
