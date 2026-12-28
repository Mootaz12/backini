import { ConnectPage } from '@/features/settings/components';
import { useConnection } from '@/features/settings/hooks';
import { Pages } from './Pages';
import { Sidebar } from './Sidebar';

export function App() {
  const { data: connection } = useConnection();
  if (connection?.isJoined) return <Pages />;

  return (
    <div className="app">
      <Sidebar />
      <div className="app-content">
        {connection && <ConnectPage connection={connection} />}
      </div>
    </div>
  );
}
