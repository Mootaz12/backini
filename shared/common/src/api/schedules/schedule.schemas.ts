import { z } from 'zod';
import { CRON_MAX_LENGTH } from '../../schedules/schedules.constants';
import { nextRun } from '../../schedules/schedules.cron';

/** Body of PUT /databases/:id/schedule. */
export const SaveScheduleRequestSchema = z.object({
  cron: z
    .string()
    .trim()
    .max(CRON_MAX_LENGTH)
    .refine((cron) => nextRun(cron) !== null, {
      message: 'Use a cron expression with 5 parts, like "0 3 * * 1-5"',
    })
    .meta({
      description: "Minute, hour, day, month, weekday; the computer's time.",
      example: '0 3 * * 1-5',
    }),
});
export type SaveScheduleRequest = z.infer<typeof SaveScheduleRequestSchema>;

/** Body of PATCH /databases/:id/schedule. */
export const PauseScheduleRequestSchema = z.object({ isPaused: z.boolean() });

export const ScheduleResponseSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  databaseId: z.uuid(),
  cron: z.string(),
  isPaused: z.boolean(),
  /** Null while paused. */
  nextRunAt: z.iso.datetime().nullable(),
});
export type ScheduleResponse = z.infer<typeof ScheduleResponseSchema>;
