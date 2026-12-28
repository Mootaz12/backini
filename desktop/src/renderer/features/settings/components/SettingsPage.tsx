import { DetailPage } from '@/components';
import { useConnection } from '../hooks';
import type { SettingsPageProps } from '../types';
import { ClientsSection } from './ClientsSection';
import { ConnectionForm } from './ConnectionForm';
import { Fingerprints } from './Fingerprints';
import '../settings.css';

export function SettingsPage({ onBack }: SettingsPageProps) {
  const { data: connection } = useConnection();

  return (
    <DetailPage title="Settings" onBack={onBack}>
      {connection && (
        <>
          <section className="settings-section" aria-label="Daemon">
            <h2>Daemon</h2>
            <ConnectionForm connection={connection} />
            <Fingerprints connection={connection} />
          </section>
          <section className="settings-section" aria-label="Clients">
            <h2>Clients</h2>
            <ClientsSection connection={connection} />
          </section>
        </>
      )}
    </DetailPage>
  );
}
