import { Skeleton } from "@/components/ui/skeleton";
import { AgendaHeader } from "@/modules/songs/components/agenda-header";
import { SongTableSkeleton } from "@/modules/songs/components/song-table";

const FILTER_PLACEHOLDERS = 2;

// SongsLoadingPage — skeleton of the song agenda
const SongsLoadingPage = () => (
  <main
    aria-busy
    className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6"
  >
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
            <Skeleton key={filter} className="h-11 w-32" />
          ))}
        </div>
      </div>
      <SongTableSkeleton />
    </div>
  </main>
);

export default SongsLoadingPage;
