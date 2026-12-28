import { useState } from 'react';
import {
  HEALTH_CHECKS_KEPT_DAYS,
  HEALTH_CHECKS_PAGE_SIZE,
} from '@backini/shared';
import { DetailPage, Field, FieldType, FilterBar, Pager } from '@/components';
import {
  ALL_HEALTH_CHECKS,
  MAX_DATE_INPUT,
  STATUS_OPTIONS,
} from '../constants';
import { toQuery } from '../helpers';
import { useHealthChecks } from '../hooks';
import type { HealthChecksPageProps, HealthChecksFilter } from '../types';
import { HealthChecksTable } from './HealthChecksTable';
import '../health-checks.css';

export function HealthChecksPage({ database, onBack }: HealthChecksPageProps) {
  const [filter, setFilter] = useState(ALL_HEALTH_CHECKS);
  const [page, setPage] = useState(1);
  const { data, error, isPending, isPlaceholderData } = useHealthChecks(
    database.id,
    toQuery(filter, page),
  );
  const lastPage = Math.ceil((data?.total ?? 0) / HEALTH_CHECKS_PAGE_SIZE);
  // The oldest checks can be removed meanwhile.
  if (!isPlaceholderData && lastPage && page > lastPage) setPage(lastPage);
  const isFiltered = Boolean(filter.from || filter.to || filter.status);

  const changeFilter = (patch: Partial<HealthChecksFilter>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  return (
    <DetailPage
      title={`Health checks of ${database.name}`}
      note={`Health checks are kept for ${HEALTH_CHECKS_KEPT_DAYS} days.`}
      onBack={onBack}
    >
      <FilterBar
        isFiltered={isFiltered}
        onClear={() => changeFilter(ALL_HEALTH_CHECKS)}
      >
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
      </FilterBar>
      {error && (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      )}
      {isPending && <p className="detail-page-empty">Loading…</p>}
      {!error && data?.total === 0 && (
        <p className="detail-page-empty">
          {isFiltered ? 'No health checks match.' : 'Not checked yet.'}
        </p>
      )}
      {!error && Boolean(data?.total) && (
        <div className="health-checks-list">
          <HealthChecksTable checks={data?.items ?? []} />
          <Pager
            page={page}
            pageSize={HEALTH_CHECKS_PAGE_SIZE}
            total={data?.total ?? 0}
            isLoading={isPlaceholderData}
            onChange={setPage}
          />
        </div>
      )}
    </DetailPage>
  );
}
