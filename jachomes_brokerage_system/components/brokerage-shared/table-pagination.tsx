'use client';

import { useMemo, useState } from 'react';

const DEFAULT_PAGE_SIZE = 10;

export function useTablePagination<T>(items: T[], pageSize = DEFAULT_PAGE_SIZE) {
  const [requestedPage, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, pageCount);

  const pageItems = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );

  return { page, pageCount, pageItems, pageSize, setPage };
}

type TablePaginationProps = {
  itemCount: number;
  page: number;
  pageCount: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
};

export default function TablePagination({
  itemCount,
  page,
  pageCount,
  pageSize = DEFAULT_PAGE_SIZE,
  onPageChange,
}: TablePaginationProps) {
  const firstItem = itemCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, itemCount);
  const startPage = Math.max(1, Math.min(page - 2, pageCount - 4));
  const visiblePages = Array.from({ length: Math.min(5, pageCount) }, (_, index) => startPage + index);

  return (
    <nav className="table-pagination" aria-label="Table pages">
      <span className="table-pagination-summary">Showing {firstItem}–{lastItem} of {itemCount}</span>
      <div className="table-pagination-controls">
        <button type="button" className="table-page-button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">Previous</button>
        {startPage > 1 && <><button type="button" className="table-page-button" onClick={() => onPageChange(1)}>1</button><span className="table-page-ellipsis" aria-hidden="true">…</span></>}
        {visiblePages.map((pageNumber) => (
          <button
            type="button"
            className={`table-page-button${pageNumber === page ? ' is-current' : ''}`}
            key={pageNumber}
            onClick={() => onPageChange(pageNumber)}
            aria-current={pageNumber === page ? 'page' : undefined}
            aria-label={`Page ${pageNumber}`}
          >
            {pageNumber}
          </button>
        ))}
        {startPage + visiblePages.length - 1 < pageCount && <><span className="table-page-ellipsis" aria-hidden="true">…</span><button type="button" className="table-page-button" onClick={() => onPageChange(pageCount)}>{pageCount}</button></>}
        <button type="button" className="table-page-button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">Next</button>
      </div>
    </nav>
  );
}
