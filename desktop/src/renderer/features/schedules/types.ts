import type { DailySchedule } from '@backup-manager/shared';
import type { ScheduleResponse } from '@backup-manager/shared/api';

export enum ScheduleMode {
  Daily = 'daily',
  Cron = 'cron',
}

export interface ScheduleFormValues extends DailySchedule {
  mode: ScheduleMode;
  cron: string;
}

export interface ScheduleSectionProps {
  databaseId: string;
}

export interface ScheduleSummaryProps {
  schedule: ScheduleResponse;
  autoFocus: boolean;
  onEdit: () => void;
  onRemoving: () => void;
}

export interface ScheduleFormProps {
  databaseId: string;
  /** The schedule to change; absent to add one. */
  schedule?: ScheduleResponse;
  /** Saved or cancelled. */
  onClose: () => void;
}

export interface RemoveScheduleDialogProps {
  databaseId: string;
  onClose: () => void;
}
