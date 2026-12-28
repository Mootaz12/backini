import { Button } from './Button';
import type { FilterBarProps } from './types';
import './filter-bar.css';

export function FilterBar({ isFiltered, onClear, children }: FilterBarProps) {
  return (
    <div className="filter-bar" role="group" aria-label="Filter">
      {children}
      <Button isBusy={!isFiltered} onClick={onClear}>
        Show all
      </Button>
    </div>
  );
}
