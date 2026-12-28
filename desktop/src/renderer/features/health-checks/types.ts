import type { HealthCheckStatus } from '@backini/shared';
import type {
  DatabaseResponse,
  HealthCheckResponse,
} from '@backini/shared/api';

/** Values of the inputs, dates in local time; empty for no limit. */
export interface HealthChecksFilter {
  from: string;
  to: string;
  status: HealthCheckStatus | '';
}

export interface HealthChecksPageProps {
  database: DatabaseResponse;
  onBack: () => void;
}

export interface HealthChecksTableProps {
  checks: HealthCheckResponse[];
}

export interface PagerProps {
  page: number;
  total: number;
  isLoading: boolean;
  onChange: (page: number) => void;
}
