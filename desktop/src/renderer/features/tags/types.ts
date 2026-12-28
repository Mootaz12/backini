import type { CreateTagRequest, TagResponse } from '@backini/shared/api';

export type TagFormValues = CreateTagRequest;

export interface TagFormProps {
  /** The tag to edit; absent to add one. */
  tag?: TagResponse;
  onSaved: (saved: TagResponse) => void;
  onClose: () => void;
}

export interface TagsTableProps {
  tags: TagResponse[];
  /** The tag just added, whose page is shown. */
  addedId?: string;
  /** A save is running: the form can't be replaced. */
  isSaving: boolean;
  onEdit: (tag: TagResponse) => void;
  onRemove: (tag: TagResponse) => void;
}

export interface RemoveTagDialogProps {
  tag: TagResponse;
  onRemoved: () => void;
  onClose: () => void;
}
