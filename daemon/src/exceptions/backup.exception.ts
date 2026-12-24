import { HttpStatus } from '@nestjs/common';
import {
  ERRORS,
  type ErrorCode,
  type ErrorEntry,
} from '@backup-manager/shared';
import { ServiceException } from '@backup-manager/nest-shared';

export class BackupRunningException extends ServiceException {
  constructor(databaseName: string) {
    super(ERRORS.Backup.RUNNING, HttpStatus.CONFLICT, databaseName);
  }
}

export class DockerUnavailableException extends ServiceException {
  constructor(detail: string) {
    super(
      ERRORS.Backup.DOCKER_UNAVAILABLE,
      HttpStatus.UNPROCESSABLE_ENTITY,
      detail,
    );
  }
}

/** The database's own tool could not back it up. */
export class BackupFailedException extends ServiceException {
  constructor(error: ErrorEntry<ErrorCode>, detail?: string) {
    super(error, HttpStatus.UNPROCESSABLE_ENTITY, detail);
  }
}

/** Backups can't be saved in the folder the user chose. */
export class BackupFolderException extends ServiceException {
  constructor(error: ErrorEntry<ErrorCode>, folder: string) {
    super(error, HttpStatus.UNPROCESSABLE_ENTITY, folder);
  }
}
