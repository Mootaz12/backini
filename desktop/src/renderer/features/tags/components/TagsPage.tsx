import { useState } from 'react';
import type { TagResponse } from '@backini/shared/api';
import { AddButton, DetailPage } from '@/components';
import { useIsSavingTag, useTags } from '../hooks';
import { RemoveTagDialog } from './RemoveTagDialog';
import { TagForm } from './TagForm';
import { TagsTable } from './TagsTable';

export function TagsPage() {
  const { data: tags, error, isPending } = useTags();
  const [isAdding, setIsAdding] = useState(false);
  const [editedId, setEditedId] = useState<string>();
  const [addedId, setAddedId] = useState<string>();
  const [removed, setRemoved] = useState<TagResponse>();
  /* Gives the focus back to the add button. */
  const [focusKey, setFocusKey] = useState(0);
  /* Gone once a loaded list no longer has it, which closes the form. */
  const edited = tags?.find(({ id }) => id === editedId);
  const isSaving = useIsSavingTag();

  const openForm = (tag?: TagResponse) => {
    setIsAdding(!tag);
    setEditedId(tag?.id);
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditedId(undefined);
    setFocusKey((key) => key + 1);
  };

  return (
    <DetailPage
      title="Tags"
      note="Tags tell your database environments apart, so they are part of the backup file names."
    >
      {isAdding || edited ? (
        <TagForm
          key={edited?.id ?? 'new'}
          tag={edited}
          onSaved={({ id }) => {
            if (!edited) setAddedId(id);
            closeForm();
          }}
          onClose={closeForm}
        />
      ) : (
        <AddButton focusKey={focusKey} onClick={() => openForm()}>
          Add a tag
        </AddButton>
      )}
      {error && (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      )}
      {isPending && <p className="detail-page-empty">Loading…</p>}
      {!error && tags?.length === 0 && (
        <p className="detail-page-empty">No tags yet.</p>
      )}
      {!error && Boolean(tags?.length) && (
        <TagsTable
          tags={tags ?? []}
          addedId={addedId}
          isSaving={isSaving}
          onEdit={openForm}
          onRemove={setRemoved}
        />
      )}
      {removed && (
        <RemoveTagDialog
          tag={removed}
          onRemoved={() => {
            setRemoved(undefined);
            setFocusKey((key) => key + 1);
          }}
          onClose={() => setRemoved(undefined)}
        />
      )}
    </DetailPage>
  );
}
