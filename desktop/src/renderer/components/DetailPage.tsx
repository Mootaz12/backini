import { Button } from './Button';
import type { DetailPageProps } from './types';
import './detail-page.css';

export function DetailPage({ title, note, onBack, children }: DetailPageProps) {
  return (
    <main className="detail-page">
      {onBack && (
        <Button autoFocus onClick={onBack}>
          ← Databases
        </Button>
      )}
      <h1>{title}</h1>
      {note && <p className="detail-page-note">{note}</p>}
      {children}
    </main>
  );
}
