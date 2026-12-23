import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import {
  CRON_MAX_LENGTH,
  type DailySchedule,
  nextRun,
  WEEKDAYS,
} from '@backup-manager/shared';
import { Button, ButtonVariant, Field, FieldType } from '@/components';
import { MODE_OPTIONS } from '../constants';
import {
  formatRun,
  toCron,
  toFormValues,
  withDaily,
  withMode,
} from '../helpers';
import { useSaveSchedule } from '../hooks';
import { ScheduleMode, type ScheduleFormProps } from '../types';

export function ScheduleForm({
  databaseId,
  schedule,
  onClose,
}: ScheduleFormProps) {
  const [values, setValues] = useState(() => toFormValues(schedule));
  const save = useSaveSchedule(databaseId);
  const form = useRef<HTMLFormElement>(null);
  const cron = toCron(values);
  const next = nextRun(cron);
  const problem =
    values.mode === ScheduleMode.Cron
      ? 'Use 5 parts that can run, like 0 3 * * 1-5.'
      : 'Set a time like 03:00, and leave at least one day.';

  useEffect(() => form.current?.focus(), []);

  const change = (patch: Partial<DailySchedule>) =>
    setValues((current) => withDaily(current, patch));

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    save.mutate({ cron }, { onSuccess: onClose });
  };

  return (
    <form
      ref={form}
      tabIndex={-1}
      className="schedule-form"
      aria-label="Schedule"
      onSubmit={submit}
      onKeyDown={(e) => e.key === 'Escape' && !save.isPending && onClose()}
    >
      <Field
        label="Back up"
        type={FieldType.Radio}
        options={MODE_OPTIONS}
        value={values.mode}
        onChange={(mode) => setValues(withMode(values, mode))}
      />
      {values.mode === ScheduleMode.Daily ? (
        <>
          <Field
            label="At"
            type={FieldType.Time}
            required
            value={values.time}
            onChange={(time) => change({ time })}
          />
          <fieldset className="field">
            <legend>Except on</legend>
            <div className="field-options">
              {WEEKDAYS.map(({ day, label }) => (
                <Field
                  key={day}
                  label={label}
                  type={FieldType.Checkbox}
                  value={values.exceptDays.includes(day)}
                  onChange={(isExcepted) =>
                    change({
                      exceptDays: isExcepted
                        ? [...values.exceptDays, day]
                        : values.exceptDays.filter((other) => other !== day),
                    })
                  }
                />
              ))}
            </div>
          </fieldset>
        </>
      ) : (
        <Field
          label="Expression"
          required
          placeholder="0 3 * * 1-5"
          maxLength={CRON_MAX_LENGTH}
          value={values.cron}
          onChange={(expression) => setValues({ ...values, cron: expression })}
        />
      )}
      <p className="schedule-next" role="status">
        {next ? `Next: ${formatRun(next)}` : problem}
      </p>
      {save.error && (
        <p className="detail-page-error" role="alert">
          {save.error.message}
        </p>
      )}
      <div className="schedule-actions">
        <Button
          type="submit"
          variant={ButtonVariant.Primary}
          disabled={!next}
          isBusy={save.isPending}
        >
          Save schedule
        </Button>
        <Button isBusy={save.isPending} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
