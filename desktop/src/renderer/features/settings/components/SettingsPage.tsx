import { DetailPage } from '@/components';
import { useConnection } from '../hooks';
import { ConnectionForm } from './ConnectionForm';
import { Fingerprints } from './Fingerprints';
import '../settings.css';

export function SettingsPage() {
  const { data: connection } = useConnection();

  return (
    <DetailPage
      title="Settings"
      note="Choose which daemon to connect to, local or remote."
    >
      {connection && (
        <>
          <ConnectionForm connection={connection} />
          <Fingerprints connection={connection} />
        </>
      )}
    </DetailPage>
  );
}
