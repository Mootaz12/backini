import { Button, ButtonVariant, DataTable, TagBadge } from '@/components';
import type { TagsTableProps } from '../types';

export function TagsTable({
  tags,
  isSaving,
  onEdit,
  onRemove,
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
