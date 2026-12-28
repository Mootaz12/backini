import { useState } from 'react';
import { outcomeOf } from '@backup-manager/shared';
import { DetailPage, Field, FieldType } from '@/components';
import { useDatabases } from '@/features/databases/hooks';
import { toOutcomeOptions } from '../helpers';
import { useAllBackups } from '../hooks';
import type { AllBackupsPageProps, OutcomeFilter } from '../types';
import { BackupsTable } from './BackupsTable';
import '../backups.css';

export function AllBackupsPage({ onBack }: AllBackupsPageProps) {
  const [outcome, setOutcome] = useState<OutcomeFilter>('');
  const { data: databases } = useDatabases();
  const { data: backups = [], error, isPending } = useAllBackups();
  const shown = backups.filter(
    (backup) => !outcome || outcomeOf(backup) === outcome,
  );

  return (
    <DetailPage title="All backups" onBack={onBack}>
      {!error && !isPending && (
        <Field
          label="Show"
          type={FieldType.Radio}
          options={toOutcomeOptions(backups)}
          value={outcome}
          onChange={setOutcome}
        />
      )}
      {error && (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      )}
      {isPending && <p className="detail-page-empty">Loading…</p>}
      {!error && !isPending && !shown.length && (
        <p className="detail-page-empty">
          {backups.length ? 'No backups match.' : 'No backups yet.'}
        </p>
      )}
      {!error && Boolean(shown.length) && (
        <BackupsTable backups={shown} databases={databases ?? []} />
      )}
    </DetailPage>
  );
}
