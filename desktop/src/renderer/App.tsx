import { useState } from 'react';
import { BackupsPage } from '@/features/backups/components';
import { DatabasesPage } from '@/features/databases/components';
import { useDatabases } from '@/features/databases/hooks';
import { HealthChecksPage } from '@/features/health-checks/components';
import { ImagesPage } from '@/features/images/components';
import { TagsPage } from '@/features/tags/components';
import { APP_VERSION } from './constants';
import { useDaemonEvents } from './hooks';
import type { OpenPage } from './types';

export function App() {
  useDaemonEvents();
  const { data: databases } = useDatabases();
  const [open, setOpen] = useState<OpenPage>();
  const [isTagsOpen, setIsTagsOpen] = useState(false);
  const [isImagesOpen, setIsImagesOpen] = useState(false);
  const database = databases?.find(({ id }) => id === open?.databaseId);

  return (
    <>
      <p className="app-version">{APP_VERSION}</p>
      {/* Hidden, not removed: an open form keeps what was typed. */}
      <div hidden={isTagsOpen || isImagesOpen || Boolean(database)}>
        <DatabasesPage
          onShowTags={() => setIsTagsOpen(true)}
          onShowImages={() => setIsImagesOpen(true)}
          onShowHealth={({ id }) =>
            setOpen({ Page: HealthChecksPage, databaseId: id })
          }
          onShowBackups={({ id }) =>
            setOpen({ Page: BackupsPage, databaseId: id })
          }
        />
      </div>
      {isTagsOpen && <TagsPage onBack={() => setIsTagsOpen(false)} />}
      {isImagesOpen && <ImagesPage onBack={() => setIsImagesOpen(false)} />}
      {open && database && (
        <open.Page
          key={database.id}
          database={database}
          onBack={() => setOpen(undefined)}
        />
      )}
    </>
  );
}
