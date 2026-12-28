import type { ConnectionProps } from '../types';
import { ConnectionForm } from './ConnectionForm';
import '../settings.css';

/** The first page of the app, until a daemon knows it. */
export function ConnectPage({ connection }: ConnectionProps) {
  return (
    <main className="detail-page">
      <h1>Connect to a daemon</h1>
      {connection.isKeyUnreadable && (
        <p className="detail-page-error" role="alert">
          The key of this app can’t be read from the system keyring. Unlock the
          keyring and open the app again, or connect with a new token.
        </p>
      )}
      <p>
        On the computer of the daemon, run{' '}
        <code>backini token &quot;My laptop&quot;</code>, or add a client in the
        Settings of an app that manages the clients. Then paste the token here.
      </p>
      <ConnectionForm connection={connection} />
    </main>
  );
}
