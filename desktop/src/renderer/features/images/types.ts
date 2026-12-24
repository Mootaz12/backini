import type { TestImageResponse } from '@backup-manager/shared/api';

export interface ImagesPageProps {
  onBack: () => void;
}

export interface ImagesTableProps {
  images: TestImageResponse[];
}
