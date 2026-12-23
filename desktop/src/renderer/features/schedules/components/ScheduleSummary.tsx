import { useState } from 'react';
import { describeCron } from '@backup-manager/shared';
import { Button, ButtonVariant } from '@/components';
import { formatRun } from '../helpers';
import { usePauseSchedule } from '../hooks';
import type { ScheduleSummaryProps } from '../types';
import { RemoveScheduleDialog } from './RemoveScheduleDialog';

export function ScheduleSummary({
  schedule: { databaseId, cron, isPaused, nextRunAt },
  autoFocus,
  onEdit,
  onRemoving,
}: ScheduleSummaryProps) {
  const pause = usePauseSchedule(databaseId);
  const [isRemoving, setIsRemoving] = useState(false);

  return (
    <>
      <p>{describeCron(cron)}</p>
      <p className="schedule-next">
        {nextRunAt ? `Next: ${formatRun(nextRunAt)}` : 'Paused'}
      </p>
      <div className="schedule-actions">
        <Button autoFocus={autoFocus} onClick={onEdit}>
          Change
        </Button>
        <Button
          isBusy={pause.isPending}
          onClick={() => pause.mutate(!isPaused)}
        >
          {isPaused ? 'Resume' : 'Pause'}
        </Button>
        <Button
          variant={ButtonVariant.Quiet}
          onClick={() => {
            onRemoving();
            setIsRemoving(true);
          }}
        >
          Remove
        </Button>
      </div>
      {pause.error && (
        <p className="detail-page-error" role="alert">
          {pause.error.message}
        </p>
      )}
      {isRemoving && (
        <RemoveScheduleDialog
          databaseId={databaseId}
          onClose={() => setIsRemoving(false)}
        />
      )}
    </>
  );
}
