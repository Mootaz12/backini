import { useState } from 'react';
import { Button } from '@/components';
import { useSchedules } from '../hooks';
import type { ScheduleSectionProps } from '../types';
import { ScheduleForm } from './ScheduleForm';
import { ScheduleSummary } from './ScheduleSummary';
import '../schedules.css';

/** When a database is backed up. */
export function ScheduleSection({ databaseId }: ScheduleSectionProps) {
  const { data: schedules, error } = useSchedules();
  const [isEditing, setIsEditing] = useState(false);
  /* The next buttons take the focus of what they replace. */
  const [takesFocus, setTakesFocus] = useState(false);
  const schedule = schedules?.find((other) => other.databaseId === databaseId);

  const close = () => {
    setIsEditing(false);
    setTakesFocus(true);
  };

  return (
    <section className="schedule" aria-label="Schedule">
      <h2>Schedule</h2>
      {error && (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      )}
      {isEditing && (
        <ScheduleForm
          databaseId={databaseId}
          schedule={schedule}
          onClose={close}
        />
      )}
      {!isEditing && schedule && (
        <ScheduleSummary
          schedule={schedule}
          autoFocus={takesFocus}
          onEdit={() => setIsEditing(true)}
          onRemoving={() => setTakesFocus(true)}
        />
      )}
      {!isEditing && schedules && !schedule && (
        <>
          <p className="schedule-next">Only backed up when you ask.</p>
          <Button autoFocus={takesFocus} onClick={() => setIsEditing(true)}>
            Schedule backups
          </Button>
        </>
      )}
    </section>
  );
}
