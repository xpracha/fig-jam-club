import { cn } from "cn";
import type { ReactNode } from "react";

import { SongCover } from "@/components/song-cover";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

import type { SongBase } from "../types";

export interface SongTableColumn {
  label: string;
  /** Hides the column on small screens, e.g. "hidden md:table-cell". */
  className?: string;
  /** Only for screen readers (e.g. the actions column). */
  srOnly?: boolean;
}

/** Shared padding of every cell; combine with the column's className. */
export const cellClass =
  "px-2 py-3.5 align-middle first:pl-3 last:pr-3 md:px-3 md:first:pl-5 md:last:pr-5";

/** The song cell: on phones it takes only the width left, so long badges truncate. */
export const songCellClass = `${cellClass} max-md:w-full max-md:max-w-0`;

interface SongTableProps {
  caption: string;
  columns: SongTableColumn[];
  children: ReactNode;
}

// SongTable — bordered table of songs used by both agenda tabs
export const SongTable = ({ caption, columns, children }: SongTableProps) => (
  <div className="rounded-card edge border-border bg-card shadow-elevation-md overflow-x-auto">
    <table className="w-full border-collapse text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-border/15 border-b-(length:--border-w)">
          {columns.map((column) => (
            <th
              key={column.label}
              scope="col"
              className={cn(
                cellClass,
                "text-muted-foreground py-3 font-mono text-xs font-semibold tracking-widest whitespace-nowrap uppercase",
                column.className
              )}
            >
              {column.srOnly ? (
                <span className="sr-only">{column.label}</span>
              ) : (
                column.label
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="[&>tr:not(:last-child)]:border-border/15 [&>tr:not(:last-child)]:border-b-(length:--border-w)">
        {children}
      </tbody>
    </table>
  </div>
);

// SongTableEmpty — the only row when nothing matches
export const SongTableEmpty = ({
  colSpan,
  children,
}: {
  colSpan: number;
  children: ReactNode;
}) => (
  <tr>
    <td
      colSpan={colSpan}
      className={cn(cellClass, "text-muted-foreground py-10 text-center")}
    >
      {children}
    </td>
  </tr>
);

// RowNumber — the "#" cell
export const RowNumber = ({ value }: { value: number }) => (
  <td
    className={cn(
      cellClass,
      "text-muted-foreground w-8 font-mono text-base font-semibold md:w-12"
    )}
  >
    {value}
  </td>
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
      <span className="type-heading-sm">{song.title}</span>
      <span className="text-muted-foreground text-sm">
        {details ??
          [song.artist, song.album].filter((part) => part !== null).join(" · ")}
      </span>
      {children}
    </div>
  </div>
);

const SKELETON_ROWS = 6;

// SongTableSkeleton — placeholder rows while the agenda loads
export const SongTableSkeleton = () => (
  <div className="rounded-card edge border-border bg-card shadow-elevation-md">
    <div className="border-border/15 border-b-(length:--border-w) px-5 py-3">
      <span className="font-mono text-xs text-transparent">#</span>
    </div>
    {Array.from({ length: SKELETON_ROWS }, (_row, row) => (
      <div
        key={row}
        className="border-border/15 flex items-center gap-3.5 px-5 py-3.5 not-last:border-b-(length:--border-w)"
      >
        <Skeleton className="size-11 shrink-0" />
        <div className="flex flex-1 flex-col gap-1">
          <p className="type-heading-sm">
            <SkeletonText className="w-48" />
          </p>
          <p className="text-sm">
            <SkeletonText className="w-32" />
          </p>
        </div>
        <Skeleton className="h-8 w-14" />
      </div>
    ))}
  </div>
);
