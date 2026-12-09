import { PageContainer } from "@/components/page-container";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";
import { DAYS_IN_WEEK } from "@/lib/constants";
import { SessionAgendaSkeleton } from "@/modules/sessions/components/session-agenda";
import { UpcomingSessionsSkeleton } from "@/modules/sessions/components/upcoming-sessions";

const WEEKS = 5;

// MonthNavSkeleton — placeholder for the month navigation
const MonthNavSkeleton = () => (
  <div className="flex items-center justify-center gap-4">
    <Skeleton className="size-10" />
    <p className="type-heading-lg w-44">
      <SkeletonText />
    </p>
    <Skeleton className="size-10" />
  </div>
);

// SessionsCalendarSkeleton — placeholder for the month grid or agenda
const SessionsCalendarSkeleton = () => (
  <>
    <div className="rounded-card edge border-border hidden overflow-hidden sm:block">
      <div className="bg-muted type-body-sm py-2">
        <span className="invisible">Mon</span>
      </div>
      {Array.from({ length: WEEKS }, (_week, week) => (
        <div key={week} className="grid grid-cols-7">
          {Array.from({ length: DAYS_IN_WEEK }, (_day, day) => (
            <div
              key={day}
              className="border-border/15 h-20 border-t-(length:--border-w) border-l-(length:--border-w) p-1.5 first:border-l-0"
            >
              <Skeleton className="size-6" />
            </div>
          ))}
        </div>
      ))}
    </div>
    <div className="sm:hidden">
      <SessionAgendaSkeleton />
    </div>
  </>
);

// SessionsLoadingPage — skeleton of the sessions calendar page
const SessionsLoadingPage = () => (
  <PageContainer aria-busy className="gap-8">
    <output className="sr-only">Loading sessions…</output>

    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="type-heading-xl">Sessions</h1>
        <p className="type-body text-muted-foreground">
          Upcoming and past jam sessions of the club
        </p>
      </div>
      <MonthNavSkeleton />
    </div>

    <SessionsCalendarSkeleton />

    <section className="flex flex-col gap-5">
      <h2 className="type-heading-lg">Upcoming</h2>
      <UpcomingSessionsSkeleton />
    </section>
  </PageContainer>
);

export default SessionsLoadingPage;
