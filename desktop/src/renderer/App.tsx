import { ConnectPage } from '@/features/settings/components';
import { useConnection } from '@/features/settings/hooks';
import { UpdateButton } from '@/features/updates/components';
import { APP_VERSION } from './constants';
import { Pages } from './Pages';

export function App() {
  const { data: connection } = useConnection();

  return (
    <>
      <div className="app-version">
        <p>{APP_VERSION}</p>
        <UpdateButton />
      </div>
      {connection?.isJoined && <Pages />}
      {connection?.isJoined === false && (
        <ConnectPage connection={connection} />
      )}
    </>
  );
}
