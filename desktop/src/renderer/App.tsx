import { useState } from 'react';
import { DatabasesPage } from '@/features/databases/components';
import { useDatabases } from '@/features/databases/hooks';
import { HealthChecksPage } from '@/features/health-checks/components';
import { useDaemonEvents } from './hooks';

export function App() {
  useDaemonEvents();
  const { data: databases } = useDatabases();
  const [checkedId, setCheckedId] = useState<string>();
  const checked = databases?.find(({ id }) => id === checkedId);

  return (
    <>
      {/* Hidden, not removed: an open form keeps what was typed. */}
      <div hidden={Boolean(checked)}>
        <DatabasesPage onShowHealth={({ id }) => setCheckedId(id)} />
      </div>
      {checked && (
        <HealthChecksPage
          key={checked.id}
          database={checked}
          onBack={() => setCheckedId(undefined)}
        />
      )}
    </>
  );
}
