import { QueryFailedError } from 'typeorm';

const hasCode = (error: unknown, code: string): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === code;

/** Whether a query failed on a unique index. */
export const isUniqueViolation = (error: unknown): boolean =>
  hasCode(error, 'SQLITE_CONSTRAINT_UNIQUE');

/** The row it refers to is gone, or (RESTRICT) others refer to it. */
export const isForeignKeyViolation = (error: unknown): boolean =>
  hasCode(error, 'SQLITE_CONSTRAINT_FOREIGNKEY') ||
  hasCode(error, 'SQLITE_CONSTRAINT_TRIGGER');
