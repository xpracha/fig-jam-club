import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";

import { formatSessionDateTime } from "../format";
import { sessionHref } from "../routes";
import type { SessionSummary } from "../types";
import { SessionStatusBadge } from "./session-status-badge";

// UpcomingSessionCard — date, status, title and venue of a planned session
export const UpcomingSessionCard = ({
  session,
}: {
  session: SessionSummary;
}) => (
  <Card className="relative h-full">
    <CardContent>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <time
            dateTime={session.startsAt}
            className="text-muted-foreground text-sm"
          >
            {formatSessionDateTime(session.startsAt)}
          </time>
          <SessionStatusBadge status={session.status} />
        </div>
        <h3 className="type-heading-md">
          <Link
            href={sessionHref(session.id)}
            // The whole card is the link's tap area (NFR-1).
            className="rounded-control focus-ring after:rounded-card after:absolute after:inset-0 hover:underline"
          >
            {session.title}
          </Link>
        </h3>
        <p className="text-muted-foreground text-sm">{session.venue}</p>
      </div>
    </CardContent>
  </Card>
);
