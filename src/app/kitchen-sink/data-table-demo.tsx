"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import type { SortDir } from "@/components/data-table/sort";
import { SortableHead } from "@/components/data-table/sortable-head";
import { Pagination } from "@/components/pagination/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Labeled } from "./layout-helpers";

const SESSIONS = [
  { title: "Welcome Jam", date: "2026-09-23", songs: 3 },
  { title: "Funk & Soul Jam", date: "2026-12-09", songs: 7 },
  { title: "Beginners' Jam", date: "2026-11-18", songs: 5 },
  { title: "Winter Break Jam", date: "2027-02-03", songs: 0 },
];
type Column = "title" | "date" | "songs";
const COLUMNS = new Set<string>(["title", "date", "songs"]);

// SortableTableDemo — sorts on ?sort=&dir= of the kitchen sink, like the
// server does on real pages
export const SortableTableDemo = () => {
  const searchParams = useSearchParams();
  const param = searchParams.get("sort");
  const sort = param !== null && COLUMNS.has(param) ? (param as Column) : null;
  const dir: SortDir = searchParams.get("dir") === "desc" ? "desc" : "asc";
  const rows = sort
    ? SESSIONS.toSorted((a, b) => {
        const order = a[sort] < b[sort] ? -1 : 1;
        return dir === "asc" ? order : -order;
      })
    : SESSIONS;

  return (
    <Table aria-label="Sessions (demo)">
      <TableHeader>
        <TableRow>
          <SortableHead column="title" sort={sort} dir={dir}>
            Title
          </SortableHead>
          <SortableHead column="date" sort={sort} dir={dir}>
            Date
          </SortableHead>
          <SortableHead column="songs" sort={sort} dir={dir} firstDir="desc">
            Songs
          </SortableHead>
          <TableHead scope="col">Not sortable</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((session) => (
          <TableRow key={session.title}>
            <TableHead scope="row">{session.title}</TableHead>
            <TableCell>{session.date}</TableCell>
            <TableCell>{session.songs}</TableCell>
            <TableCell>—</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

const ignore = () => {
  // The static examples only show a state.
};

// PaginationDemo — local-state pagination and its states (#95)
export const PaginationDemo = () => {
  const [page, setPage] = useState(4);
  return (
    <div className="flex flex-col gap-5">
      <Labeled label="Interactive (local state, 12 pages)">
        <Pagination page={page} pageCount={12} onPageChange={setPage} />
      </Labeled>
      <Labeled label="First page">
        <Pagination page={1} pageCount={5} onPageChange={ignore} />
      </Labeled>
      <Labeled label="Middle page">
        <Pagination page={5} pageCount={10} onPageChange={ignore} />
      </Labeled>
      <Labeled label="Last page">
        <Pagination page={5} pageCount={5} onPageChange={ignore} />
      </Labeled>
      <Labeled label="A single page shows nothing">
        <Pagination page={1} pageCount={1} onPageChange={ignore} />
      </Labeled>
    </div>
  );
};
