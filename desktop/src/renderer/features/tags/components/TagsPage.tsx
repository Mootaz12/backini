import { useState } from 'react';
import type { TagResponse } from '@backup-manager/shared/api';
import { Button, ButtonVariant, DetailPage } from '@/components';
import { useIsSavingTag, useTags } from '../hooks';
import type { TagsPageProps } from '../types';
import { RemoveTagDialog } from './RemoveTagDialog';
import { TagForm } from './TagForm';
import { TagsTable } from './TagsTable';
import '../tags.css';

export function TagsPage({ onBack }: TagsPageProps) {
  const { data: tags, error, isPending } = useTags();
  const [isAdding, setIsAdding] = useState(false);
  const [editedId, setEditedId] = useState<string>();
  const [removed, setRemoved] = useState<TagResponse>();
  /* Mounts the add button again, which takes the focus. */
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
      note="A database has one tag, which is part of the name of its backups."
      isBusy={isSaving}
      onBack={onBack}
    >
      {isAdding || edited ? (
        <TagForm key={edited?.id ?? 'new'} tag={edited} onClose={closeForm} />
      ) : (
        <Button
          key={focusKey}
          autoFocus={focusKey > 0}
          variant={ButtonVariant.Primary}
          onClick={() => openForm()}
        >
          Add a tag
        </Button>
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
