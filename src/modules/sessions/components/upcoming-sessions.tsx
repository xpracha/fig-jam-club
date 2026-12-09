import { Card, CardContent } from "@/components/ui/card";
import { SkeletonText } from "@/components/ui/skeleton";

import { UPCOMING_SESSIONS_LIMIT } from "../constants";
import type { SessionSummary } from "../types";
import { UpcomingSessionCard } from "./upcoming-session-card";

// UpcomingSessions — cards of the next sessions, or a note when none are planned
export const UpcomingSessions = ({
  sessions,
}: {
  sessions: SessionSummary[];
}) =>
  sessions.length > 0 ? (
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

// UpcomingSessionsSkeleton — placeholder for the upcoming session cards
export const UpcomingSessionsSkeleton = () => (
  <div className="grid gap-5 md:grid-cols-3">
    {Array.from({ length: UPCOMING_SESSIONS_LIMIT }, (_card, card) => (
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
