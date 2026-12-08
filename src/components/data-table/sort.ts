// Shared by server tables and the client SortLink, so it can't live in a
// "use client" file: the server can't call functions from one.

export type SortDir = "asc" | "desc";

export const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

/** `aria-sort` of a header whose links sort by one of `columns`. */
export const ariaSort = (
  columns: string[],
  sort: string | null,
  dir: SortDir
) => (sort !== null && columns.includes(sort) ? ARIA_SORT[dir] : undefined);
