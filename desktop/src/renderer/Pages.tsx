import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { BackupsPage } from '@/features/backups/components';
import { useIsCreatingToken } from '@/features/clients/hooks';
import { DaemonStatus, DatabasesPage } from '@/features/databases/components';
import { useDatabases } from '@/features/databases/hooks';
import { HealthChecksPage } from '@/features/health-checks/components';
import { useIsSavingTag } from '@/features/tags/hooks';
import { useDaemonEvents } from './hooks';
import { Navigation } from './Navigation';
import { SECTION_PAGES } from './sections';
import { Sidebar } from './Sidebar';
import { Section, type OpenPage } from './types';

/** The pages about the daemon that was joined. */
export function Pages() {
  useDaemonEvents();
  const { data: databases } = useDatabases();
  const isSavingTag = useIsSavingTag();
  // Shown once: leaving its page would lose it.
  const isCreatingToken = useIsCreatingToken();
  const [section, setSection] = useState(Section.Databases);
  const [open, setOpen] = useState<OpenPage>();
  const opener = useRef<Element>(null);
  const app = useRef<HTMLDivElement>(null);
  const database = databases?.find(({ id }) => id === open?.databaseId);
  const SectionPage = SECTION_PAGES[section];

  const openSection = (next: Section) => {
    // The button that asked can be in the page that goes away.
    flushSync(() => {
      setSection(next);
      setOpen(undefined);
    });
    app.current?.querySelector<HTMLElement>('[aria-current]')?.focus();
  };

  const openDatabase = (page: OpenPage) => {
    opener.current = document.activeElement;
    setOpen(page);
  };

  const goBack = () => {
    // Shown again first, so that it can take the focus.
    flushSync(() => setOpen(undefined));
    if (opener.current instanceof HTMLElement) opener.current.focus();
  };

  return (
    <div className="app" ref={app}>
      <Sidebar>
        <DaemonStatus />
        <Navigation
          current={section}
          isBusy={isSavingTag || isCreatingToken}
          onOpen={openSection}
        />
      </Sidebar>
      <div className="app-content">
        {/* Hidden, not removed: an open form keeps what was typed. */}
        <div hidden={Boolean(SectionPage) || Boolean(database)}>
          <DatabasesPage
            onShowTags={() => openSection(Section.Tags)}
            onShowSettings={() => openSection(Section.Settings)}
            onShowHealth={({ id }) =>
              openDatabase({ Page: HealthChecksPage, databaseId: id })
            }
            onShowBackups={({ id }) =>
              openDatabase({ Page: BackupsPage, databaseId: id })
            }
          />
        </div>
        {SectionPage && <SectionPage />}
        {open && database && (
          <open.Page key={database.id} database={database} onBack={goBack} />
        )}
      </div>
    </div>
  );
}
