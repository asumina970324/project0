export type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

export interface PaginationResult<T> {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
  items: T[];
}

export function paginateItems<T>(
  allItems: T[],
  requestedPage: number,
  pageSize: number
): PaginationResult<T> {
  const totalItems = allItems.length;
  if (totalItems === 0) {
    return {
      page: 1,
      totalPages: 1,
      totalItems: 0,
      pageSize: pageSize > 0 ? pageSize : 1,
      startIndex: 0,
      endIndex: 0,
      items: [],
    };
  }

  const effectiveSize =
    pageSize > 0 && Number.isFinite(pageSize)
      ? Math.floor(pageSize)
      : totalItems;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectiveSize));
  const safePage = Math.min(
    totalPages,
    Math.max(1, Math.floor(Number.isFinite(requestedPage) ? requestedPage : 1))
  );
  const startIndex = (safePage - 1) * effectiveSize;
  const endIndex = Math.min(totalItems, startIndex + effectiveSize);

  return {
    page: safePage,
    totalPages,
    totalItems,
    pageSize: effectiveSize,
    startIndex,
    endIndex,
    items: allItems.slice(startIndex, endIndex),
  };
}

export function buildPageTokens(
  currentPage: number,
  totalPages: number,
  maxSimple = 7
): PageToken[] {
  const safeTotal = Math.max(1, Math.floor(totalPages));
  const safeCurrent = Math.min(safeTotal, Math.max(1, Math.floor(currentPage)));

  if (safeTotal <= maxSimple) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, safeCurrent - 1);
  const windowEnd = Math.min(safeTotal - 1, safeCurrent + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis-left');
  } else if (safeCurrent === 4) {
    tokens.push(2);
  }

  for (let p = windowStart; p <= windowEnd; p++) {
    if (!tokens.includes(p)) {
      tokens.push(p);
    }
  }

  if (windowEnd < safeTotal - 1) {
    tokens.push('ellipsis-right');
  } else if (safeCurrent === safeTotal - 3 && !tokens.includes(safeTotal - 1)) {
    tokens.push(safeTotal - 1);
  }

  if (!tokens.includes(safeTotal)) {
    tokens.push(safeTotal);
  }

  return tokens;
}
