import { SECTION_ICONS } from './constants';
import { Section, type NavigationProps } from './types';

export function Navigation({ current, isBusy, onOpen }: NavigationProps) {
  return (
    <nav className="navigation" aria-label="Pages">
      {Object.values(Section).map((section) => (
        <button
          key={section}
          type="button"
          aria-current={section === current ? 'page' : undefined}
          aria-disabled={isBusy || undefined}
          onClick={() => !isBusy && onOpen(section)}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={SECTION_ICONS[section]} />
          </svg>
          {section}
        </button>
      ))}
    </nav>
  );
}
