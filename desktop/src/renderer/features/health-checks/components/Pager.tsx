import { HEALTH_CHECKS_PAGE_SIZE } from '@backup-manager/shared';
import { Button } from '@/components';
import type { PagerProps } from '../types';

export function Pager({ page, total, isLoading, onChange }: PagerProps) {
  const last = Math.min(page * HEALTH_CHECKS_PAGE_SIZE, total);
  const first = Math.min((page - 1) * HEALTH_CHECKS_PAGE_SIZE + 1, last);
  return (
    <nav className="health-checks-pager" aria-label="Pages">
      <span>
        {first}–{last} of {total}
      </span>
      <Button
        disabled={page === 1}
        isBusy={isLoading}
        onClick={() => onChange(page - 1)}
      >
        Newer
      </Button>
      <Button
        disabled={last === total}
        isBusy={isLoading}
        onClick={() => onChange(page + 1)}
      >
        Older
      </Button>
    </nav>
  );
}
