import type { HealthCheck } from '@health-checks/entities/health-check.entity';

export type HealthCheckResult = Pick<
  HealthCheck,
  'isUp' | 'durationMs' | 'error'
>;
