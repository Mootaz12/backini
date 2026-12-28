import { DaemonEvent } from '@backini/shared';
import type { TagFormValues } from './types';

export const TAGS_QUERY_KEY = [DaemonEvent.Tags];

export const EMPTY_TAG_FORM: TagFormValues = { name: '', color: '#2b9a77' };

export const SAVE_TAG_MUTATION_KEY = ['save-tag'];

export const TAGS_PAGE_SIZE = 10;
