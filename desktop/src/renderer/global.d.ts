import type { BackupManagerBridge } from '../bridge/bridge.types';

declare global {
  /** Set by Vite. */
  const __VERSION__: string;

  interface Window {
    backupManager: BackupManagerBridge;
  }
}
