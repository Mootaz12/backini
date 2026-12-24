import { TestImageStatus } from './test-image-status.enum';

export const IMAGE_STATUS_LABELS: Record<TestImageStatus, string> = {
  [TestImageStatus.Safe]: 'Safe to remove',
  [TestImageStatus.Needed]: 'Used by tests',
  [TestImageStatus.InUse]: 'In use',
  [TestImageStatus.NotOurs]: 'Check first',
};
