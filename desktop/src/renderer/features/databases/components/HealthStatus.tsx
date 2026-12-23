import { healthText } from '../helpers';
import type { HealthStatusProps } from '../types';

export function HealthStatus({ health }: HealthStatusProps) {
  return (
    <p className="database-health" data-up={health?.isUp}>
      {healthText(health)}
    </p>
  );
}
