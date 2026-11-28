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

import { formatSessionDateTime } from "../format";
import type { SessionDetail, SessionStatus } from "../types";

const statusLabels: Record<SessionStatus, string> = {
  DRAFT: "Draft",
  SIGNUPS_OPEN: "Published · sign-ups open",
  SIGNUPS_CLOSED: "Sign-ups closed",
  FINISHED: "Finished",
  CANCELLED: "Cancelled",
};

interface SessionHeaderProps {
  session: SessionDetail;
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
        <h1 className="type-heading-xl">{session.title}</h1>
        <Badge>{statusLabels[session.status]}</Badge>
      </div>

      <p className="text-sm">
        <time dateTime={session.startsAt}>
          {formatSessionDateTime(session.startsAt)}
        </time>
        {" · "}
        {session.location}
      </p>

      {details.length > 0 && (
        <p className="text-muted-foreground max-w-prose text-sm">
          {details.join(" ")}
        </p>
      )}
    </header>
  );
};
