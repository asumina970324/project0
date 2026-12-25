import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildPageTokens } from '../utils/pagination';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  pageSize?: number;
  pageSizeOptions?: { value: number; label: string }[];
  onPageSizeChange?: (nextSize: number) => void;
  onDragHoverPage?: (page: number) => void;
  testIdPrefix?: string;
  compact?: boolean;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  endIndex,
  itemLabel = 'mục',
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  onDragHoverPage,
  testIdPrefix = 'pagination',
  compact = false,
}) => {
  if (totalItems === 0) return null;
  if (totalPages <= 1 && (!pageSizeOptions || totalItems <= (pageSizeOptions[0]?.value ?? 8))) {
    return null;
  }

  const tokens = buildPageTokens(currentPage, totalPages);

  return (
    <div
      data-testid={`${testIdPrefix}-pagination`}
      className={`flex flex-wrap items-center justify-between gap-3 ${
        compact
          ? 'pt-2.5 text-xs'
          : 'px-4 py-3.5 border-t border-slate-100 bg-slate-50/60 text-xs'
      }`}
    >
      <div className="flex flex-wrap items-center gap-3 text-slate-600">
        <span className="font-medium tabular-nums">
          Hiển thị{' '}
          <strong className="text-slate-900">
            {startIndex + 1}–{endIndex}
          </strong>{' '}
          / <strong className="text-slate-900">{totalItems}</strong> {itemLabel}
        </span>

        {pageSizeOptions && onPageSizeChange && typeof pageSize === 'number' && (
          <label className="inline-flex items-center gap-1.5 text-slate-500">
            <span>Mỗi trang:</span>
            <select
              aria-label="Số mục hiển thị mỗi trang"
              data-testid={`${testIdPrefix}-page-size`}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label={`Phân trang ${itemLabel}`}
          className="inline-flex items-center gap-1"
        >
          <button
            type="button"
            disabled={currentPage <= 1}
            data-testid={`${testIdPrefix}-prev`}
            aria-label="Trang trước"
            onClick={() => onPageChange(currentPage - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {!compact && <span className="hidden sm:inline">Trước</span>}
          </button>

          {tokens.map((tok) => {
            if (tok === 'ellipsis-left' || tok === 'ellipsis-right') {
              return (
                <span
                  key={tok}
                  aria-hidden="true"
                  className="px-1.5 py-1 text-xs font-semibold text-slate-400 select-none"
                >
                  …
                </span>
              );
            }
            const isActive = tok === currentPage;
            return (
              <button
                key={tok}
                type="button"
                data-testid={`${testIdPrefix}-page-${tok}`}
                aria-label={`Trang ${tok}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onPageChange(tok)}
                onDragOver={(e) => {
                  if (!onDragHoverPage) return;
                  e.preventDefault();
                  if (!isActive) {
                    onDragHoverPage(tok);
                  }
                }}
                className={`min-w-[32px] h-8 px-2 inline-flex items-center justify-center rounded-lg text-xs font-mono font-bold tabular-nums transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs border border-slate-900'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tok}
              </button>
            );
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            data-testid={`${testIdPrefix}-next`}
            aria-label="Trang sau"
            onClick={() => onPageChange(currentPage + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {!compact && <span className="hidden sm:inline">Sau</span>}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </nav>
      )}
    </div>
  );
};
