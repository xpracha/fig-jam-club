import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

import type { JamSessionDetail, JamSessionStatus } from "../types";

const statusLabels: Record<JamSessionStatus, string> = {
  DRAFT: "Draft",
  SIGNUPS_OPEN: "Published · sign-ups open",
  SIGNUPS_CLOSED: "Sign-ups closed",
  FINISHED: "Finished",
  CANCELLED: "Cancelled",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "Europe/Prague",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Prague",
});

interface SessionHeaderProps {
  session: JamSessionDetail;
}

// SessionHeader — breadcrumb, title, status, schedule and theme of a jam session
export const SessionHeader = ({ session }: SessionHeaderProps) => {
  const details = [
    session.theme ? `Theme: ${session.theme}.` : null,
    session.description,
  ].filter(Boolean);

  return (
    <header className="flex flex-col gap-3">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href="/sessions" />}>
              Sessions
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{session.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-3xl font-semibold">{session.title}</h1>
        <Badge variant="highlight">{statusLabels[session.status]}</Badge>
      </div>

      <p className="text-sm">
        <time dateTime={session.startsAt.toISOString()}>
          {dateFormat.format(session.startsAt)} ·{" "}
          {timeFormat.format(session.startsAt)}
        </time>
        {" · "}
        {session.venue}
      </p>

      {details.length > 0 && (
        <p className="text-muted-foreground max-w-prose text-sm">
          {details.join(" ")}
        </p>
      )}
    </header>
  );
};
