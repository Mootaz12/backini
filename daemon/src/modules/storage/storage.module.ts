import { Module } from '@nestjs/common';
import { LocalStorage } from '@storage/adapters/local.storage';
import { BackupStorage } from '@storage/types/backup-storage';

@Module({
  providers: [{ provide: BackupStorage, useClass: LocalStorage }],
  exports: [BackupStorage],
})
export class StorageModule {}
