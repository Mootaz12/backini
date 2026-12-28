import dayjs from 'dayjs';
import { MINUTE_FORMAT, UNKNOWN } from '@backini/shared';
import { Button, ButtonVariant, DataTable, TagBadge } from '@/components';
import { TAGS_PAGE_SIZE } from '../constants';
import type { TagsTableProps } from '../types';

export function TagsTable({
  tags,
  addedId,
  isSaving,
  onEdit,
  onRemove,
}: TagsTableProps) {
  return (
    <DataTable
      label="Tags"
      pageSize={TAGS_PAGE_SIZE}
      addedId={addedId}
      columns={['Tag', 'Color', 'Created at', 'Created by', 'Actions']}
      rows={tags.map((tag) => ({
        id: tag.id,
        cells: [
          <TagBadge name={tag.name} color={tag.color} />,
          tag.color,
          dayjs(tag.createdAt).format(MINUTE_FORMAT),
          <span className="data-table-text">{tag.createdBy ?? UNKNOWN}</span>,
          <div className="data-table-actions">
            <Button
              aria-label={`Edit ${tag.name}`}
              isBusy={isSaving}
              onClick={() => onEdit(tag)}
            >
              Edit
            </Button>
            <Button
              variant={ButtonVariant.Danger}
              aria-label={`Remove ${tag.name}`}
              isBusy={isSaving}
              onClick={() => onRemove(tag)}
            >
              Remove
            </Button>
          </div>,
        ],
      }))}
    />
  );
}
