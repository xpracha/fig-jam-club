import { PageContainer } from "@/components/page-container";
import { Skeleton } from "@/components/ui/skeleton";

import type { AgendaTab } from "../types";
import { AgendaHeader } from "./agenda-header";
import { AgendaTabs } from "./agenda-tabs";
import { SongTableSkeleton } from "./song-table";

const FILTER_PLACEHOLDERS = 2;

interface AgendaSkeletonProps {
  /** The tab being loaded; without it the tabs are placeholders too. */
  active?: AgendaTab;
}

// AgendaSkeleton — the song agenda while it loads
export const AgendaSkeleton = ({ active }: AgendaSkeletonProps) => (
  <PageContainer aria-busy className="gap-8">
    <output className="sr-only">Loading songs…</output>

    <AgendaHeader action={<Skeleton className="h-10 w-40 shrink-0" />} />

    {active ? (
      <AgendaTabs active={active} />
    ) : (
      <div className="flex gap-5 sm:gap-7">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-7 w-24" />
      </div>
    )}

    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Skeleton className="h-11 w-full sm:max-w-md" />
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: FILTER_PLACEHOLDERS }, (_filter, filter) => (
            <Skeleton key={filter} className="h-11 w-32" />
          ))}
        </div>
      </div>
      <SongTableSkeleton />
    </div>
  </PageContainer>
);
