import { useState } from 'react';
import { HEALTH_CHECKS_KEPT_DAYS } from '@backup-manager/shared';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import {
  ALL_HEALTH_CHECKS,
  MAX_DATE_INPUT,
  STATUS_OPTIONS,
} from '../constants';
import { toQuery } from '../helpers';
import { useHealthChecks } from '../hooks';
import type { HealthChecksPageProps, HealthChecksFilter } from '../types';
import { HealthChecksTable } from './HealthChecksTable';
import { Pager } from './Pager';
import '../health-checks.css';

export function HealthChecksPage({ database, onBack }: HealthChecksPageProps) {
  const [filter, setFilter] = useState(ALL_HEALTH_CHECKS);
  const [page, setPage] = useState(1);
  const { data, error, isPending, isPlaceholderData } = useHealthChecks(
    database.id,
    toQuery(filter, page),
  );
  const isFiltered = Boolean(filter.from || filter.to || filter.status);

  const changeFilter = (patch: Partial<HealthChecksFilter>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  return (
    <main className="health-checks-page">
      <Button autoFocus variant={ButtonVariant.Quiet} onClick={onBack}>
        ← Databases
      </Button>
      <h1>Health checks of {database.name}</h1>
      <p className="health-checks-kept">
        Kept for {HEALTH_CHECKS_KEPT_DAYS} days.
      </p>
      <div className="health-checks-filter" role="group" aria-label="Filter">
        <Field
          label="From"
          type={FieldType.DateTime}
          max={MAX_DATE_INPUT}
          value={filter.from}
          onChange={(from) => changeFilter({ from })}
        />
        <Field
          label="To"
          type={FieldType.DateTime}
          max={MAX_DATE_INPUT}
          value={filter.to}
          onChange={(to) => changeFilter({ to })}
        />
        <Field
          label="Status"
          type={FieldType.Select}
          options={STATUS_OPTIONS}
          value={filter.status}
          onChange={(status) => changeFilter({ status })}
        />
        <Button
          disabled={!isFiltered}
          onClick={() => changeFilter(ALL_HEALTH_CHECKS)}
        >
          Show all
        </Button>
      </div>
      {error && (
        <p className="health-checks-error" role="alert">
          {error.message}
        </p>
      )}
      {isPending && <p className="health-checks-empty">Loading…</p>}
      {!error && data?.total === 0 && (
        <p className="health-checks-empty">
          {isFiltered ? 'No health checks match.' : 'Not checked yet.'}
        </p>
      )}
      {!error && Boolean(data?.total) && (
        <>
          <HealthChecksTable checks={data?.items ?? []} />
          <Pager
            page={page}
            total={data?.total ?? 0}
            isLoading={isPlaceholderData}
            onChange={setPage}
          />
        </>
      )}
    </main>
  );
}
