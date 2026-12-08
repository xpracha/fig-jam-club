export interface PageOf<T> {
  items: T[];
  /** The page shown: the requested one, clamped to the pages there are. */
  page: number;
  /** 0 for an empty list. */
  pageCount: number;
}

/** Cuts a list already in memory into pages; an out-of-range page shows the nearest one. */
export const paginate = <T>(
  items: readonly T[],
  page: number,
  pageSize: number
): PageOf<T> => {
  const pageCount = Math.ceil(items.length / pageSize);
  const requested = Number.isInteger(page) ? page : 1;
  const current = Math.min(Math.max(requested, 1), Math.max(pageCount, 1));
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: current,
    pageCount,
  };
};

/**
 * Page numbers to show: the first, the last and the neighbours of the
 * current one. null is a gap ("…"); a gap of one page shows the page instead.
 */
export const pageNumbers = (page: number, pageCount: number) => {
  const shown = new Set([1, page - 1, page, page + 1, pageCount]);
  const numbers: (number | null)[] = [];
  let previous = 0;
  for (let number = 1; number <= pageCount; number += 1) {
    if (shown.has(number) || (shown.has(number + 1) && shown.has(number - 1))) {
      if (number - previous > 1) {
        numbers.push(null);
      }
      numbers.push(number);
      previous = number;
    }
  }
  return numbers;
};
