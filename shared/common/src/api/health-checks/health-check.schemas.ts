import dayjs from 'dayjs';
import { z } from 'zod';
import { HealthCheckStatus } from '../../health-checks/health-check-status.enum';

/** Whether the daemon could log in to a database, at `createdAt`. */
export const HealthCheckResponseSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  databaseId: z.uuid(),
  isUp: z.boolean(),
  durationMs: z.int().nullable(),
  error: z.string().nullable(),
});
export type HealthCheckResponse = z.infer<typeof HealthCheckResponseSchema>;

/** Query of GET /databases/:id/health-checks; both ends included. */
export const HealthChecksQuerySchema = z
  .strictObject({
    from: z.iso.datetime({ offset: true }).optional(),
    to: z.iso.datetime({ offset: true }).optional(),
    status: z.enum(HealthCheckStatus).optional(),
    page: z.coerce.number().int().min(1).default(1),
  })
  .refine(({ from, to }) => !from || !to || !dayjs(to).isBefore(from), {
    path: ['to'],
    message: 'The end of the range is before its start',
  });

/** What a client sends. */
export type HealthChecksQuery = Partial<
  z.output<typeof HealthChecksQuerySchema>
>;

/** One page of a database's checks, newest first. */
export const HealthChecksPageResponseSchema = z.object({
  items: z.array(HealthCheckResponseSchema),
  total: z.int(),
});
export type HealthChecksPageResponse = z.infer<
  typeof HealthChecksPageResponseSchema
>;
