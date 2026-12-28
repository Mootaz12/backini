import type { ComponentType } from 'react';
import { AllBackupsPage } from '@/features/backups/components';
import { ClientsPage } from '@/features/clients/components';
import { ImagesPage } from '@/features/images/components';
import { SettingsPage } from '@/features/settings/components';
import { TagsPage } from '@/features/tags/components';
import { Section } from './types';

/** The databases have none here: their page is never removed. */
export const SECTION_PAGES: Partial<Record<Section, ComponentType>> = {
  [Section.Backups]: AllBackupsPage,
  [Section.Tags]: TagsPage,
  [Section.Images]: ImagesPage,
  [Section.Clients]: ClientsPage,
  [Section.Settings]: SettingsPage,
};
