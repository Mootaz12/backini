import dayjs from 'dayjs';
import {
  DATE_TIME_FORMAT,
  describeImage,
  formatSize,
  IMAGE_STATUS_LABELS,
} from '@backini/shared';
import { DataTable } from '@/components';
import { IMAGES_PAGE_SIZE } from '../constants';
import type { ImagesTableProps } from '../types';

export function ImagesTable({ images }: ImagesTableProps) {
  return (
    <DataTable
      label="Podman images"
      pageSize={IMAGES_PAGE_SIZE}
      isLastText
      columns={['Image', 'Can I remove it?', 'Size', 'Downloaded at', 'Why']}
      rows={images.map((image) => ({
        id: image.name,
        cells: [
          image.name,
          <span className="image-status" data-status={image.status}>
            {IMAGE_STATUS_LABELS[image.status]}
          </span>,
          formatSize(image.sizeBytes),
          image.downloadedAt &&
            dayjs(image.downloadedAt).format(DATE_TIME_FORMAT),
          describeImage(image),
        ],
      }))}
    />
  );
}
