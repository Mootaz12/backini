import { Button, ButtonVariant, DataTable, TagBadge } from '@/components';
import type { TagsTableProps } from '../types';

export function TagsTable({
  tags,
  isSaving,
  onEdit,
  onDelete,
}: TagsTableProps) {
  return (
    <DataTable
      label="Tags"
      columns={['Tag', 'Color', 'Actions']}
      rows={tags.map((tag) => ({
        id: tag.id,
        cells: [
          <TagBadge name={tag.name} color={tag.color} />,
          tag.color,
          <div className="tag-actions">
            <Button
              variant={ButtonVariant.Quiet}
              aria-label={`Edit ${tag.name}`}
              isBusy={isSaving}
              onClick={() => onEdit(tag)}
            >
              Edit
            </Button>
            <Button
              variant={ButtonVariant.Quiet}
              aria-label={`Delete ${tag.name}`}
              isBusy={isSaving}
              onClick={() => onDelete(tag)}
            >
              Delete
            </Button>
          </div>,
        ],
      }))}
    />
  );
}
