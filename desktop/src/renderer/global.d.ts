import type { BackiniBridge } from '../bridge/bridge.types';

declare global {
  /** Set by Vite. */
  const __VERSION__: string;

  interface Window {
    backini: BackiniBridge;
  }
}
