import type { CSSProperties } from 'react';
import type { TagBadgeProps } from './types';
import './tag-badge.css';

export function TagBadge({ name, color }: TagBadgeProps) {
  return (
    <span className="tag-badge" style={{ '--tag': color } as CSSProperties}>
      {name}
    </span>
  );
}
