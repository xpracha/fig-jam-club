import { PageContainer } from "@/components/page-container";
import { Skeleton } from "@/components/ui/skeleton";
import { AgendaHeader } from "@/modules/songs/components/agenda-header";
import { SongTableSkeleton } from "@/modules/songs/components/song-table";

const FILTER_PLACEHOLDERS = 2;

// SongsLoadingPage — skeleton of the song agenda
const SongsLoadingPage = () => (
  <PageContainer aria-busy className="gap-8">
    <output className="sr-only">Loading songs…</output>

    <AgendaHeader canSuggest={false} loading trackStates={{}} genres={[]} />

    <div className="flex gap-5 sm:gap-7">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-7 w-28" />
      <Skeleton className="h-7 w-24" />
    </div>

    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Skeleton className="h-11 w-full sm:max-w-md" />
        <div className="flex flex-wrap gap-3">
          {Array.from({ length: FILTER_PLACEHOLDERS }, (_filter, filter) => (
            <Skeleton key={filter} className="h-10 w-32" />
          ))}
        </div>
      </div>
      <SongTableSkeleton />
    </div>
  </PageContainer>
);

export default SongsLoadingPage;
