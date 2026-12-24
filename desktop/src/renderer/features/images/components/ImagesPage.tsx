import { DetailPage } from '@/components';
import { useImages } from '../hooks';
import type { ImagesPageProps } from '../types';
import { ImagesTable } from './ImagesTable';
import '../images.css';

export function ImagesPage({ onBack }: ImagesPageProps) {
  const { data: images, error, isPending } = useImages();

  return (
    <DetailPage
      title="Docker images"
      note="Restore tests download the image of each server’s version, and keep it. To remove one, run: docker image rm <image>"
      onBack={onBack}
    >
      {error && (
        <p className="detail-page-error" role="alert">
          {error.message}
        </p>
      )}
      {isPending && <p className="detail-page-empty">Loading…</p>}
      {!error && images?.length === 0 && (
        <p className="detail-page-empty">No images yet.</p>
      )}
      {!error && Boolean(images?.length) && (
        <ImagesTable images={images ?? []} />
      )}
    </DetailPage>
  );
}
