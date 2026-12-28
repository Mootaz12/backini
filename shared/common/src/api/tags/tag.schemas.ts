import { z } from 'zod';
import {
  TAG_NAME_MAX_LENGTH,
  TAG_NAME_PATTERN,
} from '../../tags/tags.constants';

/** Body of POST /tags. */
export const CreateTagRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .max(TAG_NAME_MAX_LENGTH)
    .regex(TAG_NAME_PATTERN, 'Use lowercase letters, digits and dashes')
    .meta({
      description: 'Unique; part of the backup names.',
      example: 'prod',
    }),
  color: z
    .string()
    .toLowerCase()
    .regex(/^#[0-9a-f]{6}$/, 'Use a color like #ae2f28')
    .meta({ example: '#ae2f28' }),
});
export type CreateTagRequest = z.infer<typeof CreateTagRequestSchema>;

/** Body of PATCH /tags/:id. */
export const UpdateTagRequestSchema = CreateTagRequestSchema.partial();
export type UpdateTagRequest = z.infer<typeof UpdateTagRequestSchema>;

export const TagResponseSchema = CreateTagRequestSchema.extend({
  id: z.uuid(),
  /** The client that made it, if known. */
  createdBy: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type TagResponse = z.infer<typeof TagResponseSchema>;
