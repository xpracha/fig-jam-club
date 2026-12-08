import { Skeleton } from "@/components/ui/skeleton";
import { SongTableSkeleton } from "@/modules/songs/components/song-table";

const FILTER_PLACEHOLDERS = 3;

// SongsLoadingPage — skeleton of the song agenda
const SongsLoadingPage = () => (
  <main
    aria-busy
    className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6"
  >
    <output className="sr-only">Loading songs…</output>

    <div className="flex flex-col gap-2">
      <h1 className="type-display max-sm:text-3xl">Song agenda</h1>
      <p className="type-body text-muted-foreground">
        Suggest songs you would like to play or hear and upvote others.
        Most-voted songs are picked for setlists first.
      </p>
    </div>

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
  </main>
);

export default SongsLoadingPage;
