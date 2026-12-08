import { PageContainer } from "@/components/page-container";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

const SONG_PLACEHOLDERS = 3;
const SLOT_PLACEHOLDERS = 5;

// SongCardSkeleton — placeholder for one setlist song
const SongCardSkeleton = () => (
  <Card>
    <CardHeader>
      <div className="flex items-center gap-4">
        <span className="w-6 text-lg">
          <SkeletonText />
        </span>
        <Skeleton className="size-10 shrink-0" />
        <div>
          <CardTitle>
            <SkeletonText className="w-40" />
          </CardTitle>
          <CardDescription>
            <SkeletonText className="w-24" />
          </CardDescription>
        </div>
      </div>
      <CardAction>
        <Skeleton className="h-6 w-14" />
      </CardAction>
    </CardHeader>
    <CardContent>
      <div className="flex flex-col gap-2 sm:grid sm:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: SLOT_PLACEHOLDERS }, (_, index) => (
          <Skeleton key={index} className="h-10" />
        ))}
      </div>
    </CardContent>
  </Card>
);

// SessionLoadingPage — skeleton of the session detail page
const SessionLoadingPage = () => (
  <PageContainer aria-busy className="gap-8">
    <output className="sr-only">Loading session…</output>

    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-3">
        <p className="text-sm">
          <SkeletonText className="w-48" />
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <p className="type-heading-xl w-72 max-w-full">
            <SkeletonText />
          </p>
          <Badge variant="neutral" aria-hidden className="w-48">
            <SkeletonText />
          </Badge>
        </div>
        <p className="text-sm">
          <SkeletonText className="w-56" />
        </p>
        <p className="w-[65ch] max-w-full text-sm">
          <SkeletonText />
          <SkeletonText className="w-2/3" />
        </p>
      </div>

      <Card size="sm" className="w-full sm:w-64">
        <CardHeader>
          <CardTitle>
            <SkeletonText className="w-24" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2">
            <p className="font-medium">
              <SkeletonText />
              <SkeletonText className="w-3/4" />
            </p>
            <p className="text-xs">
              <SkeletonText className="w-32" />
            </p>
          </div>
        </CardContent>
      </Card>
    </div>

    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="type-heading-lg w-28">
          <SkeletonText />
        </p>
        <p className="w-80 max-w-full text-sm">
          <SkeletonText />
        </p>
      </div>
      {Array.from({ length: SONG_PLACEHOLDERS }, (_, index) => (
        <SongCardSkeleton key={index} />
      ))}
    </section>
  </PageContainer>
);

export default SessionLoadingPage;
