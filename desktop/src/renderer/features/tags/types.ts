import type { CreateTagRequest, TagResponse } from '@backup-manager/shared/api';

export type TagFormValues = CreateTagRequest;

export interface TagsPageProps {
  onBack: () => void;
}

export interface TagFormProps {
  /** The tag to edit; absent to add one. */
  tag?: TagResponse;
  /** Saved or cancelled. */
  onClose: () => void;
}

export interface TagsTableProps {
  tags: TagResponse[];
  /** A save is running: the form can't be replaced. */
  isSaving: boolean;
  onEdit: (tag: TagResponse) => void;
  onDelete: (tag: TagResponse) => void;
}

export interface DeleteTagDialogProps {
  tag: TagResponse;
  onDeleted: () => void;
  onClose: () => void;
}
