import { DaemonError } from '@backup-manager/shared/client';
import type { ConnectionInput } from '../bridge/bridge.types';

export function isConnectionInput(value: unknown): value is ConnectionInput {
  if (typeof value !== 'object' || value === null) return false;
  const { address, token } = value as Record<string, unknown>;
  return typeof address === 'string' && typeof token === 'string';
}

/** Sends nothing: no daemon knows this app yet. */
export const refuseToSend: typeof fetch = () =>
  Promise.reject(
    new Error('Not connected', {
      cause: new DaemonError('This app is not connected to a daemon yet'),
    }),
  );
