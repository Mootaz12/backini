import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AllBackupsPage, BackupsPage } from '@/features/backups/components';
import { DatabasesPage } from '@/features/databases/components';
import { useDatabases } from '@/features/databases/hooks';
import { HealthChecksPage } from '@/features/health-checks/components';
import { ImagesPage } from '@/features/images/components';
import { SettingsPage } from '@/features/settings/components';
import { TagsPage } from '@/features/tags/components';
import { useDaemonEvents } from './hooks';
import type { OpenList, OpenPage } from './types';

/** The pages about the daemon that was joined. */
export function Pages() {
  useDaemonEvents();
  const { data: databases } = useDatabases();
  const [open, setOpen] = useState<OpenPage>();
  const [list, setList] = useState<OpenList>();
  const opener = useRef<Element>(null);
  const database = databases?.find(({ id }) => id === open?.databaseId);

  const show = (page: { list?: OpenList; open?: OpenPage }) => {
    opener.current = document.activeElement;
    setList(page.list);
    setOpen(page.open);
  };

  const goBack = () => {
    // Shown again first, so that it can take the focus.
    flushSync(() => {
      setList(undefined);
      setOpen(undefined);
    });
    if (opener.current instanceof HTMLElement) opener.current.focus();
  };

  return (
    <>
      {/* Hidden, not removed: an open form keeps what was typed. */}
      <div hidden={Boolean(list) || Boolean(database)}>
        <DatabasesPage
          onShowAllBackups={() => show({ list: { Page: AllBackupsPage } })}
          onShowTags={() => show({ list: { Page: TagsPage } })}
          onShowImages={() => show({ list: { Page: ImagesPage } })}
          onShowSettings={() => show({ list: { Page: SettingsPage } })}
          onShowHealth={({ id }) =>
            show({ open: { Page: HealthChecksPage, databaseId: id } })
          }
          onShowBackups={({ id }) =>
            show({ open: { Page: BackupsPage, databaseId: id } })
          }
        />
      </div>
      {list && <list.Page onBack={goBack} />}
      {open && database && (
        <open.Page key={database.id} database={database} onBack={goBack} />
      )}
    </>
  );
}
