import type { BackupManagerBridge } from '../bridge/bridge.types';

declare global {
  interface Window {
    backupManager: BackupManagerBridge;
  }
}
