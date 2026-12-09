import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageContainer } from "@/components/page-container";
import {
  formatYearMonth,
  parseYearMonth,
  toZonedYearMonth,
} from "@/lib/calendar";
import type { YearMonth } from "@/lib/calendar";
import { CLUB_TIME_ZONE } from "@/lib/constants";
import { UrlPendingProvider, UrlPendingRegion } from "@/lib/url-pending";
import { MonthNav } from "@/modules/sessions/components/month-nav";
import { SessionsCalendar } from "@/modules/sessions/components/sessions-calendar";
import {
  UpcomingSessions,
  UpcomingSessionsSkeleton,
} from "@/modules/sessions/components/upcoming-sessions";
import { UPCOMING_SESSIONS_LIMIT } from "@/modules/sessions/constants";
import {
  getSessionsInMonth,
  getUpcomingSessions,
} from "@/modules/sessions/server";
import { requireCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "Sessions · FI-g Jam Club" };

// MonthSessions — the calendar filled with the month's sessions
const MonthSessions = async ({
  month,
  now,
}: {
  month: YearMonth;
  now: Date;
}) => {
  const user = await requireCurrentUser();
  const sessions = await getSessionsInMonth(month, user);
  return <SessionsCalendar month={month} sessions={sessions} now={now} />;
};

// NextSessions — the next planned sessions
const NextSessions = async ({ now }: { now: Date }) => {
  const user = await requireCurrentUser();
  const sessions = await getUpcomingSessions({
    now,
    limit: UPCOMING_SESSIONS_LIMIT,
    viewer: user,
  });
  return <UpcomingSessions sessions={sessions} />;
};

// SessionsPage — calendar of the club's jam sessions
const SessionsPage = async ({ searchParams }: PageProps<"/sessions">) => {
  const { month: monthParam } = await searchParams;
  await connection();
  const now = new Date();
  const month =
    parseYearMonth(typeof monthParam === "string" ? monthParam : undefined) ??
    toZonedYearMonth(now, CLUB_TIME_ZONE);

  return (
    <PageContainer className="gap-8">
      <UrlPendingProvider>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="type-heading-xl">Sessions</h1>
            <p className="type-body text-muted-foreground">
              Upcoming and past jam sessions of the club
            </p>
          </div>
          <MonthNav month={month} />
        </div>

        <UrlPendingRegion>
          <Suspense
            key={formatYearMonth(month)}
            fallback={<SessionsCalendar month={month} now={now} />}
          >
            <MonthSessions month={month} now={now} />
          </Suspense>
        </UrlPendingRegion>
      </UrlPendingProvider>

      <section
        aria-labelledby="upcoming-heading"
        className="flex flex-col gap-5"
      >
        <h2 id="upcoming-heading" className="type-heading-lg">
          Upcoming
        </h2>
        <Suspense fallback={<UpcomingSessionsSkeleton />}>
          <NextSessions now={now} />
        </Suspense>
      </section>
    </PageContainer>
  );
};

export default SessionsPage;
