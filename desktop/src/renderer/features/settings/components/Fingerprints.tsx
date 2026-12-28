import { formatFingerprint } from '@backup-manager/shared';
import type { ConnectionProps } from '../types';

/** To compare by eye with what the other side shows. */
export function Fingerprints({
  connection: { clientFingerprint = '', daemonFingerprint = '' },
}: ConnectionProps) {
  return (
    <details className="settings-details">
      <summary>Details</summary>
      <p>Each side recognises the other by the fingerprint of its key.</p>
      <dl>
        <dt>This app</dt>
        <dd>{formatFingerprint(clientFingerprint)}</dd>
        <dt>Daemon</dt>
        <dd>{formatFingerprint(daemonFingerprint)}</dd>
      </dl>
    </details>
  );
}
