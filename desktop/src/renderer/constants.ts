import { Section } from './types';

/** Of the package; "dev" when run from the code. */
export const APP_VERSION =
  __VERSION__ === 'dev' ? 'Development version' : `Version ${__VERSION__}`;

/** Drawn as lines, 16 by 16. */
export const SECTION_ICONS: Record<Section, string> = {
  [Section.Databases]:
    'M2.5 4c0-1.1 2.5-2 5.5-2s5.5.9 5.5 2-2.5 2-5.5 2-5.5-.9-5.5-2Zm0 0v8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2V4M2.5 8c0 1.1 2.5 2 5.5 2s5.5-.9 5.5-2',
  [Section.Backups]: 'M2 2.5h12v3H2zM3 5.5v8h10v-8M6.5 8.5h3',
  [Section.Tags]: 'M2.5 2.5h5l6 6-5 5-6-6zM5.5 5.5h.01',
  [Section.Images]: 'M8 2l6 3-6 3-6-3zM2 8l6 3 6-3M2 11l6 3 6-3',
  [Section.Clients]: 'M2 3h12v8H2zM5.5 13.5h5M8 11v2.5',
  [Section.Settings]:
    'M2 4.5h6M12 4.5h2M2 11.5h2M8 11.5h6M10 2.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4M6 9.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
};
