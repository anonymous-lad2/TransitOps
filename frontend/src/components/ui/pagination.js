import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Build sliding window page list: [1, 2, 3, 4, 5, '…', 17]
 * Pages are 1-based for display.
 */
export function getPageItems(current1Based, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, current1Based]);
  for (let i = current1Based - 1; i <= current1Based + 1; i += 1) {
    if (i > 1 && i < totalPages) pages.add(i);
  }
  // Prefer a window of 5 near the start/end
  if (current1Based <= 3) {
    [2, 3, 4, 5].forEach((p) => { if (p < totalPages) pages.add(p); });
  }
  if (current1Based >= totalPages - 2) {
    [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => {
      if (p > 1) pages.add(p);
    });
  }
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) items.push('…');
    items.push(sorted[i]);
  }
  return items;
}

/**
 * @param {number} page - 0-based page index
 * @param {number} pageSize
 * @param {number} totalElements
 * @param {(page: number) => void} onPageChange
 */
export function Pagination({
  page = 0,
  pageSize = 10,
  totalElements = 0,
  onPageChange,
  className,
}) {
  const total = Number(totalElements) || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize) || 1);
  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const from = total === 0 ? 0 : safePage * pageSize + 1;
  const to = Math.min(total, (safePage + 1) * pageSize);
  const current1 = safePage + 1;

  const items = useMemo(
    () => getPageItems(current1, totalPages),
    [current1, totalPages]
  );

  if (total === 0) {
    return (
      <div className={cn('flex flex-wrap items-center justify-between gap-3 px-1 py-3', className)}>
        <p className="text-[11px] text-muted-foreground">Showing 0 entries</p>
      </div>
    );
  }

  const btnBase =
    'inline-flex items-center justify-center h-8 min-w-8 px-2.5 rounded-md text-[12px] font-medium border transition-colors duration-150 disabled:opacity-40 disabled:pointer-events-none';
  const btnIdle = 'bg-card border-border text-foreground hover:bg-accent/50 hover:text-accent-foreground';
  const btnActive = 'bg-primary border-primary text-primary-foreground shadow-xs';

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 px-1 py-3', className)}>
      <p className="text-[11px] text-muted-foreground tabular-nums">
        Showing <span className="font-semibold text-foreground">{from}</span>
        {' '}to{' '}
        <span className="font-semibold text-foreground">{to}</span>
        {' '}of{' '}
        <span className="font-semibold text-foreground">{total.toLocaleString()}</span>
        {' '}entries
      </p>

      <div className="flex items-center gap-1.5 flex-wrap justify-end">
        <button
          type="button"
          className={cn(btnBase, btnIdle, 'gap-1 px-2.5')}
          disabled={safePage <= 0}
          onClick={() => onPageChange?.(safePage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Previous</span>
        </button>

        {items.map((item, idx) =>
          item === '…' ? (
            <span
              key={`ellipsis-${idx}`}
              className="inline-flex h-8 min-w-8 items-center justify-center text-[12px] text-muted-foreground px-1"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={cn(btnBase, item === current1 ? btnActive : btnIdle)}
              onClick={() => onPageChange?.(item - 1)}
              aria-current={item === current1 ? 'page' : undefined}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          className={cn(btnBase, btnIdle, 'gap-1 px-2.5')}
          disabled={safePage >= totalPages - 1}
          onClick={() => onPageChange?.(safePage + 1)}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export const DEFAULT_PAGE_SIZE = 10;
