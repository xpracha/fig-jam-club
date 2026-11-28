import { cva } from "class-variance-authority";
import Link from "next/link";

import { formatSessionTime } from "../format";
import { sessionHref } from "../routes";
import type { SessionSummary } from "../types";

const chipVariants = cva(
  "rounded-control focus-ring flex min-w-0 flex-col px-2 py-1 text-left text-xs",
  {
    variants: {
      look: {
        upcoming:
          "bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft/70",
        past: "bg-muted text-muted-foreground hover:bg-muted/70",
        cancelled:
          "bg-muted text-muted-foreground hover:bg-muted/70 line-through",
        draft:
          "text-foreground hover:bg-muted outline-border outline-1 -outline-offset-1 outline-dashed",
      },
    },
  }
);

const STATUS_NOTES: Partial<Record<SessionSummary["status"], string>> = {
  CANCELLED: "cancelled",
  DRAFT: "draft",
};

const chipLabel = (session: SessionSummary) =>
  [
    session.title,
    STATUS_NOTES[session.status],
    formatSessionTime(session.startsAt),
    session.venue,
  ]
    .filter(Boolean)
    .join(", ");

const chipLook = (session: SessionSummary, past: boolean) => {
  if (session.status === "CANCELLED") {
    return "cancelled";
  }
  if (session.status === "DRAFT") {
    return "draft";
  }
  return past ? "past" : "upcoming";
};

interface CalendarSessionChipProps {
  session: SessionSummary;
  past: boolean;
}

// CalendarSessionChip — a session inside a calendar day, linking to its detail
export const CalendarSessionChip = ({
  session,
  past,
}: CalendarSessionChipProps) => (
  <Link
    href={sessionHref(session.id)}
    aria-label={chipLabel(session)}
    className={chipVariants({ look: chipLook(session, past) })}
  >
    <span className="truncate font-semibold">{session.title}</span>
    <span className="truncate opacity-80">
      {formatSessionTime(session.startsAt)} · {session.venueShort}
    </span>
  </Link>
);
