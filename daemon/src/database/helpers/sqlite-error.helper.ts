import { QueryFailedError } from 'typeorm';

const hasCode = (error: unknown, code: string): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === code;

/** Whether a query failed on a unique index. */
export const isUniqueViolation = (error: unknown): boolean =>
  hasCode(error, 'SQLITE_CONSTRAINT_UNIQUE');

/** Whether a query failed because the row it refers to is gone. */
export const isForeignKeyViolation = (error: unknown): boolean =>
  hasCode(error, 'SQLITE_CONSTRAINT_FOREIGNKEY');
