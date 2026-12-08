import type { ReactNode } from "react";

import { SkeletonText } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface TableEmptyProps {
  colSpan: number;
  children: ReactNode;
}

/** The only row of a table with nothing to show, e.g. "No songs match your search". */
export const TableEmpty = ({ colSpan, children }: TableEmptyProps) => (
  <TableRow>
    <TableCell colSpan={colSpan} className="h-28 text-center whitespace-normal">
      {children}
    </TableCell>
  </TableRow>
);

const DEFAULT_ROWS = 6;

interface TableSkeletonProps {
  /** Header labels; an empty one is a column without a visible header. */
  columns: string[];
  rows?: number;
}

/** A table of placeholder rows while its data loads. */
export const TableSkeleton = ({
  columns,
  rows = DEFAULT_ROWS,
}: TableSkeletonProps) => (
  <Table aria-hidden>
    <TableHeader>
      <TableRow>
        {columns.map((column, index) => (
          // Labels may repeat or be empty.
          // oxlint-disable-next-line react/no-array-index-key
          <TableHead key={index} scope="col">
            {column}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
    <TableBody>
      {Array.from({ length: rows }, (_row, row) => (
        <TableRow key={row}>
          {columns.map((_column, index) => (
            // oxlint-disable-next-line react/no-array-index-key
            <TableCell key={index}>
              <SkeletonText className={index === 0 ? "w-40" : "w-20"} />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  </Table>
);
