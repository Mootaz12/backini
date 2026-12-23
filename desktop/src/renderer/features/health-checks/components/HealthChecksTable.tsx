import dayjs from 'dayjs';
import { DATE_TIME_FORMAT } from '@backup-manager/shared';
import type { HealthChecksTableProps } from '../types';

export function HealthChecksTable({ checks }: HealthChecksTableProps) {
  return (
    <table className="health-checks-table" aria-label="Health checks">
      <thead>
        <tr>
          <th>Checked at</th>
          <th>Status</th>
          <th>Time taken</th>
          <th>Reason</th>
        </tr>
      </thead>
      <tbody>
        {checks.map((check) => (
          <tr key={check.id}>
            <td>{dayjs(check.createdAt).format(DATE_TIME_FORMAT)}</td>
            <td className="health-checks-status" data-up={check.isUp}>
              {check.isUp ? 'Up' : 'Down'}
            </td>
            <td>{check.durationMs !== null && `${check.durationMs} ms`}</td>
            <td>{check.error}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
