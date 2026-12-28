import { useState } from 'react';
import { filterDatabases, outcomeOf } from '@backini/shared';
import { DetailPage, Field, FieldType, FilterBar } from '@/components';
import { DatabaseFilterFields } from '@/features/databases/components';
import { ALL_DATABASES } from '@/features/databases/constants';
import { usableFilter } from '@/features/databases/helpers';
import { useDatabases } from '@/features/databases/hooks';
import { toOutcomeOptions } from '../helpers';
import { useAllBackups } from '../hooks';
import type { OutcomeFilter } from '../types';
import { BackupsTable } from './BackupsTable';
import '../backups.css';

export function AllBackupsPage() {
  const [outcome, setOutcome] = useState<OutcomeFilter>('');
  const { data: databases = [] } = useDatabases();
  const [chosen, setFilter] = useState(ALL_DATABASES);
  const filter = usableFilter(databases, chosen);
  const isOfSome = Boolean(filter.name || filter.tag);
  const { data: backups = [], error, isPending } = useAllBackups();
  const ids = new Set(filterDatabases(databases, filter).map(({ id }) => id));
  const ofDatabases = isOfSome
    ? backups.filter(({ databaseId }) => ids.has(databaseId))
    : backups;
  const shown = ofDatabases.filter(
    (backup) => !outcome || outcomeOf(backup) === outcome,
  );

  return (
    <DetailPage title="All backups">
      {!error && !isPending && (
        <FilterBar
          isFiltered={isOfSome || Boolean(outcome)}
          onClear={() => {
            setFilter(ALL_DATABASES);
            setOutcome('');
          }}
        >
          <DatabaseFilterFields
            databases={databases}
            filter={filter}
            onChange={setFilter}
          />
          <Field
            label="Status"
            type={FieldType.Select}
            options={toOutcomeOptions(ofDatabases)}
            value={outcome}
            onChange={setOutcome}
          />
        </FilterBar>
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
        <BackupsTable
          key={`${outcome} ${filter.tag} ${filter.name}`}
          backups={shown}
          databases={databases}
        />
      )}
    </DetailPage>
  );
}
