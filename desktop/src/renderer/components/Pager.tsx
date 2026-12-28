import { Button } from './Button';
import type { PagerProps } from './types';
import './pager.css';

export function Pager({
  page,
  pageSize,
  total,
  isLoading,
  onChange,
}: PagerProps) {
  const last = Math.min(page * pageSize, total);
  const first = Math.min((page - 1) * pageSize + 1, last);
  if (total <= pageSize) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <span>
        {first}–{last} of {total}
      </span>
      <Button
        isBusy={isLoading || page === 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </Button>
      <Button
        isBusy={isLoading || last === total}
        onClick={() => onChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
