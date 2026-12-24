import { BACKUPS_KEPT, BackupStatus } from '@backup-manager/shared';
import { Button, ButtonVariant, DetailPage } from '@/components';
import { ScheduleSection } from '@/features/schedules/components';
import { isBackingUp } from '../helpers';
import { useBackups, useStartBackup } from '../hooks';
import type { BackupsPageProps } from '../types';
import { BackupsTable } from './BackupsTable';
import '../backups.css';

export function BackupsPage({ database, onBack }: BackupsPageProps) {
  const { data: backups, error, isPending } = useBackups(database.id);
  const start = useStartBackup(database.id);
  const isRunning = isBackingUp(backups);
  const isDumping = backups?.some(
    ({ status }) => status === BackupStatus.Running,
  );
  const shownError = start.error ?? error;

  return (
    <DetailPage
      title={`Backups of ${database.name}`}
      note={`The last ${BACKUPS_KEPT} of each format are kept.`}
      onBack={onBack}
    >
      <ScheduleSection databaseId={database.id} />
      <Button
        variant={ButtonVariant.Primary}
        isBusy={isRunning || start.isPending}
        onClick={() => start.mutate()}
      >
        {isRunning ? (isDumping ? 'Backing up…' : 'Testing…') : 'Back up now'}
      </Button>
      {shownError && (
        <p className="detail-page-error" role="alert">
          {shownError.message}
        </p>
      )}
      {isPending && <p className="detail-page-empty">Loading…</p>}
      {!error && backups?.length === 0 && (
        <p className="detail-page-empty">No backups yet.</p>
      )}
      {!error && Boolean(backups?.length) && (
        <BackupsTable backups={backups ?? []} />
      )}
    </DetailPage>
  );
}
