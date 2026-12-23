import { Button } from './Button';
import { ButtonVariant, type DetailPageProps } from './types';
import './detail-page.css';

/** A page opened from the list of databases. */
export function DetailPage({
  title,
  note,
  isBusy,
  onBack,
  children,
}: DetailPageProps) {
  return (
    <main className="detail-page">
      <Button
        autoFocus
        variant={ButtonVariant.Quiet}
        isBusy={isBusy}
        onClick={onBack}
      >
        ← Databases
      </Button>
      <h1>{title}</h1>
      <p className="detail-page-note">{note}</p>
      {children}
    </main>
  );
}
