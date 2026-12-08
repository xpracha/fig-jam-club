import type { ReactNode } from "react";

import { ariaSort } from "@/components/data-table/sort";
import { SortLink } from "@/components/data-table/sortable-head";
import { TableSkeleton } from "@/components/data-table/table-states";
import { SongCover } from "@/components/song-cover";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { firstDir } from "../routes";
import type { AgendaParams, SongBase, SortDir } from "../types";

/** A link in a column header that sorts the table. */
export interface SortLinkSpec {
  label: string;
  column: string;
  firstDir: SortDir;
}

// sortLink — the header link that sorts the agenda by `sort` (SONG-5)
export const sortLink = <P extends AgendaParams>(
  params: P,
  sort: P["sort"],
  label: string
): SortLinkSpec => ({
  label,
  column: sort,
  // The sort belongs to the same tab as the params (P["sort"]).
  firstDir: firstDir({ ...params, sort } as P),
});

export interface SongTableColumn {
  label: string;
  /** Hides the column below this breakpoint. */
  hide?: "sm" | "md" | "lg";
  /** Only for screen readers (e.g. the actions column). */
  srOnly?: boolean;
  /** Sort links shown instead of the label, e.g. Title and Artist for the song. */
  sorts?: SortLinkSpec[];
}

// HeaderContent — the column's sort links, or its plain label
const HeaderContent = ({
  column,
  params,
}: {
  column: SongTableColumn;
  params: AgendaParams;
}) => {
  if (column.sorts) {
    return (
      <span className="inline-flex items-center gap-3">
        {column.sorts.map((sort) => (
          <SortLink
            key={sort.column}
            column={sort.column}
            firstDir={sort.firstDir}
            sort={params.sort}
            dir={params.dir}
          >
            {sort.label}
          </SortLink>
        ))}
      </span>
    );
  }
  return column.srOnly ? (
    <span className="sr-only">{column.label}</span>
  ) : (
    column.label
  );
};

// HeaderCell — a column header, hidden on small screens if the column says so
const HeaderCell = ({
  column,
  params,
}: {
  column: SongTableColumn;
  params: AgendaParams;
}) => {
  const props = {
    scope: "col",
    "aria-sort": ariaSort(
      column.sorts?.map((sort) => sort.column) ?? [],
      params.sort,
      params.dir
    ),
    children: <HeaderContent column={column} params={params} />,
  } as const;
  switch (column.hide) {
    case "sm": {
      return <TableHead {...props} className="hidden sm:table-cell" />;
    }
    case "md": {
      return <TableHead {...props} className="hidden md:table-cell" />;
    }
    case "lg": {
      return <TableHead {...props} className="hidden lg:table-cell" />;
    }
    default: {
      return <TableHead {...props} />;
    }
  }
};

// The frame of the song tables; its own border replaces the header's top one.
const FRAME =
  "rounded-card edge border-border bg-card shadow-elevation-md overflow-hidden [&_thead_th]:border-t-0";

interface SongTableProps {
  caption: string;
  columns: SongTableColumn[];
  /** The tab's sort, for the sortable column headers. */
  params: AgendaParams;
  children: ReactNode;
}

// SongTable — the table of every agenda tab, built on the shared table
export const SongTable = ({
  caption,
  columns,
  params,
  children,
}: SongTableProps) => (
  <div className={FRAME}>
    <Table>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <HeaderCell key={column.label} column={column} params={params} />
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  </div>
);

// RowNumber — the "#" cell
export const RowNumber = ({ value }: { value: number }) => (
  <TableCell className="w-8 md:w-12">
    <span className="font-mono text-base font-semibold">{value}</span>
  </TableCell>
);

interface SongInfoProps {
  song: SongBase;
  /** Replaces the "Artist · Album" line. */
  details?: ReactNode;
  /** Extra content under the text, e.g. the status on phones. */
  children?: ReactNode;
}

// SongInfo — cover, title and artist of a song row
export const SongInfo = ({ song, details, children }: SongInfoProps) => (
  <div className="flex min-w-0 items-center gap-3.5">
    <SongCover
      songId={song.id}
      coverUrl={song.coverUrl}
      className="max-sm:hidden"
    />
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="type-heading-sm text-foreground">{song.title}</span>
      <span className="text-muted-foreground text-sm">
        {details ??
          [song.artist, song.album].filter((part) => part !== null).join(" · ")}
      </span>
      {children}
    </div>
  </div>
);

// SongTableSkeleton — placeholder rows while the agenda loads
export const SongTableSkeleton = () => (
  <div className={FRAME}>
    <TableSkeleton columns={["#", "Song", "Votes", ""]} />
  </div>
);
