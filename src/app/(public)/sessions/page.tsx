import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { parseYearMonth, toZonedYearMonth } from "@/lib/calendar";
import { MonthNav } from "@/modules/sessions/components/month-nav";
import { SessionsCalendar } from "@/modules/sessions/components/sessions-calendar";
import {
  MonthNavSkeleton,
  SessionsCalendarSkeleton,
  UpcomingSessionsSkeleton,
} from "@/modules/sessions/components/sessions-skeletons";
import { UpcomingSessionCard } from "@/modules/sessions/components/upcoming-session-card";
import { CLUB_TIME_ZONE } from "@/modules/sessions/format";
import {
  getSessionsInMonth,
  getUpcomingSessions,
} from "@/modules/sessions/server";
import { getCurrentUser } from "@/modules/users/server";

export const metadata: Metadata = { title: "Sessions · FI-g Jam Club" };

const UPCOMING_LIMIT = 3;

type SearchParams = PageProps<"/sessions">["searchParams"];

const resolveMonth = async (searchParams: SearchParams) => {
  const { month } = await searchParams;
  await connection();
  const now = new Date();
  return {
    now,
    month:
      parseYearMonth(typeof month === "string" ? month : undefined) ??
      toZonedYearMonth(now, CLUB_TIME_ZONE),
  };
};

// MonthNavSection — month navigation for the requested month
const MonthNavSection = async ({
  searchParams,
}: {
  searchParams: SearchParams;
}) => {
  const { month } = await resolveMonth(searchParams);
  return <MonthNav month={month} />;
};

// CalendarSection — sessions of the requested month
const CalendarSection = async ({
  searchParams,
}: {
  searchParams: SearchParams;
}) => {
  const { month, now } = await resolveMonth(searchParams);
  const user = await getCurrentUser();
  const sessions = await getSessionsInMonth(month, user);
  return <SessionsCalendar month={month} sessions={sessions} now={now} />;
};

// UpcomingSection — the next planned sessions
const UpcomingSection = async () => {
  await connection();
  const user = await getCurrentUser();
  const sessions = await getUpcomingSessions({
    now: new Date(),
    limit: UPCOMING_LIMIT,
    viewer: user,
  });

  return sessions.length > 0 ? (
    <ul className="grid gap-5 md:grid-cols-3">
      {sessions.map((session) => (
        <li key={session.id}>
          <UpcomingSessionCard session={session} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="type-body text-muted-foreground">No upcoming sessions yet.</p>
  );
};

// SessionsPage — calendar of the club's jam sessions
const SessionsPage = ({ searchParams }: PageProps<"/sessions">) => (
  <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6">
    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="type-heading-xl">Sessions</h1>
        <p className="type-body text-muted-foreground">
          Upcoming and past jam sessions of the club
        </p>
      </div>
      <Suspense fallback={<MonthNavSkeleton />}>
        <MonthNavSection searchParams={searchParams} />
      </Suspense>
    </div>

    <Suspense fallback={<SessionsCalendarSkeleton />}>
      <CalendarSection searchParams={searchParams} />
    </Suspense>

    <section aria-labelledby="upcoming-heading" className="flex flex-col gap-5">
      <h2 id="upcoming-heading" className="type-heading-lg">
        Upcoming
      </h2>
      <Suspense fallback={<UpcomingSessionsSkeleton />}>
        <UpcomingSection />
      </Suspense>
    </section>
  </main>
);

export default SessionsPage;
