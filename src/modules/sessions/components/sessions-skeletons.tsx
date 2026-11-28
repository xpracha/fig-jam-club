import { Card, CardContent } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

const WEEKS = 5;
const DAYS_IN_WEEK = 7;
const UPCOMING_PLACEHOLDERS = 3;

// MonthNavSkeleton — placeholder for the month navigation
export const MonthNavSkeleton = () => (
  <div className="flex items-center gap-4">
    <Skeleton className="size-10" />
    <p className="type-heading-lg w-44">
      <SkeletonText />
    </p>
    <Skeleton className="size-10" />
  </div>
);

// SessionsCalendarSkeleton — placeholder for the month grid or agenda
export const SessionsCalendarSkeleton = () => (
  <>
    <div className="rounded-card edge border-border hidden overflow-hidden sm:block">
      <div className="bg-muted h-11" />
      {Array.from({ length: WEEKS }, (_week, week) => (
        <div key={week} className="grid grid-cols-7">
          {Array.from({ length: DAYS_IN_WEEK }, (_day, day) => (
            <div
              key={day}
              className="border-border/15 h-28 border-t-(length:--border-w) border-l-(length:--border-w) p-2 first:border-l-0"
            >
              <Skeleton className="size-7" />
            </div>
          ))}
        </div>
      ))}
    </div>
    <div className="flex flex-col gap-3 sm:hidden">
      {Array.from({ length: 2 }, (_row, row) => (
        <Skeleton key={row} className="h-12" />
      ))}
    </div>
  </>
);

// UpcomingSessionsSkeleton — placeholder for the upcoming session cards
export const UpcomingSessionsSkeleton = () => (
  <div className="grid gap-5 md:grid-cols-3">
    {Array.from({ length: UPCOMING_PLACEHOLDERS }, (_card, card) => (
      <Card key={card}>
        <CardContent>
          <div className="flex flex-col gap-2">
            <p className="text-sm">
              <SkeletonText className="w-40" />
            </p>
            <p className="type-heading-md">
              <SkeletonText className="w-48" />
            </p>
            <p className="text-sm">
              <SkeletonText className="w-36" />
            </p>
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
);
