import { DetailPage } from '@/components';
import { useImages } from '../hooks';
import { ImagesTable } from './ImagesTable';
import '../images.css';

export function ImagesPage() {
  const { data: images, error, isPending } = useImages();

  return (
    <DetailPage
      title="Podman images"
      note="These images are used to back up some databases, and to test restoring your backups in conditions as close as possible to the real database."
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
