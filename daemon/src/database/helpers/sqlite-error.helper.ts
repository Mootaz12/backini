import { QueryFailedError } from 'typeorm';

/** Whether a query failed on a unique index. */
export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE';
