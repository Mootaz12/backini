import type { TestImageResponse } from '@backini/shared/api';

export interface ImagesPageProps {
  onBack: () => void;
}

export interface ImagesTableProps {
  images: TestImageResponse[];
}
